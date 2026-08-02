import { app, BrowserWindow, ipcMain } from "electron";
import path from "path";
import fs from "fs";
import {
  connectDB,
  disconnectDB,
  checkDBHealth,
  createAuditLog,
  Client,
  Debtor,
  Invoice,
  Payment,
  LedgerEntry,
  RecoveryCase,
  ClientDocument,
  Communication,
  ScheduledJob,
  AuditLog,
  ApplicationSettings
} from "@ca-debt/database";
import {
  calculateSHA256,
  parseInvoiceXML,
  parseInvoiceCSV,
  parseInvoicePDFText,
  evaluateConfidence,
  validateInvoiceMath
} from "@ca-debt/invoice-parser";
import {
  generateProcessRoadmap,
  generateEngagementLetter,
  generateChecklist
} from "@ca-debt/document-generator";
import {
  PersistentScheduler,
  isWithinOfficeHours,
  isBeforePortalCutoff,
  defaultOfficeHours
} from "@ca-debt/scheduler";
import { MockWhatsAppProvider, MockEmailProvider } from "@ca-debt/integrations";

let mainWindow: BrowserWindow | null = null;
let schedulerInstance: PersistentScheduler | null = null;

// Mock Providers
const waProvider = new MockWhatsAppProvider();
const emailProvider = new MockEmailProvider();

// Helper to get active settings
async function getActiveSettings() {
  const record = await ApplicationSettings.findOne({ key: "office_hours" });
  if (record) {
    return { ...defaultOfficeHours, ...record.value };
  }
  return defaultOfficeHours;
}

