import { create } from "zustand";

export type ViewType =
  | "dashboard"
  | "clients"
  | "debtors"
  | "invoices"
  | "rectification"
  | "cases"
  | "communications"
  | "reports"
  | "automation"
  | "audit"
  | "settings";

export interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

interface AppStore {
  currentView: ViewType;
  setView: (view: ViewType) => void;

  // Rectification State helper
  rectifyingInvoiceId: string | null;
  startRectification: (invoiceId: string) => void;

  // Selected Client/Debtor IDs for drilldown
  selectedClientId: string | null;
  setSelectedClientId: (id: string | null) => void;

  // Toast System
  toasts: Toast[];
  addToast: (message: string, type: "success" | "error" | "info") => void;
  removeToast: (id: string) => void;

  // Sync state
  isDbConnected: boolean;
  setDbConnected: (connected: boolean) => void;
}

export const useAppStore = create<AppStore>((set) => ({
  currentView: "dashboard",
  setView: (view) => set({ currentView: view }),

  rectifyingInvoiceId: null,
  startRectification: (invoiceId) =>
    set({ rectifyingInvoiceId: invoiceId, currentView: "rectification" }),

  selectedClientId: null,
  setSelectedClientId: (id) => set({ selectedClientId: id }),

  toasts: [],
  addToast: (message, type) => {
    const id = Math.random().toString(36).substring(7);
    set((state) => ({ toasts: [...state.toasts, { id, message, type }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 4000);
  },
  removeToast: (id) => set({ toasts: [] }), // simplify for multi resets or simple clears

  isDbConnected: true,
  setDbConnected: (connected) => set({ isDbConnected: connected }),
}));
export type { AppStore };
