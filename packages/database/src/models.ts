import mongoose, { Schema, Document } from "mongoose";

// Helper for soft delete
const softDeletePlugin = (schema: Schema) => {
  schema.add({
    deletedAt: { type: Date, default: null },
    isDeleted: { type: Boolean, default: false },
  });

  schema.index({ isDeleted: 1 });
};

// 1. User Schema
export interface IUser extends Document {
  username: string;
  role: "admin" | "manager" | "executive";
  name: string;
  createdAt: Date;
  updatedAt: Date;
}
const UserSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true, index: true },
    role: {
      type: String,
      enum: ["admin", "manager", "executive"],
      required: true,
    },
    name: { type: String, required: true },
  },
  { timestamps: true },
);

// 2. Client Schema
export interface IClient extends Document {
  firmName: string;
  email: string;
  mobile: string;
  gstin: string;
  udyamNumber: string;
  address: string;
  assignedManager: string;
  status: "active" | "suspended" | "onboarding";
  deletedAt?: Date | null;
  isDeleted?: boolean;
}
const ClientSchema = new Schema<IClient>(
  {
    firmName: { type: String, required: true },
    email: { type: String, required: true },
    mobile: { type: String, required: true },
    gstin: { type: String, required: true, unique: true, index: true },
    udyamNumber: { type: String, required: true, unique: true },
    address: { type: String, required: true },
    assignedManager: { type: String, required: true },
    status: {
      type: String,
      enum: ["active", "suspended", "onboarding"],
      default: "onboarding",
    },
  },
  { timestamps: true },
);
ClientSchema.plugin(softDeletePlugin);

// 3. ClientContact Schema
export interface IClientContact extends Document {
  clientId: mongoose.Types.ObjectId;
  name: string;
  email: string;
  mobile: string;
  designation: string;
}
const ClientContactSchema = new Schema<IClientContact>(
  {
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "Client",
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    email: { type: String, required: true },
    mobile: { type: String, required: true },
    designation: { type: String, required: true },
  },
  { timestamps: true },
);

// 4. Debtor Schema
export interface IDebtor extends Document {
  clientId: mongoose.Types.ObjectId;
  name: string;
  gstin?: string;
  email: string;
  mobile: string;
  address: string;
  status: "active" | "disputed" | "blacklisted";
  deletedAt?: Date | null;
  isDeleted?: boolean;
}
const DebtorSchema = new Schema<IDebtor>(
  {
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "Client",
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    gstin: { type: String },
    email: { type: String, required: true },
    mobile: { type: String, required: true },
    address: { type: String, required: true },
    status: {
      type: String,
      enum: ["active", "disputed", "blacklisted"],
      default: "active",
    },
  },
  { timestamps: true },
);
DebtorSchema.index({ clientId: 1, name: 1 }, { unique: true });
DebtorSchema.plugin(softDeletePlugin);

// 5. DebtorContact Schema
export interface IDebtorContact extends Document {
  debtorId: mongoose.Types.ObjectId;
  name: string;
  email: string;
  mobile: string;
}
const DebtorContactSchema = new Schema<IDebtorContact>(
  {
    debtorId: {
      type: Schema.Types.ObjectId,
      ref: "Debtor",
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    email: { type: String, required: true },
    mobile: { type: String, required: true },
  },
  { timestamps: true },
);

// 6. Invoice Schema
export interface IInvoiceExtractedField {
  value: string;
  normalizedValue?: string;
  confidence: number; // 0 - 100
  source?: string;
  warnings?: string[];
  isManuallyCorrected?: boolean;
  originalValue?: string;
}

export interface IInvoice extends Document {
  clientId: mongoose.Types.ObjectId;
  debtorId: mongoose.Types.ObjectId;
  invoiceNumber: string;
  invoiceDate: Date;
  dueDate: Date;
  taxableAmountPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalAmountPaise: number;
  outstandingAmountPaise: number;
  status:
    "draft" | "pending_review" | "approved" | "reminder_sent" | "disputed" | "cancelled" | "paid";
  fileHash?: string;
  filePath?: string;
  extractedFields?: {
    invoiceNumber?: IInvoiceExtractedField;
    invoiceDate?: IInvoiceExtractedField;
    taxableAmountPaise?: IInvoiceExtractedField;
    totalAmountPaise?: IInvoiceExtractedField;
    buyerGstin?: IInvoiceExtractedField;
    supplierGstin?: IInvoiceExtractedField;
  };
  deletedAt?: Date | null;
  isDeleted?: boolean;
}
const InvoiceSchema = new Schema<IInvoice>(
  {
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "Client",
      required: true,
      index: true,
    },
    debtorId: {
      type: Schema.Types.ObjectId,
      ref: "Debtor",
      required: true,
      index: true,
    },
    invoiceNumber: { type: String, required: true },
    invoiceDate: { type: Date, required: true },
    dueDate: { type: Date, required: true },
    taxableAmountPaise: { type: Number, required: true },
    cgstPaise: { type: Number, default: 0 },
    sgstPaise: { type: Number, default: 0 },
    igstPaise: { type: Number, default: 0 },
    totalAmountPaise: { type: Number, required: true },
    outstandingAmountPaise: { type: Number, required: true },
    status: {
      type: String,
      enum: [
        "draft",
        "pending_review",
        "approved",
        "reminder_sent",
        "disputed",
        "cancelled",
        "paid",
      ],
      default: "draft",
    },
    fileHash: { type: String },
    filePath: { type: String },
    extractedFields: { type: Map, of: Schema.Types.Mixed },
  },
  { timestamps: true },
);
InvoiceSchema.index({ clientId: 1, invoiceNumber: 1 }, { unique: true });
InvoiceSchema.plugin(softDeletePlugin);

