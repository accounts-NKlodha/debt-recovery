import { z } from "zod";

// --- Phone and Email Regex Validations ---
// Matches Indian Mobile Numbers with Country Code (e.g., +919876543210 or +91 98765 43210)
export const IndianMobileRegex = /^\+91[ ]?[6-9]\d{4}[ ]?\d{5}$/;

// GSTIN format validation: 15 alphanumeric characters
export const GstinRegex =
  /^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$/;

// Udyam Registration Number format validation
// Format: UDYAM-XX-00-0000000 (e.g., UDYAM-MH-12-0012345)
export const UdyamRegex = /^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/;

// --- Status Enums ---
export const ClientStatusEnum = z.enum(["active", "suspended", "onboarding"]);
export type ClientStatus = z.infer<typeof ClientStatusEnum>;

export const DebtorStatusEnum = z.enum(["active", "disputed", "blacklisted"]);
export type DebtorStatus = z.infer<typeof DebtorStatusEnum>;

export const InvoiceStatusEnum = z.enum([
  "draft",
  "pending_review",
  "approved",
  "disputed",
  "cancelled",
  "paid",
]);
export type InvoiceStatus = z.infer<typeof InvoiceStatusEnum>;

export const LedgerEntryTypeEnum = z.enum([
  "receipt",
  "credit_note",
  "debit_note",
  "tds_adjustment",
]);
export type LedgerEntryType = z.infer<typeof LedgerEntryTypeEnum>;

export const RecoveryCaseStatusEnum = z.enum([
  "draft",
  "awaiting_review",
  "awaiting_client_approval",
  "recovery_approved",
  "communication_scheduled",
  "reminder_sent",
  "gst_preparation",
  "seven_day_wait",
  "msme_review",
  "awaiting_approval",
  "partly_paid",
  "disputed",
  "fully_recovered",
  "closed",
]);
export type RecoveryCaseStatus = z.infer<typeof RecoveryCaseStatusEnum>;

export const CommunicationTypeEnum = z.enum(["whatsapp", "email"]);
export type CommunicationType = z.infer<typeof CommunicationTypeEnum>;

export const CommunicationStatusEnum = z.enum([
  "queued",
  "sent",
  "delivered",
  "failed",
]);
export type CommunicationStatus = z.infer<typeof CommunicationStatusEnum>;

export const ScheduledJobStatusEnum = z.enum([
  "pending",
  "running",
  "completed",
  "failed",
  "catchup",
]);
export type ScheduledJobStatus = z.infer<typeof ScheduledJobStatusEnum>;

// --- Zod Input Validation Schemas ---

export const ClientSchema = z.object({
  firmName: z.string().min(2, "Firm name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  mobile: z.string().refine((val: string) => IndianMobileRegex.test(val), {
    message:
      "Invalid Indian mobile number. Must start with +91 and contain 10 digits",
  }),
  gstin: z.string().refine((val: string) => GstinRegex.test(val), {
    message: "Invalid GSTIN. Must match standard Indian 15-character format",
  }),
  udyamNumber: z.string().refine((val: string) => UdyamRegex.test(val), {
    message: "Invalid Udyam Registration Number. Expected UDYAM-XX-00-0000000",
  }),
  address: z.string().min(5, "Address must be at least 5 characters"),
  assignedManager: z
    .string()
    .min(2, "Manager name must be at least 2 characters"),
  status: ClientStatusEnum.default("onboarding"),
});

export const DebtorSchema = z.object({
  name: z.string().min(2, "Debtor name must be at least 2 characters"),
  gstin: z
    .string()
    .refine((val: string) => !val || GstinRegex.test(val), {
      message: "Invalid GSTIN format",
    })
    .optional(),
  email: z.string().email("Invalid email address"),
  mobile: z.string().refine((val: string) => IndianMobileRegex.test(val), {
    message:
      "Invalid Indian mobile number. Must start with +91 and contain 10 digits",
  }),
  address: z.string().min(5, "Address must be at least 5 characters"),
  status: DebtorStatusEnum.default("active"),
});

export const InvoiceSchema = z.object({
  invoiceNumber: z.string().min(1, "Invoice number is required"),
  invoiceDate: z.union([z.string(), z.date()]),
  dueDate: z.union([z.string(), z.date()]),
  taxableAmountPaise: z.number().int().nonnegative(),
  cgstPaise: z.number().int().nonnegative().default(0),
  sgstPaise: z.number().int().nonnegative().default(0),
  igstPaise: z.number().int().nonnegative().default(0),
  totalAmountPaise: z.number().int().nonnegative(),
  outstandingAmountPaise: z.number().int().nonnegative(),
  status: InvoiceStatusEnum.default("draft"),
});
