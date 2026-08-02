import { describe, expect, it } from "vitest";
import {
  isWithinOfficeHours,
  isBeforePortalCutoff,
  getKolkataTime,
} from "@ca-debt/scheduler";

describe("Persistent Scheduler & Office Hours Constraints", () => {
  // Configured boundaries: 9:00 AM to 7:00 PM, cutoff 6:30 PM, working Mon-Sat
  const testSettings = {
    startTime: "09:00",
    endTime: "19:00",
    portalCutoffTime: "18:30",
    workingDays: [1, 2, 3, 4, 5, 6], // Mon-Sat
    holidays: ["2024-01-26"], // Republic Day
    timeZone: "Asia/Kolkata",
  };

  it("identifies if a given timestamp lies within office hours", () => {
    // 10:30 AM on a Monday (Mon=1, Dec 11 2023 is Monday)
    const mondayMorning = new Date("2023-12-11T05:00:00.000Z"); // 10:30 AM IST (UTC+5.5)
    expect(isWithinOfficeHours(mondayMorning, testSettings)).toBe(true);

    // 11:30 PM (23:30) is outside office hours
    const mondayNight = new Date("2023-12-11T18:00:00.000Z"); // 11:30 PM IST
    expect(isWithinOfficeHours(mondayNight, testSettings)).toBe(false);

    // Sunday morning (Sunday=0) is outside working days
    const sundayMorning = new Date("2023-12-10T05:00:00.000Z"); // Sunday 10:30 AM IST
    expect(isWithinOfficeHours(sundayMorning, testSettings)).toBe(false);
  });

  it("handles holidays correctly", () => {
    // Jan 26, 2024 (holiday)
    const holidayMorning = new Date("2024-01-26T05:00:00.000Z"); // Jan 26 10:30 AM IST
    expect(isWithinOfficeHours(holidayMorning, testSettings)).toBe(false);
  });

  it("imposes portal cut-off boundaries (no starting new portal jobs after 6:30 PM)", () => {
    // 5:00 PM (17:00 IST) is before 6:30 PM cut-off
    const afternoon = new Date("2023-12-11T11:30:00.000Z"); // 5:00 PM IST
    expect(isBeforePortalCutoff(afternoon, testSettings)).toBe(true);

    // 6:45 PM (18:45 IST) is past 6:30 PM cut-off
    const evening = new Date("2023-12-11T13:15:00.000Z"); // 6:45 PM IST
    expect(isBeforePortalCutoff(evening, testSettings)).toBe(false);
  });

  it("correctly converts standard UTC Date to Asia/Kolkata (UTC +5:30) date object parts", () => {
    const date = new Date("2023-12-11T05:00:00.000Z"); // 10:30 AM IST
    const kt = getKolkataTime(date);
    expect(kt.hours).toBe(10);
    expect(kt.minutes).toBe(30);
    expect(kt.dateStr).toBe("2023-12-11");
  });
});
