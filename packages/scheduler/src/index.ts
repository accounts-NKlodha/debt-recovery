import mongoose from "mongoose";
import { ScheduledJob, IScheduledJob } from "@ca-debt/database";

export interface OfficeHoursSettings {
  startTime: string; // e.g. "09:00"
  endTime: string; // e.g. "19:00"
  portalCutoffTime: string; // e.g. "18:30"
  workingDays: number[]; // e.g. [1, 2, 3, 4, 5, 6] (Mon=1, Sat=6, Sun=0)
  holidays: string[]; // e.g. ["2024-01-26"] (YYYY-MM-DD)
  timeZone: string; // Asia/Kolkata
}

export const defaultOfficeHours: OfficeHoursSettings = {
  startTime: "09:00",
  endTime: "19:00",
  portalCutoffTime: "18:30",
  workingDays: [1, 2, 3, 4, 5, 6],
  holidays: ["2024-01-26", "2024-08-15", "2024-10-02"],
  timeZone: "Asia/Kolkata",
};

// Helper to get Asia/Kolkata current Date details
export function getKolkataTime(date: Date): {
  year: number;
  month: number;
  day: number;
  dayOfWeek: number;
  hours: number;
  minutes: number;
  dateStr: string;
} {
  // Asia/Kolkata offset is UTC + 5:30 (330 minutes)
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const kolkataDate = new Date(utc + 3600000 * 5.5);

  const year = kolkataDate.getFullYear();
  const month = kolkataDate.getMonth() + 1;
  const day = kolkataDate.getDate();
  const dayOfWeek = kolkataDate.getDay(); // 0 = Sun, 1 = Mon...
  const hours = kolkataDate.getHours();
  const minutes = kolkataDate.getMinutes();

  const pad = (num: number) => String(num).padStart(2, "0");
  const dateStr = `${year}-${pad(month)}-${pad(day)}`;

  return { year, month, day, dayOfWeek, hours, minutes, dateStr };
}

// 1. Is within office hours check
export function isWithinOfficeHours(
  date: Date,
  settings = defaultOfficeHours,
): boolean {
  const kt = getKolkataTime(date);

  // Check working day
  if (!settings.workingDays.includes(kt.dayOfWeek)) {
    return false;
  }

  // Check holiday
  if (settings.holidays.includes(kt.dateStr)) {
    return false;
  }

  // Parse hours & minutes
  const [startH, startM] = settings.startTime.split(":").map(Number);
  const [endH, endM] = settings.endTime.split(":").map(Number);

  const currentMinutes = kt.hours * 60 + kt.minutes;
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
}

// 2. Is before portal cutoff check
export function isBeforePortalCutoff(
  date: Date,
  settings = defaultOfficeHours,
): boolean {
  const kt = getKolkataTime(date);

  if (!isWithinOfficeHours(date, settings)) {
    return false;
  }

  const [cutoffH, cutoffM] = settings.portalCutoffTime.split(":").map(Number);
  const currentMinutes = kt.hours * 60 + kt.minutes;
  const cutoffMinutes = cutoffH * 60 + cutoffM;

  return currentMinutes <= cutoffMinutes;
}

// 3. Persistent Job Scheduler
export class PersistentScheduler {
  private officeSettings: OfficeHoursSettings;

  constructor(officeSettings: OfficeHoursSettings = defaultOfficeHours) {
    this.officeSettings = officeSettings;
  }

  async scheduleJob(
    jobType: string,
    payload: any,
    scheduledFor: Date,
  ): Promise<IScheduledJob> {
    const job = new ScheduledJob({
      jobType,
      payload,
      scheduledFor,
      status: "pending",
      retryCount: 0,
    });
    return job.save() as Promise<IScheduledJob>;
  }

  // Catchup logic on startup
  async catchUpOverdueJobs(
    executeHandler: (job: IScheduledJob) => Promise<void>,
  ): Promise<number> {
    const now = new Date();
    const overdueJobs = await ScheduledJob.find({
      status: "pending",
      scheduledFor: { $lt: now },
    });

    if (overdueJobs.length === 0) return 0;

    let processedCount = 0;
    for (const job of overdueJobs) {
      job.status = "catchup";
      await job.save();

      if (!isWithinOfficeHours(now, this.officeSettings)) {
        console.log(
          `[Scheduler] Delaying catchup job ${job._id} (${job.jobType}) because current time is outside office hours.`,
        );
        continue;
      }

      if (
        job.jobType.includes("portal") &&
        !isBeforePortalCutoff(now, this.officeSettings)
      ) {
        console.log(
          `[Scheduler] Delaying portal catchup job ${job._id} (${job.jobType}) because it's past the portal cutoff.`,
        );
        continue;
      }

      await this.executeJobWithLock(job, executeHandler);
      processedCount++;
    }

    return processedCount;
  }

  // Core execution wrapping with idempotency and capped exponential backoff
  async executeJobWithLock(
    job: IScheduledJob,
    executeHandler: (job: IScheduledJob) => Promise<void>,
  ): Promise<void> {
    const updatedJob = await ScheduledJob.findOneAndUpdate(
      { _id: job._id, status: { $in: ["pending", "catchup", "failed"] } },
      { $set: { status: "running", runAt: new Date() } },
      { new: true },
    );

    if (!updatedJob) {
      return;
    }

    try {
      await executeHandler(updatedJob);
      updatedJob.status = "completed";
      await updatedJob.save();
    } catch (error: any) {
      const maxRetries = 3;
      const retryCount = updatedJob.retryCount + 1;
      updatedJob.retryCount = retryCount;

      if (retryCount >= maxRetries) {
        updatedJob.status = "failed";
        updatedJob.errorMessage = error.message || String(error);
        console.error(
          `[Scheduler] Job ${updatedJob._id} permanently failed after ${maxRetries} retries. Error: ${updatedJob.errorMessage}`,
        );
      } else {
        const backoffSeconds = Math.min(300, Math.pow(2, retryCount) * 10);
        const nextRun = new Date(Date.now() + backoffSeconds * 1000);

        updatedJob.status = "pending";
        updatedJob.scheduledFor = nextRun;
        updatedJob.errorMessage = `Attempt ${retryCount} failed: ${error.message || error}`;
        console.warn(
          `[Scheduler] Job ${updatedJob._id} failed. Retrying in ${backoffSeconds}s. Error: ${error.message}`,
        );
      }
      await updatedJob.save();
    }
  }
}