// 7. LedgerEntry Schema
export interface ILedgerEntry extends Document {
  clientId: mongoose.Types.ObjectId;
  debtorId: mongoose.Types.ObjectId;
  invoiceId?: mongoose.Types.ObjectId;
  entryType: "receipt" | "credit_note" | "debit_note" | "tds_adjustment";
  amountPaise: number;
  entryDate: Date;
  referenceNumber: string;
}
const LedgerEntrySchema = new Schema<ILedgerEntry>(
  {
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "Client",
      required: true,
      index: true,
    },
    debtorId: {
      type: Schema.Types.ObjectId,
      ref: "Debtor",
      required: true,
      index: true,
    },
    invoiceId: { type: Schema.Types.ObjectId, ref: "Invoice", index: true },
    entryType: {
      type: String,
      enum: ["receipt", "credit_note", "debit_note", "tds_adjustment"],
      required: true,
    },
    amountPaise: { type: Number, required: true },
    entryDate: { type: Date, required: true },
    referenceNumber: { type: String, required: true },
  },
  { timestamps: true },
);

// 8. Payment Schema
export interface IPayment extends Document {
  clientId: mongoose.Types.ObjectId;
  debtorId: mongoose.Types.ObjectId;
  invoiceId: mongoose.Types.ObjectId;
  amountPaise: number;
  paymentDate: Date;
  paymentMode: string;
  referenceNumber: string;
}
const PaymentSchema = new Schema<IPayment>(
  {
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "Client",
      required: true,
      index: true,
    },
    debtorId: {
      type: Schema.Types.ObjectId,
      ref: "Debtor",
      required: true,
      index: true,
    },
    invoiceId: {
      type: Schema.Types.ObjectId,
      ref: "Invoice",
      required: true,
      index: true,
    },
    amountPaise: { type: Number, required: true },
    paymentDate: { type: Date, required: true },
    paymentMode: { type: String, required: true },
    referenceNumber: { type: String, required: true },
  },
  { timestamps: true },
);

// 9. RecoveryCase Schema
export interface IRecoveryCase extends Document {
  clientId: mongoose.Types.ObjectId;
  debtorId: mongoose.Types.ObjectId;
  invoiceIds: mongoose.Types.ObjectId[];
  status:
    | "draft"
    | "awaiting_review"
    | "awaiting_client_approval"
    | "recovery_approved"
    | "communication_scheduled"
    | "reminder_sent"
    | "gst_preparation"
    | "seven_day_wait"
    | "msme_review"
    | "awaiting_approval"
    | "partly_paid"
    | "disputed"
    | "fully_recovered"
    | "closed";
  assignedExecutive: string;
  nextActionDate?: Date;
  promiseToPayDate?: Date;
  notes: string[];
  disputed: boolean;
  deletedAt?: Date | null;
  isDeleted?: boolean;
}
const RecoveryCaseSchema = new Schema<IRecoveryCase>(
  {
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "Client",
      required: true,
      index: true,
    },
    debtorId: {
      type: Schema.Types.ObjectId,
      ref: "Debtor",
      required: true,
      index: true,
    },
    invoiceIds: [
      { type: Schema.Types.ObjectId, ref: "Invoice", required: true },
    ],
    status: {
      type: String,
      enum: [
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
      ],
      default: "draft",
    },
    assignedExecutive: { type: String, required: true },
    nextActionDate: { type: Date },
    promiseToPayDate: { type: Date },
    notes: [{ type: String }],
    disputed: { type: Boolean, default: false },
  },
  { timestamps: true },
);
RecoveryCaseSchema.plugin(softDeletePlugin);

