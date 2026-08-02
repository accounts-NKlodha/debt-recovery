import { contextBridge, ipcRenderer } from "electron";

const electronAPI = {
  // DB
  checkDBHealth: () => ipcRenderer.invoke("db:checkHealth"),
  seedDatabase: () => ipcRenderer.invoke("db:seed"),

  // Clients
  getClients: () => ipcRenderer.invoke("clients:getAll"),
  addClient: (clientData: any) => ipcRenderer.invoke("clients:create", clientData),
  updateClient: (id: string, clientData: any) => ipcRenderer.invoke("clients:update", id, clientData),

  // Debtors
  getDebtors: (clientId?: string) => ipcRenderer.invoke("debtors:getAll", clientId),
  addDebtor: (debtorData: any) => ipcRenderer.invoke("debtors:create", debtorData),

  // Invoices
  getInvoices: (clientId?: string, debtorId?: string) => ipcRenderer.invoke("invoices:getAll", clientId, debtorId),
  uploadInvoice: (fileData: { name: string; content: string; type: string; clientId: string; debtorId: string }) =>
    ipcRenderer.invoke("invoices:upload", fileData),
  smartUploadInvoice: (fileData: { name: string; content: string; type: string }) =>
    ipcRenderer.invoke("invoices:smartUpload", fileData),
  startImmediateFollowUp: (invoiceId: string) =>
    ipcRenderer.invoke("invoices:startFollowUp", invoiceId),

  updateInvoiceField: (invoiceId: string, updates: any) => ipcRenderer.invoke("invoices:updateField", invoiceId, updates),
  approveInvoice: (invoiceId: string, finalFields: any) => ipcRenderer.invoke("invoices:approve", invoiceId, finalFields),
  rejectInvoice: (invoiceId: string, reason: string) => ipcRenderer.invoke("invoices:reject", invoiceId, reason),

  // Recovery Cases
  getRecoveryCases: (clientId?: string) => ipcRenderer.invoke("cases:getAll", clientId),
  createRecoveryCase: (caseData: any) => ipcRenderer.invoke("cases:create", caseData),
  transitionCaseStatus: (id: string, newStatus: string, remarks?: string) =>
    ipcRenderer.invoke("cases:transition", id, newStatus, remarks),

  // Communications
  getCommunications: () => ipcRenderer.invoke("communications:getAll"),
  resendCommunication: (commId: string) => ipcRenderer.invoke("communications:resend", commId),

  // Audit Logs
  getAuditLogs: (filters?: any) => ipcRenderer.invoke("audit:getAll", filters),

  // Document Generator
  generateDocuments: (clientId: string) => ipcRenderer.invoke("documents:generate", clientId),
  getClientDocuments: (clientId: string) => ipcRenderer.invoke("documents:getAll", clientId),

  // Settings
  getSettings: () => ipcRenderer.invoke("settings:get"),
  saveSettings: (settings: any) => ipcRenderer.invoke("settings:save", settings),

  // Jobs / Automation Centre
  getJobs: () => ipcRenderer.invoke("jobs:getAll"),
  runSchedulerCycle: () => ipcRenderer.invoke("jobs:runCycle"),
  retryJob: (jobId: string) => ipcRenderer.invoke("jobs:retry", jobId),
  cancelJob: (jobId: string) => ipcRenderer.invoke("jobs:cancel", jobId),

  // Safe Shutdown
  triggerSafeShutdown: (emergency?: boolean) => ipcRenderer.invoke("system:shutdown", emergency),
};

contextBridge.exposeInMainWorld("electronAPI", electronAPI);

export type ElectronAPI = typeof electronAPI;
