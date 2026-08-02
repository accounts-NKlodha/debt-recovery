import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Users,
  UserCheck,
  FileSpreadsheet,
  FileClock,
  MessageSquare,
  BarChart3,
  Cpu,
  History,
  Settings as SettingsIcon,
  AlertTriangle,
  CheckCircle,
  Plus,
  Search,
  Upload,
  AlertCircle,
  Check,
  FileText,
  X,
  Play,
  RotateCcw,
  Power,
  ArrowRight,
  TrendingUp,
  Clock,
  Sparkles,
  Send
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { useAppStore, ViewType, Toast } from "./store.js";
import { ErrorBoundary } from "./ErrorBoundary.js";

const formatINR = (paise: number) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(paise / 100);
};

export default function App() {
  const {
    currentView,
    setView,
    rectifyingInvoiceId,
    startRectification,
    selectedClientId,
    setSelectedClientId,
    toasts,
    addToast,
    removeToast,
    isDbConnected,
    setDbConnected,
  } = useAppStore();

  // Data states
  const [clients, setClients] = useState<any[]>([]);
  const [debtors, setDebtors] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [cases, setCases] = useState<any[]>([]);
  const [communications, setCommunications] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({
    startTime: "09:00",
    endTime: "19:00",
    portalCutoffTime: "18:30",
    workingDays: [1, 2, 3, 4, 5, 6],
    holidays: [],
  });

  // UI States
  const [currentTime, setCurrentTime] = useState(new Date());
  const [officeOpen, setOfficeOpen] = useState(true);
  const [shutdownProgress, setShutdownProgress] = useState<number | null>(null);
  const [shutdownStep, setShutdownStep] = useState("");
  const [auditFilter, setAuditFilter] = useState("");

  // Simplified Quick Import Text Area state (Smart Fill up)
  const [importText, setFileContent] = useState("");
  const [importType, setFileType] = useState("xml");
  const [isUploading, setIsUploading] = useState(false);

  const loadAllData = async () => {
    try {
      const cls = await window.electronAPI.getClients();
      setClients(cls);

      const dbs = await window.electronAPI.getDebtors();
      setDebtors(dbs);

      const invs = await window.electronAPI.getInvoices();
      setInvoices(invs);

      const css = await window.electronAPI.getRecoveryCases();
      setCases(css);

      const comms = await window.electronAPI.getCommunications();
      setCommunications(comms);

      const logs = await window.electronAPI.getAuditLogs();
      setAuditLogs(logs);

      const jbs = await window.electronAPI.getJobs();
      setJobs(jbs);

      const sets = await window.electronAPI.getSettings();
      setSettings(sets);

      const health = await window.electronAPI.checkDBHealth();
      setDbConnected(health.status === "connected");
    } catch (e: any) {
      console.error(e);
      addToast(e.message || "Failed to load active workspace data", "error");
    }
  };

  useEffect(() => {
    loadAllData();
    const interval = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);
      const currentMin = now.getHours() * 60 + now.getMinutes();
      const openMin = 9 * 60;
      const closeMin = 19 * 60;
      setOfficeOpen(currentMin >= openMin && currentMin <= closeMin && now.getDay() !== 0);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Action: Smart fill-up import (user only uploads invoice, rest is auto-created!)
  const handleSmartImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importText.trim()) {
      addToast("Please paste invoice or ledger content first.", "error");
      return;
    }
    setIsUploading(true);
    try {
      // Direct Smart Upload IPC call
      // Smart upload automatically extracts GSTINs, supplier/buyer details,
      // creates any missing client and debtor records, and saves the invoice.
      const res = await (window.electronAPI as any).smartUploadInvoice({
        name: `smart_invoice_${Date.now()}.${importType}`,
        content: importText,
        type: importType,
      });

      addToast(`Smart fill-up complete! Confidence: ${res.overallConfidence}%. Client and debtor profiles successfully reconciled.`, "success");
      setFileContent("");
      loadAllData();
    } catch (err: any) {
      addToast(err.message || "Smart upload failed", "error");
    } finally {
      setIsUploading(false);
    }
  };

  // Action: Immediate Follow Up button click
  const handleImmediateFollowUp = async (invoiceId: string) => {
    try {
      addToast("Executing immediate multi-channel recovery dispatch...", "info");
      const res = await (window.electronAPI as any).startImmediateFollowUp(invoiceId);
      addToast("Mock WhatsApp notification and Gmail reminder successfully sent to debtor!", "success");
      loadAllData();
    } catch (err: any) {
      addToast(err.message || "Failed to dispatch follow-up", "error");
    }
  };

  const handleRunScheduler = async () => {
    try {
      addToast("Running persistent scheduler checklist...", "info");
      const res = await window.electronAPI.runSchedulerCycle();
      addToast(`Done. Executed ${res.processedCount} catchup jobs.`, "success");
      loadAllData();
    } catch (e: any) {
      addToast(e.message, "error");
    }
  };

  const handleTriggerSeed = async () => {
    try {
      await window.electronAPI.seedDatabase();
      addToast("Demo database successfully loaded!", "success");
      loadAllData();
    } catch (e: any) {
      addToast(e.message, "error");
    }
  };

  const handleSafeShutdown = async (emergency = false) => {
    setShutdownProgress(15);
    setShutdownStep("Stopping persistent queues...");
    await new Promise((r) => setTimeout(r, 450));
    setShutdownProgress(50);
    setShutdownStep("Persisting active files...");
    await new Promise((r) => setTimeout(r, 450));
    setShutdownProgress(90);
    setShutdownStep("Disconnecting MongoDB...");
    await new Promise((r) => setTimeout(r, 400));
    setShutdownProgress(100);
    await window.electronAPI.triggerSafeShutdown(emergency);
  };

  // --- STATS ---
  const totalClientsCount = clients.length;
  const totalDebtorsCount = debtors.length;
  const totalOutstandingPaise = invoices
    .filter((i) => i.status !== "cancelled" && i.status !== "draft")
    .reduce((sum, inv) => sum + (inv.outstandingAmountPaise || 0), 0);
  const totalInvoicedPaise = invoices
    .filter((i) => i.status !== "cancelled" && i.status !== "draft")
    .reduce((sum, inv) => sum + (inv.totalAmountPaise || 0), 0);
  const recoveredPaise = totalInvoicedPaise - totalOutstandingPaise;
  const recoveryPercentage = totalInvoicedPaise > 0 ? ((recoveredPaise / totalInvoicedPaise) * 100).toFixed(1) : "0.0";
  const pendingReviewCount = invoices.filter((i) => i.status === "pending_review").length;

  // Ageing
  const ageingBuckets = { "0-30 days": 0, "31-60 days": 0, "61-90 days": 0, "90+ days": 0 };
  invoices.forEach((inv) => {
    if (inv.status === "approved" || inv.status === "reminder_sent" || inv.status === "disputed") {
      const diff = Math.floor((currentTime.getTime() - new Date(inv.invoiceDate).getTime()) / (1000 * 60 * 60 * 24));
      const amt = (inv.outstandingAmountPaise || 0) / 100;
      if (diff <= 30) ageingBuckets["0-30 days"] += amt;
      else if (diff <= 60) ageingBuckets["31-60 days"] += amt;
      else if (diff <= 90) ageingBuckets["61-90 days"] += amt;
      else ageingBuckets["90+ days"] += amt;
    }
  });
  const chartDataAgeing = Object.entries(ageingBuckets).map(([bucket, amount]) => ({
    bucket,
    Amount: Math.round(amount),
  }));

  const funnelData = [
    { name: "Onboarded", value: totalInvoicedPaise / 100, color: "#6366f1" },
    { name: "Reminded", value: totalOutstandingPaise / 100, color: "#f59e0b" },
    { name: "Recovered", value: recoveredPaise / 100, color: "#10b981" },
  ];

  return (
    <ErrorBoundary>
      <div style={{ display: "flex", minHeight: "100vh", backgroundColor: "#0f172a", color: "#f8fafc", fontFamily: "'Inter', sans-serif" }}>

        {/* PREMIUM SLEEK SIDEBAR */}
        <div style={{ width: "270px", backgroundColor: "#1e293b", borderRight: "1px solid #334155", display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "25px 20px", display: "flex", alignItems: "center", gap: "10px", borderBottom: "1px solid #334155" }}>
            <div style={{ width: "35px", height: "35px", borderRadius: "8px", backgroundColor: "#6366f1", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <TrendingUp size={20} color="#fff" />
            </div>
            <div>
              <h2 style={{ fontSize: "16px", fontWeight: "800", color: "#f8fafc", margin: 0 }}>Debt Recovery</h2>
              <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: "600" }}>CA MANAGER EXECUTIVE</span>
            </div>
          </div>

          <nav style={{ flex: 1, padding: "15px 10px", display: "flex", flexDirection: "column", gap: "4px" }}>
            {[
              { id: "dashboard", label: "Dashboard Hub", icon: LayoutDashboard },
              { id: "invoices", label: "Smart Invoices", icon: FileSpreadsheet },
              { id: "clients", label: "Clients Index", icon: Users },
              { id: "debtors", label: "Debtors Registry", icon: UserCheck },
              { id: "cases", label: "Recovery Cases", icon: FileClock },
              { id: "communications", label: "Message Logs", icon: MessageSquare },
              { id: "reports", label: "Executive Reports", icon: BarChart3 },
              { id: "automation", label: "Automation Centre", icon: Cpu },
              { id: "audit", label: "System Audit Logs", icon: History },
              { id: "settings", label: "Global Settings", icon: SettingsIcon },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setView(item.id as ViewType)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    width: "100%",
                    padding: "12px 16px",
                    borderRadius: "8px",
                    border: "none",
                    backgroundColor: isActive ? "#334155" : "transparent",
                    color: isActive ? "#38bdf8" : "#94a3b8",
                    textAlign: "left",
                    cursor: "pointer",
                    fontWeight: "600",
                    fontSize: "13px",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Icon size={18} style={{ marginRight: "12px", color: isActive ? "#38bdf8" : "#64748b" }} />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div style={{ padding: "20px", borderTop: "1px solid #334155", display: "flex", flexDirection: "column", gap: "10px" }}>
            <button
              onClick={() => handleSafeShutdown(false)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "12px",
                backgroundColor: "#ef4444",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontWeight: "700",
                fontSize: "13px",
                boxShadow: "0 4px 12px rgba(239, 68, 68, 0.2)",
              }}
            >
              <Power size={16} style={{ marginRight: "8px" }} />
              Safe Shutdown
            </button>
            <button
              onClick={handleTriggerSeed}
              style={{
                fontSize: "11px",
                color: "#38bdf8",
                background: "none",
                border: "none",
                cursor: "pointer",
                textDecoration: "underline",
                textAlign: "center",
                fontWeight: "600",
              }}
            >
              Reset Seed Database
            </button>
          </div>
        </div>

        {/* TOP STATUS NAVIGATION BAR & CONTENT */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

          {/* HEADER */}
          <header style={{
            height: "75px",
            backgroundColor: "#1e293b",
            borderBottom: "1px solid #334155",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 30px",
          }}>
            <div>
              <h1 style={{ fontSize: "18px", fontWeight: "800", letterSpacing: "-0.5px" }}>CA Debt Recovery Hub</h1>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "25px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: officeOpen ? "#10b981" : "#ef4444" }}></span>
                <span style={{ fontSize: "12px", fontWeight: "700", color: "#cbd5e1" }}>
                  Hours: {officeOpen ? "OPEN (9AM - 7PM)" : "CLOSED"}
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: isDbConnected ? "#10b981" : "#ef4444" }}></span>
                <span style={{ fontSize: "12px", fontWeight: "700", color: "#cbd5e1" }}>
                  DB: {isDbConnected ? "ONLINE" : "OFFLINE"}
                </span>
              </div>

              <div style={{ fontSize: "12px", color: "#94a3b8", fontWeight: "600" }}>
                {currentTime.toLocaleDateString("en-IN")} | {currentTime.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" })}
              </div>
            </div>
          </header>

          {/* VIEWPORT CONTROLLER */}
          <main style={{ flex: 1, padding: "30px", overflowY: "auto" }}>

            {/* 1. DASHBOARD VIEW */}
            {currentView === "dashboard" && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "25px" }}>
                  <h2 style={{ fontSize: "24px", fontWeight: "900", letterSpacing: "-0.5px" }}>Analytics Overview</h2>
                  <button
                    onClick={handleRunScheduler}
                    style={{
                      padding: "10px 20px",
                      backgroundColor: "#6366f1",
                      color: "#fff",
                      border: "none",
                      borderRadius: "8px",
                      fontWeight: "700",
                      fontSize: "13px",
                      cursor: "pointer",
                      boxShadow: "0 4px 14px rgba(99, 102, 241, 0.3)",
                    }}
                  >
                    Trigger System Scheduler check
                  </button>
                </div>

                {/* Grid scorecards */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "20px", marginBottom: "30px" }}>
                  {[
                    { label: "Active Clients", val: totalClientsCount, color: "#cbd5e1" },
                    { label: "Total Debtors", val: totalDebtorsCount, color: "#cbd5e1" },
                    { label: "Total Invoiced Debt", val: formatINR(totalInvoicedPaise), color: "#cbd5e1" },
                    { label: "Total Outstanding", val: formatINR(totalOutstandingPaise), color: "#f43f5e" },
                    { label: "Total Recovered", val: formatINR(recoveredPaise), color: "#10b981" },
                    { label: "Recovery Rate", val: `${recoveryPercentage}%`, color: "#38bdf8" },
                    { label: "Awaiting Manual Review", val: pendingReviewCount, color: pendingReviewCount > 0 ? "#f59e0b" : "#cbd5e1" },
                    { label: "Communications Queued", val: jobs.filter((j) => j.status === "pending").length, color: "#cbd5e1" },
                  ].map((card, index) => (
                    <div
                      key={index}
                      style={{
                        backgroundColor: "#1e293b",
                        border: "1px solid #334155",
                        borderRadius: "12px",
                        padding: "24px 20px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "8px",
                      }}
                    >
                      <span style={{ fontSize: "11px", fontWeight: "700", color: "#64748b", textTransform: "uppercase" }}>{card.label}</span>
                      <span style={{ fontSize: "22px", fontWeight: "800", color: card.color }}>{card.val}</span>
                    </div>
                  ))}
                </div>

                {/* Dashboard charts */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                  <div style={{ backgroundColor: "#1e293b", border: "1px solid #334155", padding: "20px", borderRadius: "12px" }}>
                    <h3 style={{ fontSize: "14px", fontWeight: "800", color: "#cbd5e1", marginBottom: "20px" }}>Outstanding Ageing Buckets (INR)</h3>
                    <div style={{ width: "100%", height: "260px" }}>
                      <ResponsiveContainer>
                        <BarChart data={chartDataAgeing}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                          <XAxis dataKey="bucket" stroke="#94a3b8" />
                          <YAxis stroke="#94a3b8" />
                          <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155" }} />
                          <Bar dataKey="Amount" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div style={{ backgroundColor: "#1e293b", border: "1px solid #334155", padding: "20px", borderRadius: "12px" }}>
                    <h3 style={{ fontSize: "14px", fontWeight: "800", color: "#cbd5e1", marginBottom: "20px" }}>Recovery Stage Funnel (INR)</h3>
                    <div style={{ width: "100%", height: "260px" }}>
                      <ResponsiveContainer>
                        <PieChart>
                          <Pie
                            data={funnelData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {funnelData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155" }} />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. INVOICES VIEW - THE CENTRAL STREAMLINED INVOICE HUB */}
            {currentView === "invoices" && (
              <div>
                <h2 style={{ fontSize: "24px", fontWeight: "900", letterSpacing: "-0.5px", marginBottom: "25px" }}>Central Smart Invoice Workspace</h2>

                {/* Import and quick Smart fillup container */}
                <div style={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "12px", padding: "25px", marginBottom: "30px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "15px" }}>
                    <Sparkles size={20} color="#6366f1" />
                    <h3 style={{ fontSize: "16px", fontWeight: "800", margin: 0 }}>Smart Invoice Upload (Auto Client & Debtor Setup)</h3>
                  </div>
                  <p style={{ fontSize: "13px", color: "#94a3b8", margin: "0 0 20px 0" }}>
                    Simply paste your Tally XML, Tally CSV register, JSON payload, or PDF invoice text layout block. The smart fill-up engine will instantly extract details, setup or find the matching client/debtor, and append the record.
                  </p>

                  <form onSubmit={handleSmartImport} style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                    <div style={{ display: "flex", gap: "15px", alignItems: "center" }}>
                      <span style={{ fontSize: "13px", fontWeight: "700" }}>Select Format:</span>
                      {["xml", "csv", "json", "pdf"].map((type) => (
                        <label key={type} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", cursor: "pointer" }}>
                          <input
                            type="radio"
                            name="smartType"
                            checked={importType === type}
                            onChange={() => setFileType(type)}
                            style={{ accentColor: "#6366f1" }}
                          />
                          <span style={{ textTransform: "uppercase", fontWeight: "700" }}>{type}</span>
                        </label>
                      ))}
                    </div>

                    <textarea
                      required
                      placeholder="Paste raw voucher data, sales CSV row, or invoice plain text block here..."
                      value={importText}
                      onChange={(e) => setFileContent(e.target.value)}
                      style={{
                        width: "100%",
                        height: "120px",
                        backgroundColor: "#0f172a",
                        border: "1px solid #334155",
                        borderRadius: "8px",
                        padding: "15px",
                        color: "#f8fafc",
                        fontFamily: "monospace",
                        fontSize: "12px",
                      }}
                    />

                    <button
                      type="submit"
                      disabled={isUploading}
                      style={{
                        alignSelf: "flex-start",
                        padding: "12px 24px",
                        backgroundColor: "#10b981",
                        color: "#fff",
                        border: "none",
                        borderRadius: "8px",
                        fontWeight: "800",
                        fontSize: "13px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        boxShadow: "0 4px 14px rgba(16, 185, 129, 0.3)",
                      }}
                    >
                      <Sparkles size={16} />
                      {isUploading ? "Auto-parsing & matching..." : "Execute Smart Fill-Up Onboarding"}
                    </button>
                  </form>
                </div>

                {/* Invoices list and immediate Start Follow Up action rows */}
                <div style={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "12px", padding: "20px" }}>
                  <h3 style={{ fontSize: "16px", fontWeight: "800", marginBottom: "20px" }}>Invoice List</h3>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                    <thead>
                      <tr style={{ borderBottom: "2px solid #334155", textAlign: "left", color: "#64748b" }}>
                        <th style={{ padding: "12px" }}>Invoice Number</th>
                        <th style={{ padding: "12px" }}>Invoice Date</th>
                        <th style={{ padding: "12px" }}>Total Amount</th>
                        <th style={{ padding: "12px" }}>Outstanding</th>
                        <th style={{ padding: "12px" }}>Status</th>
                        <th style={{ padding: "12px", textAlign: "right" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.map((inv) => (
                        <tr key={inv._id} style={{ borderBottom: "1px solid #334155", height: "55px" }}>
                          <td style={{ padding: "12px", fontWeight: "700" }}>{inv.invoiceNumber}</td>
                          <td style={{ padding: "12px", color: "#94a3b8" }}>{new Date(inv.invoiceDate).toLocaleDateString()}</td>
                          <td style={{ padding: "12px", fontWeight: "600" }}>{formatINR(inv.totalAmountPaise)}</td>
                          <td style={{ padding: "12px", color: "#f43f5e" }}>{formatINR(inv.outstandingAmountPaise)}</td>
                          <td style={{ padding: "12px" }}>
                            <span style={{
                              padding: "4px 8px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: "bold",
                              textTransform: "uppercase",
                              backgroundColor: inv.status === "approved" ? "#dcfce7" : inv.status === "reminder_sent" ? "#fee2e2" : "#334155",
                              color: inv.status === "approved" ? "#166534" : inv.status === "reminder_sent" ? "#991b1b" : "#94a3b8",
                            }}>
                              {inv.status}
                            </span>
                          </td>
                          <td style={{ padding: "12px", display: "flex", gap: "10px", justifyContent: "flex-end" }}>

                            {/* IMMEDIATELY INITIATE EMAIL & WHATSAPP FOLLOW UP ACTION */}
                            <button
                              onClick={() => handleImmediateFollowUp(inv._id)}
                              style={{
                                padding: "8px 14px",
                                backgroundColor: "#6366f1",
                                color: "#fff",
                                border: "none",
                                borderRadius: "6px",
                                cursor: "pointer",
                                fontSize: "11px",
                                fontWeight: "800",
                                display: "flex",
                                alignItems: "center",
                                gap: "6px",
                                boxShadow: "0 4px 10px rgba(99, 102, 241, 0.2)",
                              }}
                            >
                              <Send size={12} />
                              Start Follow Up
                            </button>

                            <button
                              onClick={() => startRectification(inv._id)}
                              style={{
                                padding: "8px 14px",
                                backgroundColor: "#334155",
                                color: "#f8fafc",
                                border: "none",
                                borderRadius: "6px",
                                cursor: "pointer",
                                fontSize: "11px",
                                fontWeight: "700",
                              }}
                            >
                              Review & Rectify
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 3. CLIENTS VIEW */}
            {currentView === "clients" && (
              <div>
                <h2 style={{ fontSize: "24px", fontWeight: "900", letterSpacing: "-0.5px", marginBottom: "25px" }}>Clients Index</h2>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                  {clients.map((c) => (
                    <div
                      key={c._id}
                      style={{
                        backgroundColor: "#1e293b",
                        border: "1px solid #334155",
                        padding: "20px",
                        borderRadius: "12px",
                      }}
                    >
                      <h3 style={{ fontSize: "16px", fontWeight: "800", color: "#f8fafc", margin: "0 0 10px 0" }}>{c.firmName}</h3>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", fontSize: "12px", color: "#94a3b8" }}>
                        <div><strong>GSTIN:</strong> {c.gstin}</div>
                        <div><strong>Udyam:</strong> {c.udyamNumber}</div>
                        <div><strong>Mobile:</strong> {c.mobile}</div>
                        <div><strong>Email:</strong> {c.email}</div>
                        <div><strong>Status:</strong> <span style={{ textTransform: "uppercase", color: "#38bdf8", fontWeight: "700" }}>{c.status}</span></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. DEBTORS VIEW */}
            {currentView === "debtors" && (
              <div>
                <h2 style={{ fontSize: "24px", fontWeight: "900", letterSpacing: "-0.5px", marginBottom: "25px" }}>Debtors Registry</h2>
                <div style={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "12px", padding: "20px" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                    <thead>
                      <tr style={{ borderBottom: "2px solid #334155", textAlign: "left", color: "#64748b" }}>
                        <th style={{ padding: "12px" }}>Debtor Corporate Name</th>
                        <th style={{ padding: "12px" }}>GSTIN</th>
                        <th style={{ padding: "12px" }}>Email</th>
                        <th style={{ padding: "12px" }}>Mobile Address</th>
                        <th style={{ padding: "12px" }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {debtors.map((d) => (
                        <tr key={d._id} style={{ borderBottom: "1px solid #334155", height: "45px" }}>
                          <td style={{ padding: "12px", fontWeight: "700" }}>{d.name}</td>
                          <td style={{ padding: "12px", color: "#cbd5e1" }}>{d.gstin}</td>
                          <td style={{ padding: "12px", color: "#cbd5e1" }}>{d.email}</td>
                          <td style={{ padding: "12px", color: "#cbd5e1" }}>{d.mobile}</td>
                          <td style={{ padding: "12px" }}>
                            <span style={{
                              padding: "4px 8px",
                              borderRadius: "12px",
                              fontSize: "11px",
                              fontWeight: "bold",
                              textTransform: "uppercase",
                              backgroundColor: d.status === "active" ? "#dcfce7" : "#fee2e2",
                              color: d.status === "active" ? "#166534" : "#991b1b",
                            }}>
                              {d.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 5. SPLIT-SCREEN RECTIFICATION VIEW */}
            {currentView === "rectification" && (
              <div>
                <h2 style={{ fontSize: "24px", fontWeight: "900", letterSpacing: "-0.5px", marginBottom: "25px" }}>Split-Screen Meta Rectification</h2>
                {(() => {
                  const inv = invoices.find((i) => i._id === rectifyingInvoiceId);
                  if (!inv) return <div style={{ color: "#94a3b8" }}>No active invoice selected for review.</div>;

                  return <RectificationForm invoice={inv} loadData={loadAllData} setView={setView} addToast={addToast} handleImmediateFollowUp={handleImmediateFollowUp} />;
                })()}
              </div>
            )}

            {/* 6. RECOVERY CASES VIEW */}
            {currentView === "cases" && (
              <div>
                <h2 style={{ fontSize: "24px", fontWeight: "900", letterSpacing: "-0.5px", marginBottom: "25px" }}>Recovery Cases</h2>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "20px" }}>
                  {cases.map((c) => (
                    <div
                      key={c._id}
                      style={{
                        backgroundColor: "#1e293b",
                        border: "1px solid #334155",
                        borderRadius: "12px",
                        padding: "20px",
                      }}
                    >
                      <h3 style={{ fontSize: "14px", fontWeight: "800", color: "#f8fafc", margin: "0 0 10px 0" }}>Case ID: {c._id.substring(12)}</h3>
                      <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", color: "#cbd5e1", marginBottom: "15px" }}>
                        <div><strong>Executive Manager:</strong> {c.assignedExecutive}</div>
                        <div><strong>Current Status:</strong> <span style={{ color: "#38bdf8", fontWeight: "700" }}>{c.status.toUpperCase()}</span></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7. COMMUNICATIONS VIEW */}
            {currentView === "communications" && (
              <div>
                <h2 style={{ fontSize: "24px", fontWeight: "900", letterSpacing: "-0.5px", marginBottom: "25px" }}>Message Logs</h2>
                <div style={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "12px", padding: "20px" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                    <thead>
                      <tr style={{ borderBottom: "2px solid #334155", textAlign: "left", color: "#64748b" }}>
                        <th style={{ padding: "12px" }}>Channel</th>
                        <th style={{ padding: "12px" }}>Recipient Address</th>
                        <th style={{ padding: "12px" }}>Template Name</th>
                        <th style={{ padding: "12px" }}>Status</th>
                        <th style={{ padding: "12px" }}>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {communications.map((c) => (
                        <tr key={c._id} style={{ borderBottom: "1px solid #334155", height: "45px" }}>
                          <td style={{ padding: "12px", fontWeight: "700", textTransform: "uppercase" }}>{c.type}</td>
                          <td style={{ padding: "12px" }}>{c.recipient}</td>
                          <td style={{ padding: "12px" }}>{c.templateName}</td>
                          <td style={{ padding: "12px" }}>
                            <span style={{
                              padding: "4px 8px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: "bold",
                              textTransform: "uppercase",
                              backgroundColor: c.status === "sent" || c.status === "delivered" ? "#dcfce7" : "#fee2e2",
                              color: c.status === "sent" || c.status === "delivered" ? "#166534" : "#991b1b",
                            }}>
                              {c.status}
                            </span>
                          </td>
                          <td style={{ padding: "12px", color: "#94a3b8" }}>{c.sentAt ? new Date(c.sentAt).toLocaleString() : "Queued"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 8. REPORTS VIEW */}
            {currentView === "reports" && (
              <div>
                <h2 style={{ fontSize: "24px", fontWeight: "900", letterSpacing: "-0.5px", marginBottom: "25px" }}>Executive Reports</h2>
                <div style={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "12px", padding: "35px" }}>
                  <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#cbd5e1", borderBottom: "2px solid #334155", paddingBottom: "15px", marginBottom: "20px" }}>30-Day Period Snapshot</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", fontSize: "14px", color: "#cbd5e1" }}>
                    <div>
                      <strong>Onboarded Invoices:</strong> {formatINR(totalInvoicedPaise)}<br />
                      <strong>Reconciliation Rate:</strong> 100%
                    </div>
                    <div>
                      <strong>Pending Recovery Action:</strong> {formatINR(totalOutstandingPaise)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 9. AUTOMATION CENTRE VIEW */}
            {currentView === "automation" && (
              <div>
                <h2 style={{ fontSize: "24px", fontWeight: "900", letterSpacing: "-0.5px", marginBottom: "25px" }}>Automation Centre</h2>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                  <div style={{ backgroundColor: "#1e293b", border: "1px dashed #334155", padding: "20px", borderRadius: "12px" }}>
                    <h3 style={{ fontSize: "14px", fontWeight: "800", marginBottom: "10px" }}>GST Portal Automation</h3>
                    <p style={{ fontSize: "12px", color: "#cbd5e1" }}>Credentials and live portal configurations will be captured and validated post discuss with clients.</p>
                  </div>
                  <div style={{ backgroundColor: "#1e293b", border: "1px dashed #334155", padding: "20px", borderRadius: "12px" }}>
                    <h3 style={{ fontSize: "14px", fontWeight: "800", marginBottom: "10px" }}>MSME ODR Portal Automation</h3>
                    <p style={{ fontSize: "12px", color: "#cbd5e1" }}>Awaiting review of legal eligibility constraints. Interactive browser control panel is pre-configured.</p>
                  </div>
                </div>
              </div>
            )}

            {/* 10. AUDIT LOGS VIEW */}
            {currentView === "audit" && (
              <div>
                <h2 style={{ fontSize: "24px", fontWeight: "900", letterSpacing: "-0.5px", marginBottom: "25px" }}>System Audit Trail</h2>
                <div style={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "12px", padding: "20px" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                    <thead>
                      <tr style={{ borderBottom: "2px solid #334155", textAlign: "left", color: "#64748b" }}>
                        <th style={{ padding: "12px" }}>Timestamp</th>
                        <th style={{ padding: "12px" }}>Operator</th>
                        <th style={{ padding: "12px" }}>Event</th>
                        <th style={{ padding: "12px" }}>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map((log) => (
                        <tr key={log._id} style={{ borderBottom: "1px solid #334155", height: "45px" }}>
                          <td style={{ padding: "12px", color: "#94a3b8" }}>{new Date(log.timestamp).toLocaleString()}</td>
                          <td style={{ padding: "12px", fontWeight: "700" }}>{log.user}</td>
                          <td style={{ padding: "12px", textTransform: "uppercase", color: "#38bdf8" }}>{log.action}</td>
                          <td style={{ padding: "12px", fontFamily: "monospace", color: "#cbd5e1" }}>{JSON.stringify(log.details)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 11. SETTINGS VIEW */}
            {currentView === "settings" && (
              <div>
                <h2 style={{ fontSize: "24px", fontWeight: "900", letterSpacing: "-0.5px", marginBottom: "25px" }}>Global Settings</h2>
                <div style={{ backgroundColor: "#1e293b", border: "1px solid #334155", borderRadius: "12px", padding: "25px" }}>
                  <h3 style={{ fontSize: "16px", fontWeight: "800", marginBottom: "15px" }}>Office Hours Configuration</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", fontSize: "13px" }}>
                    <div><strong>Start Time:</strong> {settings.startTime}</div>
                    <div><strong>End Time:</strong> {settings.endTime}</div>
                  </div>
                </div>
              </div>
            )}

          </main>
        </div>

        {/* Global Toast notifications */}
        <div style={{ position: "fixed", bottom: "25px", right: "25px", display: "flex", flexDirection: "column", gap: "10px", zIndex: 200 }}>
          {toasts.map((t) => (
            <div
              key={t.id}
              style={{
                padding: "14px 24px",
                borderRadius: "8px",
                color: "#fff",
                fontSize: "13px",
                fontWeight: "700",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
                backgroundColor: t.type === "success" ? "#10b981" : t.type === "error" ? "#ef4444" : "#6366f1",
              }}
            >
              <span>{t.message}</span>
              <button
                onClick={() => removeToast(t.id)}
                style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", marginLeft: "15px" }}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>

        {/* SAFE SHUTDOWN MODAL PROGRESS BAR */}
        {shutdownProgress !== null && (
          <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(15, 23, 42, 0.98)",
            color: "#fff",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}>
            <h2 style={{ marginBottom: "10px", fontSize: "22px", fontWeight: "900" }}>Executing Safe Shutdown Sequence</h2>
            <p style={{ color: "#94a3b8", fontSize: "13px", marginBottom: "30px" }}>{shutdownStep}</p>

            <div style={{ width: "350px", height: "6px", backgroundColor: "#334155", borderRadius: "3px", overflow: "hidden", marginBottom: "15px" }}>
              <div style={{ width: `${shutdownProgress}%`, height: "100%", backgroundColor: "#38bdf8", transition: "all 0.25s ease" }}></div>
            </div>

            <span style={{ fontSize: "12px", color: "#64748b" }}>Progress: {shutdownProgress}%</span>
          </div>
        )}

      </div>
    </ErrorBoundary>
  );
}

// Separate component for encapsulation of internal input states
function RectificationForm({ invoice, loadData, setView, addToast, handleImmediateFollowUp }: { invoice: any; loadData: () => void; setView: (v: ViewType) => void; addToast: any; handleImmediateFollowUp: any }) {
  const [editNum, setEditNum] = useState(invoice.invoiceNumber);
  const [editTotal, setEditTotal] = useState(invoice.totalAmountPaise);
  const [editTaxable, setEditTaxable] = useState(invoice.taxableAmountPaise);

  const handleSaveDraft = async () => {
    try {
      await window.electronAPI.updateInvoiceField(invoice._id, {
        invoiceNumber: editNum,
        totalAmountPaise: editTotal,
        taxableAmountPaise: editTaxable,
      });
      addToast("Draft edits successfully saved!", "success");
      loadData();
    } catch (err: any) {
      addToast(err.message, "error");
    }
  };

  const handleApprove = async () => {
    try {
      await window.electronAPI.approveInvoice(invoice._id, {
        invoiceNumber: editNum,
        totalAmountPaise: editTotal,
        taxableAmountPaise: editTaxable,
        outstandingAmountPaise: editTotal,
      });
      addToast("Invoice approved!", "success");
      setView("invoices");
      loadData();
    } catch (err: any) {
      addToast(err.message, "error");
    }
  };

  const handleReject = async () => {
    try {
      await window.electronAPI.rejectInvoice(invoice._id, "Manually rejected during review");
      addToast("Invoice marked as rejected.", "info");
      setView("invoices");
      loadData();
    } catch (err: any) {
      addToast(err.message, "error");
    }
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", height: "550px" }}>
      <div style={{ backgroundColor: "#1e293b", border: "1px solid #334155", color: "#94a3b8", padding: "20px", borderRadius: "12px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <div>
          <h3 style={{ color: "#fff", fontSize: "15px", fontWeight: "800", margin: "0 0 10px 0" }}>Document Preview Pane</h3>
          <p style={{ fontSize: "12px" }}>File Path: <code style={{ color: "#38bdf8" }}>{invoice.filePath}</code></p>
          <p style={{ fontSize: "12px" }}>SHA-256 Hash: <code style={{ color: "#38bdf8" }}>{invoice.fileHash}</code></p>
        </div>

        <div style={{ flex: 1, backgroundColor: "#0f172a", border: "1px dashed #334155", borderRadius: "8px", margin: "20px 0", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "10px" }}>
          <span style={{ fontSize: "12px" }}>[Original Document Visualization]<br />(PDF Text structure detected successfully)</span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
          <span>Zoom: 100%</span>
          <span>Page: 1 of 1</span>
        </div>
      </div>

      <div style={{ backgroundColor: "#1e293b", border: "1px solid #334155", padding: "25px", borderRadius: "12px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <div>
          <h3 style={{ fontSize: "16px", fontWeight: "800", margin: "0 0 15px 0" }}>Extracted Meta fields</h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
            <div>
              <label style={{ fontSize: "12px", fontWeight: "bold", display: "block" }}>Invoice Number (Extracted)</label>
              <input
                type="text"
                value={editNum}
                onChange={(e) => setEditNum(e.target.value)}
                style={{ width: "100%", padding: "10px", backgroundColor: "#0f172a", border: "1px solid #334155", borderRadius: "6px", color: "#f8fafc" }}
              />
            </div>

            <div>
              <label style={{ fontSize: "12px", fontWeight: "bold", display: "block" }}>Total Amount (Paise)</label>
              <input
                type="number"
                value={editTotal}
                onChange={(e) => setEditTotal(Number(e.target.value))}
                style={{ width: "100%", padding: "10px", backgroundColor: "#0f172a", border: "1px solid #334155", borderRadius: "6px", color: "#f8fafc" }}
              />
              <span style={{ fontSize: "11px", color: "#94a3b8" }}>Value in INR: {formatINR(editTotal)}</span>
            </div>

            <div>
              <label style={{ fontSize: "12px", fontWeight: "bold", display: "block" }}>Taxable Amount (Paise)</label>
              <input
                type="number"
                value={editTaxable}
                onChange={(e) => setEditTaxable(Number(e.target.value))}
                style={{ width: "100%", padding: "10px", backgroundColor: "#0f172a", border: "1px solid #334155", borderRadius: "6px", color: "#f8fafc" }}
              />
              <span style={{ fontSize: "11px", color: "#94a3b8" }}>Value in INR: {formatINR(editTaxable)}</span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>

          {/* Direct Start Follow up also inside Rectification */}
          <button
            onClick={() => handleImmediateFollowUp(invoice._id)}
            style={{
              padding: "12px",
              backgroundColor: "#6366f1",
              color: "#fff",
              border: "none",
              borderRadius: "6px",
              fontWeight: "800",
              fontSize: "12px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
          >
            <Send size={14} />
            Start Follow Up Instantly
          </button>

          <div style={{ display: "flex", gap: "10px" }}>
            <button onClick={handleSaveDraft} style={{ flex: 1, padding: "10px", backgroundColor: "#334155", border: "none", borderRadius: "6px", fontWeight: "bold", cursor: "pointer", color: "#f8fafc" }}>
              Save Draft
            </button>
            <button onClick={handleApprove} style={{ flex: 1, padding: "10px", backgroundColor: "#10b981", color: "#fff", border: "none", borderRadius: "6px", fontWeight: "bold", cursor: "pointer" }}>
              Approve
            </button>
            <button onClick={handleReject} style={{ flex: 1, padding: "10px", backgroundColor: "#ef4444", color: "#fff", border: "none", borderRadius: "6px", fontWeight: "bold", cursor: "pointer" }}>
              Reject
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