// 10. ClientDocument Schema
export interface IClientDocument extends Document {
  clientId: mongoose.Types.ObjectId;
  documentType: "roadmap" | "engagement_letter" | "checklist";
  filePath: string;
  generatedAt: Date;
  status: string;
}
const ClientDocumentSchema = new Schema<IClientDocument>(
  {
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "Client",
      required: true,
      index: true,
    },
    documentType: {
      type: String,
      enum: ["roadmap", "engagement_letter", "checklist"],
      required: true,
    },
    filePath: { type: String, required: true },
    generatedAt: { type: Date, default: Date.now },
    status: { type: String, default: "active" },
  },
  { timestamps: true },
);

// 11. Communication Schema
export interface ICommunication extends Document {
  clientId: mongoose.Types.ObjectId;
  debtorId?: mongoose.Types.ObjectId;
  type: "whatsapp" | "email";
  recipient: string;
  templateName?: string;
  variables?: Record<string, any>;
  status: "queued" | "sent" | "delivered" | "failed";
  sentAt?: Date;
  errorMessage?: string;
  messageId?: string; // Provider's message ID
}
const CommunicationSchema = new Schema<ICommunication>(
  {
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "Client",
      required: true,
      index: true,
    },
    debtorId: { type: Schema.Types.ObjectId, ref: "Debtor", index: true },
    type: { type: String, enum: ["whatsapp", "email"], required: true },
    recipient: { type: String, required: true },
    templateName: { type: String },
    variables: { type: Schema.Types.Mixed },
    status: {
      type: String,
      enum: ["queued", "sent", "delivered", "failed"],
      default: "queued",
    },
    sentAt: { type: Date },
    errorMessage: { type: String },
    messageId: { type: String },
  },
  { timestamps: true },
);

// 12. ScheduledJob Schema
export interface IScheduledJob extends Document {
  jobType: string;
  payload: Record<string, any>;
  scheduledFor: Date;
  status: "pending" | "running" | "completed" | "failed" | "catchup";
  runAt?: Date;
  errorMessage?: string;
  retryCount: number;
}
const ScheduledJobSchema = new Schema<IScheduledJob>(
  {
    jobType: { type: String, required: true, index: true },
    payload: { type: Schema.Types.Mixed, required: true },
    scheduledFor: { type: Date, required: true, index: true },
    status: {
      type: String,
      enum: ["pending", "running", "completed", "failed", "catchup"],
      default: "pending",
    },
    runAt: { type: Date },
    errorMessage: { type: String },
    retryCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// 13. AuditLog Schema
export interface IAuditLog extends Document {
  clientId?: mongoose.Types.ObjectId;
  action: string;
  details: Record<string, any>;
  user: string;
  timestamp: Date;
}
const AuditLogSchema = new Schema<IAuditLog>({
  clientId: { type: Schema.Types.ObjectId, ref: "Client", index: true },
  action: { type: String, required: true, index: true },
  details: { type: Schema.Types.Mixed, required: true },
  user: { type: String, required: true, default: "system" },
  timestamp: { type: Date, required: true, default: Date.now },
});

// 14. ApplicationSettings Schema
export interface IApplicationSettings extends Document {
  key: string;
  value: Record<string, any>;
}
const ApplicationSettingsSchema = new Schema<IApplicationSettings>(
  {
    key: { type: String, required: true, unique: true, index: true },
    value: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);

// Models
export const User = mongoose.model<IUser>("User", UserSchema);
export const Client = mongoose.model<IClient>("Client", ClientSchema);
export const ClientContact = mongoose.model<IClientContact>(
  "ClientContact",
  ClientContactSchema,
);
export const Debtor = mongoose.model<IDebtor>("Debtor", DebtorSchema);
export const DebtorContact = mongoose.model<IDebtorContact>(
  "DebtorContact",
  DebtorContactSchema,
);
export const Invoice = mongoose.model<IInvoice>("Invoice", InvoiceSchema);
export const LedgerEntry = mongoose.model<ILedgerEntry>(
  "LedgerEntry",
  LedgerEntrySchema,
);
export const Payment = mongoose.model<IPayment>("Payment", PaymentSchema);
export const RecoveryCase = mongoose.model<IRecoveryCase>(
  "RecoveryCase",
  RecoveryCaseSchema,
);
export const ClientDocument = mongoose.model<IClientDocument>(
  "ClientDocument",
  ClientDocumentSchema,
);
export const Communication = mongoose.model<ICommunication>(
  "Communication",
  CommunicationSchema,
);
export const ScheduledJob = mongoose.model<IScheduledJob>(
  "ScheduledJob",
  ScheduledJobSchema,
);
export const AuditLog = mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);
export const ApplicationSettings = mongoose.model<IApplicationSettings>(
  "ApplicationSettings",
  ApplicationSettingsSchema,
);
