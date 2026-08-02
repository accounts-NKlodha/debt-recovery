import mongoose from "mongoose";
import { connectDB } from "./index.js";
import {
  Client,
  Debtor,
  Invoice,
  LedgerEntry,
  Payment,
  RecoveryCase,
  ScheduledJob,
  Communication,
  AuditLog,
  ApplicationSettings,
} from "./models.js";

async function runSeed() {
  const uri =
    process.env.MONGODB_URI || "mongodb://localhost:27017/ca-debt-recovery";
  console.log(`Seeding database at ${uri}...`);
  await connectDB(uri);

  // Clear existing collections
  await Client.deleteMany({});
  await Debtor.deleteMany({});
  await Invoice.deleteMany({});
  await LedgerEntry.deleteMany({});
  await Payment.deleteMany({});
  await RecoveryCase.deleteMany({});
  await ScheduledJob.deleteMany({});
  await Communication.deleteMany({});
  await AuditLog.deleteMany({});
  await ApplicationSettings.deleteMany({});

  console.log("Database cleared. Seeding collections...");

  // 1. Create Clients
  const client1 = await Client.create({
    firmName: "Apex Manufacturing Solutions",
    email: "contact@apexsolutions.in",
    mobile: "+919876543210",
    gstin: "27ABCDE1234F1Z5",
    udyamNumber: "UDYAM-MH-12-0012345",
    address: "Plot 42, MIDC Industrial Area, Pune, Maharashtra - 411018",
    assignedManager: "Mr. Ramesh Sharma",
    status: "active",
  });

  const client2 = await Client.create({
    firmName: "Horizon Tech Labs LLP",
    email: "accounts@horizontech.in",
    mobile: "+918765432109",
    gstin: "27FGHIJ5678K1Z2",
    udyamNumber: "UDYAM-MH-33-0098765",
    address: "Tower B, Phase 2, Manyata Tech Park, Bangalore - 560045",
    assignedManager: "Ms. Neha Gupta",
    status: "onboarding",
  });

  console.log(`Seeded 2 clients.`);

  // 2. Create Debtors
  const debtor1 = await Debtor.create({
    clientId: client1._id,
    name: "Vikas Retailers Pvt Ltd",
    gstin: "27KLMNO1234P1Z3",
    email: "finance@vikasretail.com",
    mobile: "+917654321098",
    address: "12, Commercial Plaza, MG Road, Mumbai - 400001",
    status: "active",
  });

  const debtor2 = await Debtor.create({
    clientId: client1._id,
    name: "Classic Traders",
    gstin: "27PQRST5678Q1Z4",
    email: "classictraders@gmail.com",
    mobile: "+919123456789",
    address: "Block C-4, Sector 18, Noida, Uttar Pradesh - 201301",
    status: "active",
  });

  const debtor3 = await Debtor.create({
    clientId: client1._id,
    name: "Elite Logistics",
    gstin: "27UVWXY9012R1Z6",
    email: "billing@elitelogistics.com",
    mobile: "+919234567890",
    address: "Building 9, Transport Nagar, Nagpur - 440008",
    status: "disputed",
  });

  const debtor4 = await Debtor.create({
    clientId: client2._id,
    name: "Swift Logistics Solutions",
    gstin: "27ZABCD3456S1Z7",
    email: "swiftlogs@swiftmail.in",
    mobile: "+919345678901",
    address: "G-11, Logistics Park, Navi Mumbai - 400705",
    status: "active",
  });

  const debtor5 = await Debtor.create({
    clientId: client2._id,
    name: "Supermart Enterprises",
    gstin: "27EFGHI7890T1Z8",
    email: "vendor_accounts@supermart.in",
    mobile: "+919456789012",
    address: "Supermart Tower, Brigade Road, Bangalore - 560001",
    status: "blacklisted",
  });

  console.log(`Seeded 5 debtors.`);

  // 3. Create Invoices (12 total, various states and structures)
  const invoicesData = [
    // Client 1 - Debtor 1 (Vikas Retailers)
    {
      clientId: client1._id,
      debtorId: debtor1._id,
      invoiceNumber: "INV-2023-001",
      invoiceDate: new Date("2023-11-01"),
      dueDate: new Date("2023-12-01"),
      taxableAmountPaise: 10000000, // 1,00,000.00 INR
      cgstPaise: 900000, // 9%
      sgstPaise: 900000, // 9%
      igstPaise: 0,
      totalAmountPaise: 11800000, // 1,18,000.00 INR
      outstandingAmountPaise: 11800000, // Fully outstanding
      status: "approved",
    },
    {
      clientId: client1._id,
      debtorId: debtor1._id,
      invoiceNumber: "INV-2023-002",
      invoiceDate: new Date("2023-11-05"),
      dueDate: new Date("2023-12-05"),
      taxableAmountPaise: 20000000, // 2,00,000.00 INR
      cgstPaise: 1800000,
      sgstPaise: 1800000,
      igstPaise: 0,
      totalAmountPaise: 23600000, // 2,36,000.00 INR
      outstandingAmountPaise: 10000000, // Partially paid (1,36,000.00 paid)
      status: "approved",
    },
    {
      clientId: client1._id,
      debtorId: debtor1._id,
      invoiceNumber: "INV-2023-003",
      invoiceDate: new Date("2023-11-10"),
      dueDate: new Date("2023-12-10"),
      taxableAmountPaise: 5000000, // 50,000.00 INR
      cgstPaise: 450000,
      sgstPaise: 450000,
      igstPaise: 0,
      totalAmountPaise: 5900000,
      outstandingAmountPaise: 2900000, // Paid partially, and has a credit note (30,000.00)
      status: "approved",
    },

    // Client 1 - Debtor 2 (Classic Traders)
    {
      clientId: client1._id,
      debtorId: debtor2._id,
      invoiceNumber: "INV-2023-004",
      invoiceDate: new Date("2023-10-15"),
      dueDate: new Date("2023-11-15"),
      taxableAmountPaise: 15000000,
      cgstPaise: 0,
      sgstPaise: 0,
      igstPaise: 2700000, // 18% IGST
      totalAmountPaise: 17700000,
      outstandingAmountPaise: 17700000,
      status: "approved",
    },
    {
      clientId: client1._id,
      debtorId: debtor2._id,
      invoiceNumber: "INV-2023-005",
      invoiceDate: new Date("2023-10-20"),
      dueDate: new Date("2023-11-20"),
      taxableAmountPaise: 8000000,
      cgstPaise: 720000,
      sgstPaise: 720000,
      igstPaise: 0,
      totalAmountPaise: 9440000,
      outstandingAmountPaise: 0, // Fully paid
      status: "paid",
    },

    // Client 1 - Debtor 3 (Elite Logistics)
    {
      clientId: client1._id,
      debtorId: debtor3._id,
      invoiceNumber: "INV-2023-006",
      invoiceDate: new Date("2023-11-15"),
      dueDate: new Date("2023-12-15"),
      taxableAmountPaise: 30000000,
      cgstPaise: 2700000,
      sgstPaise: 2700000,
      igstPaise: 0,
      totalAmountPaise: 35400000,
      outstandingAmountPaise: 35400000,
      status: "disputed", // Disputed invoice
    },

    // Client 2 - Debtor 4 (Swift Logistics)
    {
      clientId: client2._id,
      debtorId: debtor4._id,
      invoiceNumber: "INV-2023-007",
      invoiceDate: new Date("2023-11-20"),
      dueDate: new Date("2023-12-20"),
      taxableAmountPaise: 12000000,
      cgstPaise: 1080000,
      sgstPaise: 1080000,
      igstPaise: 0,
      totalAmountPaise: 14160000,
      outstandingAmountPaise: 14160000,
      status: "pending_review", // Requires manual review
      extractedFields: new Map([
        ["invoiceNumber", { value: "INV-2023-007", confidence: 98 }],
        ["invoiceDate", { value: "2023-11-20", confidence: 91 }],
        [
          "taxableAmountPaise",
          { value: "12000000", confidence: 72, originalValue: "11000000" },
        ], // Amber confidence
        [
          "totalAmountPaise",
          { value: "14160000", confidence: 64, originalValue: "" },
        ], // Red confidence
      ]),
    },
    {
      clientId: client2._id,
      debtorId: debtor4._id,
      invoiceNumber: "INV-2023-008",
      invoiceDate: new Date("2023-11-22"),
      dueDate: new Date("2023-12-22"),
      taxableAmountPaise: 4500000,
      cgstPaise: 405000,
      sgstPaise: 405000,
      igstPaise: 0,
      totalAmountPaise: 5310000,
      outstandingAmountPaise: 5310000,
      status: "approved",
    },

    // Client 2 - Debtor 5 (Supermart Enterprises)
    {
      clientId: client2._id,
      debtorId: debtor5._id,
      invoiceNumber: "INV-2023-009",
      invoiceDate: new Date("2023-10-01"),
      dueDate: new Date("2023-10-31"),
      taxableAmountPaise: 40000000,
      cgstPaise: 3600000,
      sgstPaise: 3600000,
      igstPaise: 0,
      totalAmountPaise: 47200000,
      outstandingAmountPaise: 47200000,
      status: "approved",
    },
    {
      clientId: client2._id,
      debtorId: debtor5._id,
      invoiceNumber: "INV-2023-010",
      invoiceDate: new Date("2023-10-05"),
      dueDate: new Date("2023-11-04"),
      taxableAmountPaise: 50000000,
      cgstPaise: 4500000,
      sgstPaise: 4500000,
      igstPaise: 0,
      totalAmountPaise: 59000000,
      outstandingAmountPaise: 59000000,
      status: "approved",
    },
    {
      clientId: client2._id,
      debtorId: debtor5._id,
      invoiceNumber: "INV-2023-011",
      invoiceDate: new Date("2023-10-10"),
      dueDate: new Date("2023-11-09"),
      taxableAmountPaise: 15000000,
      cgstPaise: 1350000,
      sgstPaise: 1350000,
      igstPaise: 0,
      totalAmountPaise: 17700000,
      outstandingAmountPaise: 17700000,
      status: "approved",
    },
    {
      clientId: client2._id,
      debtorId: debtor5._id,
      invoiceNumber: "INV-2023-012",
      invoiceDate: new Date("2023-10-12"),
      dueDate: new Date("2023-11-11"),
      taxableAmountPaise: 25000000,
      cgstPaise: 2250000,
      sgstPaise: 2250000,
      igstPaise: 0,
      totalAmountPaise: 29500000,
      outstandingAmountPaise: 29500000,
      status: "approved",
    },
  ];

  const invoices = await Invoice.create(invoicesData);
  console.log(`Seeded 12 invoices.`);

  // 4. Create Payments
  // Pay off INV-2023-002 partially
  await Payment.create({
    clientId: client1._id,
    debtorId: debtor1._id,
    invoiceId: invoices[1]._id,
    amountPaise: 13600000,
    paymentDate: new Date("2023-12-04"),
    paymentMode: "NEFT",
    referenceNumber: "TXN1234567890",
  });

  // Pay off INV-2023-005 fully
  await Payment.create({
    clientId: client1._id,
    debtorId: debtor2._id,
    invoiceId: invoices[4]._id,
    amountPaise: 9440000,
    paymentDate: new Date("2023-11-18"),
    paymentMode: "RTGS",
    referenceNumber: "TXN0987654321",
  });

  // Pay off INV-2023-003 partially (30,000 paid)
  await Payment.create({
    clientId: client1._id,
    debtorId: debtor1._id,
    invoiceId: invoices[2]._id,
    amountPaise: 3000000,
    paymentDate: new Date("2023-12-09"),
    paymentMode: "UPI",
    referenceNumber: "TXN5554443322",
  });

  console.log("Seeded payments.");

  // 5. Create Ledger Entry for Credit Note
  await LedgerEntry.create({
    clientId: client1._id,
    debtorId: debtor1._id,
    invoiceId: invoices[2]._id,
    entryType: "credit_note",
    entryDate: new Date("2023-12-11"),
    amountPaise: 1000000,
    referenceNumber: "CN-2023-001",
  });

  console.log("Seeded credit note ledger entries.");

  // 6. Create Recovery Case for Client 1 & Debtor 1 (Vikas Retailers)
  const case1 = await RecoveryCase.create({
    clientId: client1._id,
    debtorId: debtor1._id,
    invoiceIds: [invoices[0]._id, invoices[1]._id],
    status: "communication_scheduled",
    assignedExecutive: "Rahul Verma",
    nextActionDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
    notes: [
      "Spoke to Mr. Vikas, promised payment of outstanding by next Friday.",
    ],
    disputed: false,
  });

  console.log("Seeded recovery cases.");

  // 7. Create Scheduled Jobs
  // - 30-day report job
  await ScheduledJob.create({
    jobType: "monthly_report_generation",
    payload: { clientId: client1._id.toString(), periodDays: 30 },
    scheduledFor: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    status: "pending",
  });

  // - Scheduled Reminders
  await ScheduledJob.create({
    jobType: "debtor_whatsapp_reminder",
    payload: {
      recoveryCaseId: case1._id.toString(),
      templateName: "debtor_payment_reminder_01",
    },
    scheduledFor: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
    status: "pending",
  });

  console.log("Seeded scheduled jobs.");

  // 8. Create Communication records (including failed and queued)
  await Communication.create({
    clientId: client1._id,
    debtorId: debtor1._id,
    type: "whatsapp",
    recipient: "+917654321098",
    templateName: "debtor_payment_reminder_01",
    variables: { debtorName: "Vikas Retailers", amount: "1,18,000.00" },
    status: "failed",
    errorMessage: "Rate limit exceeded (Mock Failure Code 429)",
    sentAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
  });

  await Communication.create({
    clientId: client1._id,
    debtorId: debtor1._id,
    type: "email",
    recipient: "finance@vikasretail.com",
    templateName: "debtor_payment_followup_07",
    variables: { debtorName: "Vikas Retailers", amount: "1,18,000.00" },
    status: "queued",
  });

  console.log("Seeded communications.");

  // 9. Seeding Audit Logs
  await AuditLog.create({
    clientId: client1._id,
    action: "client_creation",
    details: { clientName: "Apex Manufacturing Solutions" },
    user: "Mr. Ramesh Sharma",
  });

  await AuditLog.create({
    clientId: client2._id,
    action: "invoice_upload",
    details: { invoiceNumber: "INV-2023-007", parser: "Tally XML Parser" },
    user: "system",
  });

  console.log("Seeded audit logs.");

  // 10. Seeding Application Settings
  await ApplicationSettings.create({
    key: "office_hours",
    value: {
      startTime: "09:00",
      endTime: "19:00",
      portalCutoffTime: "18:30",
      workingDays: [1, 2, 3, 4, 5, 6], // Monday to Saturday
      holidays: ["2024-01-26", "2024-08-15", "2024-10-02"],
    },
  });

  console.log("Seeded application settings.");
  console.log("Database seeded successfully.");
}

if (
  process.argv[1] &&
  (process.argv[1].endsWith("seed.js") ||
    process.argv[1].endsWith("seed.ts") ||
    process.env.RUN_SEED === "true")
) {
  runSeed()
    .then(async () => {
      await mongoose.disconnect();
    })
    .catch((err) => {
      console.error("Failed to seed database:", err);
      process.exit(1);
    });
}

export { runSeed };
