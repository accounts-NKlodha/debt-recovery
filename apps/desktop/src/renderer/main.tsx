import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.js";

// Safe mock of window.electronAPI for browser testing and visual verification
if (typeof window !== "undefined" && !window.electronAPI) {
  console.warn("electronAPI is missing in browser context. Injecting mock layer.");
  (window as any).electronAPI = {
    checkDBHealth: async () => ({ status: "connected", latencyMs: 5 }),
    seedDatabase: async () => ({ success: true }),

    getClients: async () => [
      {
        _id: "c1",
        firmName: "Apex Manufacturing Solutions",
        email: "contact@apexsolutions.in",
        mobile: "+919876543210",
        gstin: "27ABCDE1234F1Z5",
        udyamNumber: "UDYAM-MH-12-0012345",
        address: "Plot 42, MIDC Industrial Area, Pune",
        assignedManager: "Mr. Ramesh Sharma",
        status: "active",
      },
      {
        _id: "c2",
        firmName: "Horizon Tech Labs LLP",
        email: "accounts@horizontech.in",
        mobile: "+918765432109",
        gstin: "27FGHIJ5678K1Z2",
        udyamNumber: "UDYAM-MH-33-0098765",
        address: "Tower B, Phase 2, Manyata Tech Park, Bangalore",
        assignedManager: "Ms. Neha Gupta",
        status: "onboarding",
      },
    ],
    addClient: async (data: any) => ({ _id: "new-c", ...data }),
    updateClient: async (id: string, data: any) => ({ _id: id, ...data }),

    getDebtors: async () => [
      {
        _id: "d1",
        clientId: "c1",
        name: "Vikas Retailers Pvt Ltd",
        gstin: "27KLMNO1234P1Z3",
        email: "finance@vikasretail.com",
        mobile: "+917654321098",
        address: "12, Commercial Plaza, MG Road, Mumbai",
        status: "active",
      },
      {
        _id: "d2",
        clientId: "c1",
        name: "Classic Traders",
        gstin: "27PQRST5678Q1Z4",
        email: "classictraders@gmail.com",
        mobile: "+919123456789",
        address: "Block C-4, Sector 18, Noida",
        status: "active",
      },
    ],
    addDebtor: async (data: any) => ({ _id: "new-d", ...data }),

    getInvoices: async () => [
      {
        _id: "i1",
        clientId: "c1",
        debtorId: "d1",
        invoiceNumber: "INV-2023-001",
        invoiceDate: new Date("2023-11-01"),
        dueDate: new Date("2023-12-01"),
        taxableAmountPaise: 10000000,
        cgstPaise: 900000,
        sgstPaise: 900000,
        igstPaise: 0,
        totalAmountPaise: 11800000,
        outstandingAmountPaise: 11800000,
        status: "approved",
      },
      {
        _id: "i2",
        clientId: "c1",
        debtorId: "d1",
        invoiceNumber: "INV-2023-002",
        invoiceDate: new Date("2023-11-05"),
        dueDate: new Date("2023-12-05"),
        taxableAmountPaise: 20000000,
        cgstPaise: 1800000,
        sgstPaise: 1800000,
        igstPaise: 0,
        totalAmountPaise: 23600000,
        outstandingAmountPaise: 10000000,
        status: "approved",
      },
    ],
    uploadInvoice: async () => ({ invoice: {}, overallConfidence: 98, warnings: [] }),
    updateInvoiceField: async () => ({}),
    approveInvoice: async () => ({}),
    rejectInvoice: async () => ({}),

    getRecoveryCases: async () => [
      {
        _id: "rc1",
        clientId: "c1",
        debtorId: "d1",
        invoiceIds: [],
        status: "communication_scheduled",
        assignedExecutive: "Rahul Verma",
        nextActionDate: new Date(),
        notes: [],
        disputed: false,
      },
    ],
    createRecoveryCase: async (data: any) => ({ _id: "new-rc", ...data }),
    transitionCaseStatus: async (id: string, stat: string) => ({ _id: id, status: stat, notes: [] }),

    getCommunications: async () => [
      {
        _id: "comm1",
        clientId: "c1",
        debtorId: "d1",
        type: "whatsapp",
        recipient: "+917654321098",
        templateName: "debtor_payment_reminder_01",
        status: "failed",
        errorMessage: "Rate limit exceeded (Mock Failure Code 429)",
        sentAt: new Date(),
      },
    ],
    resendCommunication: async () => ({ success: true }),

    getAuditLogs: async () => [
      {
        _id: "l1",
        action: "client_creation",
        user: "Mr. Ramesh Sharma",
        details: { clientName: "Apex Manufacturing Solutions" },
        timestamp: new Date(),
      },
    ],

    generateDocuments: async () => ({ success: true }),
    getClientDocuments: async () => [],

    getSettings: async () => ({
      startTime: "09:00",
      endTime: "19:00",
      portalCutoffTime: "18:30",
      workingDays: [1, 2, 3, 4, 5, 6],
      holidays: [],
      timeZone: "Asia/Kolkata",
    }),
    saveSettings: async (s: any) => s,

    getJobs: async () => [
      {
        _id: "job1",
        jobType: "debtor_whatsapp_reminder",
        scheduledFor: new Date(),
        status: "pending",
      },
    ],
    runSchedulerCycle: async () => ({ processedCount: 1 }),
    retryJob: async () => ({ success: true }),
    cancelJob: async () => ({ success: true }),

    triggerSafeShutdown: async () => ({ success: true }),
  };
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