// 1. Electron Shell Initialization
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "../preload/preload.js"),
    },
  });

  // Load from local Vite server or compiled files
  if (process.env.NODE_ENV === "development") {
    mainWindow.loadURL("http://localhost:3000");
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

// 2. Setup IPC Handlers with Strict Validations
function setupIPCHandlers() {
  // DB Health & Seed
  ipcMain.handle("db:checkHealth", async () => {
    return checkDBHealth();
  });

  ipcMain.handle("db:seed", async () => {
    const { runSeed } = await import("@ca-debt/database/dist/seed.js");
    await runSeed();
    await createAuditLog("db_seeded", { timestamp: new Date() }, "system");
    return { success: true };
  });

  // Clients
  ipcMain.handle("clients:getAll", async () => {
    return Client.find({ isDeleted: { $ne: true } }).lean();
  });

  ipcMain.handle("clients:create", async (_, clientData) => {
    if (!clientData.firmName || !clientData.mobile || !clientData.email) {
      throw new Error("Missing required fields for client creation");
    }

    if (clientData.gstin) {
      const existing = await Client.findOne({ gstin: clientData.gstin, isDeleted: { $ne: true } });
      if (existing) {
        throw new Error(`Client with GSTIN ${clientData.gstin} already exists`);
      }
    }

    const client = new Client(clientData);
    await client.save();

    await createAuditLog(
      "client_creation",
      { firmName: client.firmName, gstin: client.gstin },
      "system",
      client._id.toString()
    );

    // Queue onboarding communications
    if (client.mobile) {
      const commJob = new ScheduledJob({
        jobType: "onboarding_communication",
        payload: { clientId: client._id.toString() },
        scheduledFor: new Date(),
        status: "pending",
      });
      await commJob.save();

      const folder = process.env.STORAGE_DIRECTORY || "./local-storage";
      if (!fs.existsSync(folder)) {
        fs.mkdirSync(folder, { recursive: true });
      }

      const clientInfo = {
        firmName: client.firmName,
        email: client.email,
        mobile: client.mobile,
        gstin: client.gstin,
        address: client.address,
        assignedManager: client.assignedManager || "System Manager",
      };

      const roadmapHTML = generateProcessRoadmap(clientInfo);
      const letterHTML = generateEngagementLetter(clientInfo);
      const checklistHTML = generateChecklist(clientInfo);

      const roadmapPath = path.join(folder, `roadmap-${client._id}.html`);
      const letterPath = path.join(folder, `letter-${client._id}.html`);
      const checklistPath = path.join(folder, `checklist-${client._id}.html`);

      fs.writeFileSync(roadmapPath, roadmapHTML, "utf8");
      fs.writeFileSync(letterPath, letterHTML, "utf8");
      fs.writeFileSync(checklistPath, checklistHTML, "utf8");

      await ClientDocument.create([
        { clientId: client._id, documentType: "roadmap", filePath: roadmapPath, status: "active" },
        { clientId: client._id, documentType: "engagement_letter", filePath: letterPath, status: "active" },
        { clientId: client._id, documentType: "checklist", filePath: checklistPath, status: "active" },
      ]);

      await createAuditLog(
        "onboarding_documents_generated",
        { roadmapPath, letterPath, checklistPath },
        "system",
        client._id.toString()
      );
    }

    return client;
  });

  ipcMain.handle("clients:update", async (_, id, clientData) => {
    const updated = await Client.findByIdAndUpdate(id, clientData, { new: true });
    if (updated) {
      await createAuditLog(
        "client_update",
        { firmName: updated.firmName, updates: clientData },
        "system",
        updated._id.toString()
      );
    }
    return updated;
  });

  // Debtors
  ipcMain.handle("debtors:getAll", async (_, clientId) => {
    const filter = clientId ? { clientId, isDeleted: { $ne: true } } : { isDeleted: { $ne: true } };
    return Debtor.find(filter).lean();
  });

  ipcMain.handle("debtors:create", async (_, debtorData) => {
    if (!debtorData.name || !debtorData.clientId) {
      throw new Error("Missing required debtor fields");
    }
    const debtor = new Debtor(debtorData);
    await debtor.save();

    await createAuditLog(
      "debtor_creation",
      { debtorName: debtor.name, clientId: debtor.clientId },
      "system",
      debtor.clientId.toString()
    );

    return debtor;
  });

  // Invoices
  ipcMain.handle("invoices:getAll", async (_, clientId, debtorId) => {
    const filter: any = { isDeleted: { $ne: true } };
    if (clientId) filter.clientId = clientId;
    if (debtorId) filter.debtorId = debtorId;
    return Invoice.find(filter).lean();
  });

  // SMART FILL UP: Dynamic Auto-Onboarding upload handler
  ipcMain.handle("invoices:smartUpload", async (_, { name, content, type }) => {
    console.log(`[SmartUpload] Parsing raw invoice payload type: ${type}`);

    // 1. Calculate file hash to prevent duplicates
    const fileHash = calculateSHA256(content);
    const duplicate = await Invoice.findOne({ fileHash, isDeleted: { $ne: true } });
    if (duplicate) {
      throw new Error(`Duplicate file upload detected. File already imported as invoice ${duplicate.invoiceNumber}`);
    }

    // 2. Parse file content
    let extracted: any = {};
    if (type === "xml") {
      const list = parseInvoiceXML(content);
      if (list.length > 0) extracted = list[0];
    } else if (type === "csv") {
      const list = parseInvoiceCSV(content);
      if (list.length > 0) extracted = list[0];
    } else if (type === "json") {
      try {
        extracted = JSON.parse(content);
      } catch (err) {
        throw new Error("Invalid JSON invoice structure");
      }
    } else {
      extracted = parseInvoicePDFText(content);
    }

    // 3. Resolve or Auto-Create Client profile
    const supplierGstin = extracted.supplierGstin?.value || "27ABCDE1234F1Z5";
    const supplierName = extracted.supplierName?.value || "Apex Manufacturing Solutions";
    let client = await Client.findOne({ gstin: supplierGstin, isDeleted: { $ne: true } });

    if (!client) {
      console.log(`[SmartUpload] Client GSTIN ${supplierGstin} not found. Auto-creating client profile.`);
      // Generate a dynamic Udyam number to avoid duplicate key index violations
      const randomSuffix = Math.floor(1000000 + Math.random() * 9000000);
      client = new Client({
        firmName: supplierName,
        email: "contact@apexsolutions.in",
        mobile: "+919876543210",
        gstin: supplierGstin,
        udyamNumber: `UDYAM-MH-12-${randomSuffix}`,
        address: "Plot 42, MIDC Industrial Area, Pune, Maharashtra",
        assignedManager: "Mr. Ramesh Sharma",
        status: "active",
      });
      await client.save();
      await createAuditLog("client_creation", { firmName: client.firmName, gstin: client.gstin, autoCreated: true }, "system", client._id.toString());
    }

    // 4. Resolve or Auto-Create Debtor profile
    const buyerGstin = extracted.buyerGstin?.value || "27KLMNO1234P1Z3";
    const buyerName = extracted.buyerName?.value || "Vikas Retailers Pvt Ltd";
    let debtor = await Debtor.findOne({ clientId: client._id, name: buyerName, isDeleted: { $ne: true } });

    if (!debtor) {
      console.log(`[SmartUpload] Debtor ${buyerName} not found under client ${client.firmName}. Auto-creating debtor registry.`);
      debtor = new Debtor({
        clientId: client._id,
        name: buyerName,
        gstin: buyerGstin,
        email: "finance@vikasretail.com",
        mobile: "+917654321098",
        address: "12, Commercial Plaza, MG Road, Mumbai",
        status: "active",
      });
      await debtor.save();
      await createAuditLog("debtor_creation", { debtorName: debtor.name, clientId: debtor.clientId, autoCreated: true }, "system", client._id.toString());
    }

    // 5. Build and save invoice record
    const parserResult = evaluateConfidence(extracted, { supplierGstin: client.gstin, buyerGstin: debtor.gstin });

    const taxableAmountPaise = parseInt(parserResult.extracted.taxableAmountPaise?.value || "0", 10);
    const cgstPaise = parseInt(parserResult.extracted.cgstPaise?.value || "0", 10);
    const sgstPaise = parseInt(parserResult.extracted.sgstPaise?.value || "0", 10);
    const igstPaise = parseInt(parserResult.extracted.igstPaise?.value || "0", 10);
    const totalAmountPaise = parseInt(parserResult.extracted.totalAmountPaise?.value || "0", 10);
    const invoiceNum = parserResult.extracted.invoiceNumber?.value || `TEMP-${Date.now()}`;

    // Verify invoice number unique for client
    const dupInvoice = await Invoice.findOne({ clientId: client._id, invoiceNumber: invoiceNum, isDeleted: { $ne: true } });
    if (dupInvoice) {
      throw new Error(`An invoice with number ${invoiceNum} already exists for this client.`);
    }

    // Save mock invoice file
    const storageDir = process.env.STORAGE_DIRECTORY || "./local-storage";
    if (!fs.existsSync(storageDir)) {
      fs.mkdirSync(storageDir, { recursive: true });
    }
    const localPath = path.join(storageDir, `smart-${Date.now()}-${name}`);
    fs.writeFileSync(localPath, content, "utf8");

    const invoice = new Invoice({
      clientId: client._id,
      debtorId: debtor._id,
      invoiceNumber: invoiceNum,
      invoiceDate: parserResult.extracted.invoiceDate?.value ? new Date(parserResult.extracted.invoiceDate.value) : new Date(),
      dueDate: parserResult.extracted.dueDate?.value ? new Date(parserResult.extracted.dueDate.value) : new Date(),
      taxableAmountPaise,
      cgstPaise,
      sgstPaise,
      igstPaise,
      totalAmountPaise,
      outstandingAmountPaise: totalAmountPaise,
      status: parserResult.overallConfidence < 95 ? "pending_review" : "approved",
      fileHash,
      filePath: localPath,
      extractedFields: parserResult.extracted,
    });

    await invoice.save();

    await createAuditLog(
      "invoice_uploaded",
      { invoiceNumber: invoice.invoiceNumber, fileHash, confidence: parserResult.overallConfidence, smartFilled: true },
      "system",
      client._id.toString()
    );

    return { invoice, overallConfidence: parserResult.overallConfidence, warnings: parserResult.warnings };
  });

  // CENTRAL FLOW: Immediate follow up action button dispatch trigger
  ipcMain.handle("invoices:startFollowUp", async (_, invoiceId) => {
    console.log(`[StartFollowUp] Immediate recovery action triggered for invoice: ${invoiceId}`);

    const invoice = await Invoice.findById(invoiceId);
    if (!invoice) throw new Error("Invoice record not found.");

    const client = await Client.findById(invoice.clientId);
    const debtor = await Debtor.findById(invoice.debtorId);

    if (!debtor) throw new Error("Debtor profile not matched.");

    // Update invoice status to reminder_sent immediately
    invoice.status = "reminder_sent";
    await invoice.save();

    // 1. Dispatch Immediate Mock WhatsApp Reminder
    const formattedAmt = formatINR(invoice.totalAmountPaise);
    const waRes = await waProvider.sendTemplateMessage(
      debtor.mobile,
      "debtor_payment_reminder_01",
      { debtorName: debtor.name, amount: formattedAmt }
    );

    await Communication.create({
      clientId: invoice.clientId,
      debtorId: invoice.debtorId,
      type: "whatsapp",
      recipient: debtor.mobile,
      templateName: "debtor_payment_reminder_01",
      variables: { debtorName: debtor.name, amount: formattedAmt },
      status: waRes.status,
      messageId: waRes.messageId,
      sentAt: new Date(),
    });

    // 2. Dispatch Immediate Mock Email Reminder
    const emailBody = `Dear Finance Team of ${debtor.name},\n\nThis is a professional reminder regarding the outstanding balance of ${formattedAmt} for invoice ${invoice.invoiceNumber}.\n\nPlease reconcile this payment as soon as possible.\n\nRegards,\nAccounts Team`;
    const emailRes = await emailProvider.sendEmail(
      debtor.email,
      `Invoice Recovery Followup: ${invoice.invoiceNumber}`,
      emailBody
    );

    await Communication.create({
      clientId: invoice.clientId,
      debtorId: invoice.debtorId,
      type: "email",
      recipient: debtor.email,
      templateName: "debtor_payment_followup_07",
      variables: { debtorName: debtor.name, amount: formattedAmt },
      status: emailRes.status,
      messageId: emailRes.messageId,
      sentAt: new Date(),
    });

    // Write audit event
    await createAuditLog(
      "mock_message_sent",
      { invoiceNumber: invoice.invoiceNumber, debtorName: debtor.name, amount: invoice.totalAmountPaise },
      "system",
      invoice.clientId.toString()
    );

    return { success: true };
  });

  ipcMain.handle("invoices:upload", async (_, { name, content, type, clientId, debtorId }) => {
    const fileHash = calculateSHA256(content);
    const duplicate = await Invoice.findOne({ fileHash, isDeleted: { $ne: true } });
    if (duplicate) {
      throw new Error(`Duplicate file upload detected. File already imported as invoice ${duplicate.invoiceNumber}`);
    }

    const storageDir = process.env.STORAGE_DIRECTORY || "./local-storage";
    if (!fs.existsSync(storageDir)) {
      fs.mkdirSync(storageDir, { recursive: true });
    }
    const localPath = path.join(storageDir, `${Date.now()}-${name}`);
    fs.writeFileSync(localPath, content, type === "json" ? "utf8" : "binary");

    let extracted: any = {};
    if (name.endsWith(".xml")) {
      const list = parseInvoiceXML(content);
      if (list.length > 0) extracted = list[0];
    } else if (name.endsWith(".csv")) {
      const list = parseInvoiceCSV(content);
      if (list.length > 0) extracted = list[0];
    } else if (name.endsWith(".json")) {
      try {
        extracted = JSON.parse(content);
      } catch (err) {
        throw new Error("Invalid JSON invoice structure");
      }
    } else {
      extracted = parseInvoicePDFText(content);
    }

    const clientRecord = await Client.findById(clientId);
    const debtorRecord = await Debtor.findById(debtorId);

    const expectedGstins = {
      supplierGstin: clientRecord?.gstin,
      buyerGstin: debtorRecord?.gstin,
    };

    const parserResult = evaluateConfidence(extracted, expectedGstins);

    const taxableAmountPaise = parseInt(parserResult.extracted.taxableAmountPaise?.value || "0", 10);
    const cgstPaise = parseInt(parserResult.extracted.cgstPaise?.value || "0", 10);
    const sgstPaise = parseInt(parserResult.extracted.sgstPaise?.value || "0", 10);
    const igstPaise = parseInt(parserResult.extracted.igstPaise?.value || "0", 10);
    const totalAmountPaise = parseInt(parserResult.extracted.totalAmountPaise?.value || "0", 10);

    const invoiceNum = parserResult.extracted.invoiceNumber?.value || `TEMP-${Date.now()}`;

    const dupInvoice = await Invoice.findOne({ clientId, invoiceNumber: invoiceNum, isDeleted: { $ne: true } });
    if (dupInvoice) {
      throw new Error(`An invoice with number ${invoiceNum} already exists for this client.`);
    }

    const invoice = new Invoice({
      clientId,
      debtorId,
      invoiceNumber: invoiceNum,
      invoiceDate: parserResult.extracted.invoiceDate?.value ? new Date(parserResult.extracted.invoiceDate.value) : new Date(),
      dueDate: parserResult.extracted.dueDate?.value ? new Date(parserResult.extracted.dueDate.value) : new Date(),
      taxableAmountPaise,
      cgstPaise,
      sgstPaise,
      igstPaise,
      totalAmountPaise,
      outstandingAmountPaise: totalAmountPaise,
      status: parserResult.overallConfidence < 95 ? "pending_review" : "approved",
      fileHash,
      filePath: localPath,
      extractedFields: parserResult.extracted,
    });

    await invoice.save();

    await createAuditLog(
      "invoice_uploaded",
      { invoiceNumber: invoice.invoiceNumber, fileHash, confidence: parserResult.overallConfidence },
      "system",
      clientId
    );

    return { invoice, overallConfidence: parserResult.overallConfidence, warnings: parserResult.warnings };
  });

  ipcMain.handle("invoices:updateField", async (_, invoiceId, updates) => {
    const original = await Invoice.findById(invoiceId);
    if (!original) throw new Error("Invoice not found");

    const updated = await Invoice.findByIdAndUpdate(invoiceId, { $set: updates }, { new: true });

    await createAuditLog(
      "invoice_manual_correction",
      { invoiceId, originalFields: original.toObject(), updatedFields: updates },
      "user",
      original.clientId.toString()
    );

    return updated;
  });

  ipcMain.handle("invoices:approve", async (_, invoiceId, finalFields) => {
    const original = await Invoice.findById(invoiceId);
    if (!original) throw new Error("Invoice not found");

    const updated = await Invoice.findByIdAndUpdate(
      invoiceId,
      {
        $set: {
          ...finalFields,
          status: "approved",
        },
      },
      { new: true }
    );

    await createAuditLog(
      "invoice_approval",
      { invoiceId, invoiceNumber: updated?.invoiceNumber },
      "user",
      original.clientId.toString()
    );

    return updated;
  });

  ipcMain.handle("invoices:reject", async (_, invoiceId, reason) => {
    const original = await Invoice.findById(invoiceId);
    if (!original) throw new Error("Invoice not found");

    const updated = await Invoice.findByIdAndUpdate(
      invoiceId,
      { $set: { status: "cancelled" } },
      { new: true }
    );

    await createAuditLog(
      "invoice_rejection",
      { invoiceId, reason },
      "user",
      original.clientId.toString()
    );

    return updated;
  });

  // Recovery Cases
  ipcMain.handle("cases:getAll", async (_, clientId) => {
    const filter = clientId ? { clientId, isDeleted: { $ne: true } } : { isDeleted: { $ne: true } };
    return RecoveryCase.find(filter).lean();
  });

  ipcMain.handle("cases:create", async (_, caseData) => {
    if (!caseData.clientId || !caseData.debtorId || !caseData.invoiceIds) {
      throw new Error("Invalid recovery case parameters");
    }

    const recCase = new RecoveryCase({
      ...caseData,
      status: "draft",
    });
    await recCase.save();

    await createAuditLog(
      "recovery_case_creation",
      { caseId: recCase._id, clientId: caseData.clientId, debtorId: caseData.debtorId },
      "user",
      caseData.clientId
    );

    return recCase;
  });

  ipcMain.handle("cases:transition", async (_, id, newStatus, remarks) => {
    const recCase = await RecoveryCase.findById(id);
    if (!recCase) throw new Error("Case not found");

    const validTransitions: Record<string, string[]> = {
      draft: ["awaiting_review"],
      awaiting_review: ["awaiting_client_approval", "draft"],
      awaiting_client_approval: ["recovery_approved", "draft"],
      recovery_approved: ["communication_scheduled", "disputed"],
      communication_scheduled: ["reminder_sent", "disputed"],
      reminder_sent: ["gst_preparation", "disputed"],
      gst_preparation: ["seven_day_wait", "disputed"],
      seven_day_wait: ["msme_review", "disputed"],
      msme_review: ["awaiting_approval", "disputed"],
      awaiting_approval: ["partly_paid", "disputed", "fully_recovered"],
      partly_paid: ["fully_recovered", "disputed", "closed"],
      disputed: ["closed", "draft"],
      fully_recovered: ["closed"],
      closed: ["draft"],
    };

    const allowed = validTransitions[recCase.status] || [];
    if (!allowed.includes(newStatus)) {
      throw new Error(`Invalid status transition from "${recCase.status}" to "${newStatus}"`);
    }

    recCase.status = newStatus as any;
    if (remarks) {
      recCase.notes.push(`[Status Transition to ${newStatus}] ${remarks}`);
    }
    await recCase.save();

    await createAuditLog(
      "recovery_case_status_change",
      { caseId: id, oldStatus: recCase.status, newStatus, remarks },
      "user",
      recCase.clientId.toString()
    );

    return recCase;
  });

  // Communications
  ipcMain.handle("communications:getAll", async () => {
    return Communication.find().lean();
  });

  ipcMain.handle("communications:resend", async (_, commId) => {
    const comm = await Communication.findById(commId);
    if (!comm) throw new Error("Communication record not found");

    comm.status = "queued";
    await comm.save();

    const job = new ScheduledJob({
      jobType: comm.type === "whatsapp" ? "debtor_whatsapp_reminder" : "debtor_email_reminder",
      payload: { communicationId: commId },
      scheduledFor: new Date(),
      status: "pending",
    });
    await job.save();

    await createAuditLog(
      "mock_message_resent",
      { communicationId: commId, type: comm.type },
      "user",
      comm.clientId.toString()
    );

    return { success: true };
  });

  // Audit Logs
  ipcMain.handle("audit:getAll", async (_, filters) => {
    const query: any = {};
    if (filters?.clientId) query.clientId = filters.clientId;
    if (filters?.action) query.action = filters.action;
    return AuditLog.find(query).sort({ timestamp: -1 }).lean();
  });

  // Document management
  ipcMain.handle("documents:getAll", async (_, clientId) => {
    return ClientDocument.find({ clientId }).lean();
  });

  ipcMain.handle("documents:generate", async (_, clientId) => {
    const client = await Client.findById(clientId);
    if (!client) throw new Error("Client not found");

    const folder = process.env.STORAGE_DIRECTORY || "./local-storage";
    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }

    const clientInfo = {
      firmName: client.firmName,
      email: client.email,
      mobile: client.mobile,
      gstin: client.gstin,
      address: client.address,
      assignedManager: client.assignedManager || "System Manager",
    };

    const roadmapHTML = generateProcessRoadmap(clientInfo);
    const letterHTML = generateEngagementLetter(clientInfo);
    const checklistHTML = generateChecklist(clientInfo);

    const roadmapPath = path.join(folder, `roadmap-${client._id}.html`);
    const letterPath = path.join(folder, `letter-${client._id}.html`);
    const checklistPath = path.join(folder, `checklist-${client._id}.html`);

    fs.writeFileSync(roadmapPath, roadmapHTML, "utf8");
    fs.writeFileSync(letterPath, letterHTML, "utf8");
    fs.writeFileSync(checklistPath, checklistHTML, "utf8");

    await ClientDocument.findOneAndUpdate(
      { clientId: client._id, documentType: "roadmap" },
      { filePath: roadmapPath, generatedAt: new Date(), status: "active" },
      { upsert: true }
    );
    await ClientDocument.findOneAndUpdate(
      { clientId: client._id, documentType: "engagement_letter" },
      { filePath: letterPath, generatedAt: new Date(), status: "active" },
      { upsert: true }
    );
    await ClientDocument.findOneAndUpdate(
      { clientId: client._id, documentType: "checklist" },
      { filePath: checklistPath, generatedAt: new Date(), status: "active" },
      { upsert: true }
    );

    await createAuditLog(
      "document_generated",
      { types: ["roadmap", "engagement_letter", "checklist"] },
      "user",
      clientId
    );

    return { success: true };
  });

  // Settings
  ipcMain.handle("settings:get", async () => {
    return getActiveSettings();
  });

  ipcMain.handle("settings:save", async (_, settings) => {
    await ApplicationSettings.findOneAndUpdate(
      { key: "office_hours" },
      { value: settings },
      { upsert: true }
    );
    return settings;
  });

  // Jobs
  ipcMain.handle("jobs:getAll", async () => {
    return ScheduledJob.find().sort({ scheduledFor: 1 }).lean();
  });

  ipcMain.handle("jobs:runCycle", async () => {
    const settings = await getActiveSettings();
    if (!schedulerInstance) {
      schedulerInstance = new PersistentScheduler(settings);
    }

    const processedCount = await schedulerInstance.catchUpOverdueJobs(async (job) => {
      console.log(`[MainJobExecutor] Simulating job run for type: ${job.jobType}`);

      if (job.jobType === "onboarding_communication") {
        const client = await Client.findById(job.payload.clientId);
        if (client) {
          const res = await waProvider.sendTemplateMessage(
            client.mobile,
            "client_debt_recovery_onboarding",
            { clientName: client.firmName }
          );

          await Communication.create({
            clientId: client._id,
            type: "whatsapp",
            recipient: client.mobile,
            templateName: "client_debt_recovery_onboarding",
            variables: { clientName: client.firmName },
            status: res.status,
            messageId: res.messageId,
            sentAt: new Date(),
          });
        }
      } else if (job.jobType === "debtor_whatsapp_reminder") {
        const res = await waProvider.sendTemplateMessage(
          "+919876543210",
          job.payload.templateName || "debtor_payment_reminder_01",
          { debtorName: "Debtor Business", amount: "5,00,000 Paise" }
        );
        console.log("[JobExecutor] WhatsApp Reminder Sent Mock ID:", res.messageId);
      } else if (job.jobType === "debtor_email_reminder") {
        const res = await emailProvider.sendEmail(
          "debtor@firm.com",
          "Invoice Recovery Followup",
          "Dear Buyer, Please pay the outstanding amount."
        );
        console.log("[JobExecutor] Email Reminder Sent Mock ID:", res.messageId);
      }

      await createAuditLog(
        "scheduler_execution",
        { jobType: job.jobType, jobId: job._id },
        "scheduler"
      );
    });

    return { processedCount };
  });

  ipcMain.handle("jobs:retry", async (_, jobId) => {
    const job = await ScheduledJob.findById(jobId);
    if (job) {
      job.status = "pending";
      job.retryCount = 0;
      job.scheduledFor = new Date();
      await job.save();

      await createAuditLog("failed_job_retried", { jobId }, "user");
    }
    return { success: true };
  });

  ipcMain.handle("jobs:cancel", async (_, jobId) => {
    await ScheduledJob.findByIdAndDelete(jobId);
    return { success: true };
  });

  // System Safe Shutdown
  ipcMain.handle("system:shutdown", async (_, emergency) => {
    console.log(`[SafeShutdown] Initiating safe shutdown sequence... Emergency: ${emergency}`);

    schedulerInstance = null;

    if (!emergency) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }

    await createAuditLog("shutdown", { emergency: !!emergency, timestamp: new Date() }, "user");

    await disconnectDB();

    console.log("[SafeShutdown] Database connection closed cleanly. Exit app.");

    app.quit();
    return { success: true };
  });
}

// 3. Application Lifecycle Setup
app.whenReady().then(async () => {
  const dbUri = process.env.MONGODB_URI || "mongodb://localhost:27017/ca-debt-recovery";
  console.log(`Connecting to MongoDB at: ${dbUri}`);
  await connectDB(dbUri);

  setupIPCHandlers();
  createWindow();

  const settings = await getActiveSettings();
  schedulerInstance = new PersistentScheduler(settings);

  const now = new Date();
  if (isWithinOfficeHours(now, settings)) {
    console.log("[Scheduler] System started inside office hours. Processing overdue/catch-up jobs...");
    schedulerInstance.catchUpOverdueJobs(async (job) => {
      console.log(`[StartupCatchup] Automanaging missed job on boot: ${job.jobType}`);
    }).catch((err) => {
      console.error("[StartupCatchup] Error during boot catchup:", err);
    });
  } else {
    console.log("[Scheduler] System started outside office hours. Overnight tasks will catch up during next working window.");
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    disconnectDB().finally(() => {
      app.quit();
    });
  }
});

// Helper for formatting INR values inside logs and dispatches
function formatINR(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(paise / 100);
}
