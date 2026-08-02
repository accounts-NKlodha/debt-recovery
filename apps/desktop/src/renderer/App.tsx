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
  Cell,
} from "recharts";
import { useAppStore, ViewType, Toast } from "./store.js";
import { ErrorBoundary } from "./ErrorBoundary.js";

// --- HELPERS ---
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

  // UI state variables
  const [officeOpen, setOfficeOpen] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [shutdownProgress, setShutdownProgress] = useState<number | null>(null);
  const [shutdownStep, setShutdownStep] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [auditFilter, setAuditFilter] = useState("");

  // Forms
  const [showAddClient, setShowAddClient] = useState(false);
  const [clientForm, setClientForm] = useState({
    firmName: "",
    email: "",
    mobile: "+91",
    gstin: "",
    udyamNumber: "UDYAM-MH-",
    address: "",
    assignedManager: "",
  });

  const [showAddDebtor, setShowAddDebtor] = useState(false);
  const [debtorForm, setDebtorForm] = useState({
    clientId: "",
    name: "",
    gstin: "",
    email: "",
    mobile: "+91",
    address: "",
  });

  const [uploadInvoiceForm, setUploadInvoiceForm] = useState({
    clientId: "",
    debtorId: "",
    fileName: "",
    fileContent: "",
    fileType: "xml",
  });

  // Load All Data from Main Process
  const loadData = async () => {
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

      // Check DB health
      const health = await window.electronAPI.checkDBHealth();
      setDbConnected(health.status === "connected");
    } catch (error: any) {
      console.error("Error loading mock data from electron API:", error);
      addToast(error.message || "Failed to load data", "error");
    }
  };

  useEffect(() => {
    loadData();

    // Time ticker
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);

      // Simple office hours check
      const hours = now.getHours();
      const mins = now.getMinutes();
      const currentMinutes = hours * 60 + mins;
      const startMin = 9 * 60; // 09:00
      const endMin = 19 * 60; // 19:00

      const isWorkingDay = now.getDay() !== 0; // Mon-Sat
      setOfficeOpen(
        currentMinutes >= startMin && currentMinutes <= endMin && isWorkingDay,
      );
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // --- ACTIONS ---
  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await window.electronAPI.addClient(clientForm);
      addToast(
        "Client successfully onboarded and documents queued!",
        "success",
      );
      setShowAddClient(false);
      setClientForm({
        firmName: "",
        email: "",
        mobile: "+91",
        gstin: "",
        udyamNumber: "UDYAM-MH-",
        address: "",
        assignedManager: "",
      });
      loadData();
    } catch (error: any) {
      addToast(error.message || "Failed to add client", "error");
    }
  };

  const handleAddDebtor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await window.electronAPI.addDebtor(debtorForm);
      addToast("Debtor successfully added!", "success");
      setShowAddDebtor(false);
      setDebtorForm({
        clientId: "",
        name: "",
        gstin: "",
        email: "",
        mobile: "+91",
        address: "",
      });
      loadData();
    } catch (error: any) {
      addToast(error.message || "Failed to add debtor", "error");
    }
  };

  const handleInvoiceUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !uploadInvoiceForm.clientId ||
      !uploadInvoiceForm.debtorId ||
      !uploadInvoiceForm.fileName ||
      !uploadInvoiceForm.fileContent
    ) {
      addToast(
        "Please fill all required upload fields and input content.",
        "error",
      );
      return;
    }
    try {
      const res = await window.electronAPI.uploadInvoice({
        name: uploadInvoiceForm.fileName,
        content: uploadInvoiceForm.fileContent,
        type: uploadInvoiceForm.fileType,
        clientId: uploadInvoiceForm.clientId,
        debtorId: uploadInvoiceForm.debtorId,
      });

      addToast(
        `Invoice uploaded. Extracted Confidence: ${res.overallConfidence}%`,
        res.overallConfidence >= 95 ? "success" : "info",
      );
      setUploadInvoiceForm({
        clientId: "",
        debtorId: "",
        fileName: "",
        fileContent: "",
        fileType: "xml",
      });
      loadData();
    } catch (error: any) {
      addToast(error.message || "Failed to upload invoice", "error");
    }
  };

  const handleRunScheduler = async () => {
    try {
      addToast("Running scheduler cycle...", "info");
      const res = await window.electronAPI.runSchedulerCycle();
      addToast(
        `Scheduler completed. Processed ${res.processedCount} jobs.`,
        "success",
      );
      loadData();
    } catch (error: any) {
      addToast(error.message || "Scheduler cycle failed", "error");
    }
  };

  const handleSafeShutdown = async (emergency = false) => {
    setShutdownProgress(10);
    setShutdownStep("Stopping active queues...");
    await new Promise((r) => setTimeout(r, 400));

    setShutdownProgress(40);
    setShutdownStep("Pausing active parser tasks...");
    await new Promise((r) => setTimeout(r, 400));

    setShutdownProgress(75);
    setShutdownStep("Closing Mongoose database session...");
    await new Promise((r) => setTimeout(r, 400));

    setShutdownProgress(100);
    setShutdownStep("Finalizing application termination...");
    await new Promise((r) => setTimeout(r, 200));

    await window.electronAPI.triggerSafeShutdown(emergency);
  };

  // Seeding trigger
  const handleTriggerSeed = async () => {
    try {
      addToast("Seeding database...", "info");
      await window.electronAPI.seedDatabase();
      addToast("Database seeded with mock records successfully!", "success");
      loadData();
    } catch (error: any) {
      addToast(error.message || "Seeding failed", "error");
    }
  };

  // Mock document trigger
  const handleGenerateDocuments = async (clientId: string) => {
    try {
      await window.electronAPI.generateDocuments(clientId);
      addToast(
        "Roadmap, Engagement Letter and Checklist generated successfully!",
        "success",
      );
      loadData();
    } catch (error: any) {
      addToast(error.message || "Failed to generate documents", "error");
    }
  };

  // --- STATS / COMPUTATIONS ---
  const totalClientsCount = clients.length;
  const totalDebtorsCount = debtors.length;

  const totalOutstandingPaise = invoices
    .filter((i) => i.status !== "cancelled" && i.status !== "draft")
    .reduce((sum, inv) => sum + (inv.outstandingAmountPaise || 0), 0);

  const totalInvoicedPaise = invoices
    .filter((i) => i.status !== "cancelled" && i.status !== "draft")
    .reduce((sum, inv) => sum + (inv.totalAmountPaise || 0), 0);

  const recoveredPaise = totalInvoicedPaise - totalOutstandingPaise;
  const recoveryPercentage =
    totalInvoicedPaise > 0
      ? ((recoveredPaise / totalInvoicedPaise) * 100).toFixed(1)
      : "0.0";

  const pendingReviewCount = invoices.filter(
    (i) => i.status === "pending_review",
  ).length;

  // --- AGEING STATISTICS BUCKETS ---
  const nowTime = currentTime.getTime();
  const ageingBuckets = {
    "0-30 days": 0,
    "31-60 days": 0,
    "61-90 days": 0,
    "90+ days": 0,
  };

  invoices.forEach((inv) => {
    if (inv.status === "approved" || inv.status === "disputed") {
      const invDate = new Date(inv.invoiceDate).getTime();
      const diffDays = Math.floor((nowTime - invDate) / (1000 * 60 * 60 * 24));
      const amt = (inv.outstandingAmountPaise || 0) / 100;

      if (diffDays <= 30) ageingBuckets["0-30 days"] += amt;
      else if (diffDays <= 60) ageingBuckets["31-60 days"] += amt;
      else if (diffDays <= 90) ageingBuckets["61-90 days"] += amt;
      else ageingBuckets["90+ days"] += amt;
    }
  });

  const chartDataAgeing = Object.entries(ageingBuckets).map(
    ([bucket, amount]) => ({
      bucket,
      Amount: Math.round(amount),
    }),
  );

  const funnelData = [
    { name: "Onboarded", value: totalInvoicedPaise / 100, color: "#3498db" },
    {
      name: "Reminded / In Queue",
      value: totalOutstandingPaise / 100,
      color: "#f1c40f",
    },
    { name: "Recovered", value: recoveredPaise / 100, color: "#2ecc71" },
  ];

  return (
    <ErrorBoundary>
      <div
        style={{
          display: "flex",
          minHeight: "100vh",
          backgroundColor: "#f3f4f6",
        }}
      >
        {/* SIDEBAR NAVIGATION */}
        <div
          style={{
            width: "260px",
            backgroundColor: "#1e293b",
            color: "#f8fafc",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div style={{ padding: "20px", borderBottom: "1px solid #334155" }}>
            <h2
              style={{
                fontSize: "18px",
                fontWeight: "bold",
                margin: 0,
                color: "#38bdf8",
              }}
            >
              CA Debt Recovery
            </h2>
            <span style={{ fontSize: "11px", color: "#94a3b8" }}>
              Management Portal v1.0
            </span>
          </div>

          <nav style={{ flex: 1, padding: "10px" }}>
            {[
              { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
              { id: "clients", label: "Clients", icon: Users },
              { id: "debtors", label: "Debtors", icon: UserCheck },
              { id: "invoices", label: "Invoices", icon: FileSpreadsheet },
              { id: "cases", label: "Recovery Cases", icon: FileClock },
              {
                id: "communications",
                label: "Communications",
                icon: MessageSquare,
              },
              { id: "reports", label: "Reports", icon: BarChart3 },
              { id: "automation", label: "Automation Centre", icon: Cpu },
              { id: "audit", label: "Audit Logs", icon: History },
              { id: "settings", label: "Settings", icon: SettingsIcon },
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
                    padding: "12px 15px",
                    marginBottom: "5px",
                    borderRadius: "6px",
                    border: "none",
                    backgroundColor: isActive ? "#334155" : "transparent",
                    color: isActive ? "#38bdf8" : "#94a3b8",
                    textAlign: "left",
                    cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                >
                  <Icon size={18} style={{ marginRight: "10px" }} />
                  <span style={{ fontSize: "14px", fontWeight: "500" }}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>

          <div
            style={{
              padding: "15px",
              borderTop: "1px solid #334155",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <button
              onClick={() => handleSafeShutdown(false)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "10px",
                backgroundColor: "#e2e8f0",
                color: "#0f172a",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "13px",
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
              }}
            >
              Seed Demo Database
            </button>
          </div>
        </div>

        {/* MAIN BODY AREA */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          {/* TOP HEADER */}
          <header
            style={{
              height: "70px",
              backgroundColor: "#ffffff",
              borderBottom: "1px solid #e2e8f0",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 25px",
            }}
          >
            <div>
              <h1
                style={{
                  fontSize: "20px",
                  fontWeight: "bold",
                  color: "#1e293b",
                  margin: 0,
                }}
              >
                CA Debt Recovery Manager
              </h1>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
              <div
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <span
                  style={{
                    display: "inline-block",
                    width: "10px",
                    height: "10px",
                    borderRadius: "50%",
                    backgroundColor: officeOpen ? "#22c55e" : "#ef4444",
                  }}
                ></span>
                <span
                  style={{
                    fontSize: "13px",
                    fontWeight: "600",
                    color: "#4b5563",
                  }}
                >
                  Office Hours: {officeOpen ? "OPEN (09:00 - 19:00)" : "CLOSED"}
                </span>
              </div>

              <div
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <span
                  style={{
                    display: "inline-block",
                    width: "10px",
                    height: "10px",
                    borderRadius: "50%",
                    backgroundColor: isDbConnected ? "#22c55e" : "#ef4444",
                  }}
                ></span>
                <span
                  style={{
                    fontSize: "13px",
                    fontWeight: "600",
                    color: "#4b5563",
                  }}
                >
                  DB: {isDbConnected ? "CONNECTED" : "OFFLINE"}
                </span>
              </div>

              <div
                style={{
                  fontSize: "13px",
                  color: "#6b7280",
                  fontWeight: "500",
                }}
              >
                {currentTime.toLocaleDateString("en-IN")} |{" "}
                {currentTime.toLocaleTimeString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })}{" "}
                (IST)
              </div>
            </div>
          </header>

          {/* VIEW RENDERER SECTION */}
          <main style={{ flex: 1, padding: "25px", overflowY: "auto" }}>
            {/* 1. DASHBOARD VIEW */}
            {currentView === "dashboard" && (
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "20px",
                  }}
                >
                  <h2 style={{ fontSize: "22px", fontWeight: "700" }}>
                    Dashboard Snapshot
                  </h2>
                  <button
                    onClick={handleRunScheduler}
                    style={{
                      padding: "8px 15px",
                      backgroundColor: "#3b82f6",
                      color: "#fff",
                      border: "none",
                      borderRadius: "6px",
                      fontWeight: "600",
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    Trigger Scheduler Check
                  </button>
                </div>

                {/* Scorecards */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: "20px",
                    marginBottom: "30px",
                  }}
                >
                  {[
                    {
                      label: "Total Clients",
                      val: totalClientsCount,
                      bg: "#ffffff",
                    },
                    {
                      label: "Total Debtors Managed",
                      val: totalDebtorsCount,
                      bg: "#ffffff",
                    },
                    {
                      label: "Total Invoiced Trade Debt",
                      val: formatINR(totalInvoicedPaise),
                      bg: "#ffffff",
                    },
                    {
                      label: "Total Outstanding Amount",
                      val: formatINR(totalOutstandingPaise),
                      bg: "#ef4444",
                      text: "#fff",
                    },
                    {
                      label: "Amount Recovered",
                      val: formatINR(recoveredPaise),
                      bg: "#22c55e",
                      text: "#fff",
                    },
                    {
                      label: "Recovery Success Rate",
                      val: `${recoveryPercentage}%`,
                      bg: "#ffffff",
                    },
                    {
                      label: "Invoices Pending Review",
                      val: pendingReviewCount,
                      bg: pendingReviewCount > 0 ? "#fef3c7" : "#ffffff",
                      text: pendingReviewCount > 0 ? "#b45309" : "#1f2937",
                    },
                    {
                      label: "Communications Due Today",
                      val: jobs.filter((j) => j.status === "pending").length,
                      bg: "#ffffff",
                    },
                  ].map((card, idx) => (
                    <div
                      key={idx}
                      style={{
                        backgroundColor: card.bg,
                        color: card.text || "#1f2937",
                        padding: "20px",
                        borderRadius: "8px",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "13px",
                          fontWeight: "600",
                          opacity: 0.8,
                          textTransform: "uppercase",
                          marginBottom: "5px",
                        }}
                      >
                        {card.label}
                      </div>
                      <div style={{ fontSize: "24px", fontWeight: "bold" }}>
                        {card.val}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Charts Block */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "20px",
                  }}
                >
                  <div
                    style={{
                      backgroundColor: "#fff",
                      padding: "20px",
                      borderRadius: "8px",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                    }}
                  >
                    <h3
                      style={{
                        fontSize: "16px",
                        fontWeight: "bold",
                        marginBottom: "15px",
                      }}
                    >
                      Invoice Ageing Buckets (INR)
                    </h3>
                    <div style={{ width: "100%", height: "260px" }}>
                      <ResponsiveContainer>
                        <BarChart data={chartDataAgeing}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="bucket" />
                          <YAxis />
                          <Tooltip
                            formatter={(value) =>
                              formatINR(Number(value) * 100)
                            }
                          />
                          <Legend />
                          <Bar
                            dataKey="Amount"
                            fill="#ef4444"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: "#fff",
                      padding: "20px",
                      borderRadius: "8px",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                    }}
                  >
                    <h3
                      style={{
                        fontSize: "16px",
                        fontWeight: "bold",
                        marginBottom: "15px",
                      }}
                    >
                      Recovery Funnel Stage (INR)
                    </h3>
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
                          <Tooltip
                            formatter={(value) =>
                              formatINR(Number(value) * 100)
                            }
                          />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. CLIENTS VIEW */}
            {currentView === "clients" && (
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "20px",
                  }}
                >
                  <h2 style={{ fontSize: "22px", fontWeight: "700" }}>
                    Manage Onboarded Clients
                  </h2>
                  <button
                    onClick={() => setShowAddClient(true)}
                    style={{
                      padding: "8px 15px",
                      backgroundColor: "#22c55e",
                      color: "#fff",
                      border: "none",
                      borderRadius: "6px",
                      fontWeight: "600",
                      display: "flex",
                      alignItems: "center",
                      cursor: "pointer",
                    }}
                  >
                    <Plus size={16} style={{ marginRight: "5px" }} />
                    Onboard New Client
                  </button>
                </div>

                {showAddClient && (
                  <div
                    style={{
                      position: "fixed",
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      backgroundColor: "rgba(0,0,0,0.5)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      zIndex: 100,
                    }}
                  >
                    <form
                      onSubmit={handleAddClient}
                      style={{
                        backgroundColor: "#fff",
                        padding: "25px",
                        borderRadius: "8px",
                        width: "500px",
                        maxHeight: "90vh",
                        overflowY: "auto",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "15px",
                        }}
                      >
                        <h3
                          style={{
                            fontSize: "18px",
                            fontWeight: "bold",
                            margin: 0,
                          }}
                        >
                          Onboard New Client
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowAddClient(false)}
                          style={{
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                          }}
                        >
                          <X size={20} />
                        </button>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                          marginBottom: "20px",
                        }}
                      >
                        <div>
                          <label
                            style={{
                              fontSize: "12px",
                              fontWeight: "bold",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            Firm / Corporate Name
                          </label>
                          <input
                            type="text"
                            required
                            value={clientForm.firmName}
                            onChange={(e) =>
                              setClientForm({
                                ...clientForm,
                                firmName: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          />
                        </div>
                        <div>
                          <label
                            style={{
                              fontSize: "12px",
                              fontWeight: "bold",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            Primary Email
                          </label>
                          <input
                            type="email"
                            required
                            value={clientForm.email}
                            onChange={(e) =>
                              setClientForm({
                                ...clientForm,
                                email: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          />
                        </div>
                        <div>
                          <label
                            style={{
                              fontSize: "12px",
                              fontWeight: "bold",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            Primary Mobile Number (+91)
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="+919876543210"
                            value={clientForm.mobile}
                            onChange={(e) =>
                              setClientForm({
                                ...clientForm,
                                mobile: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          />
                        </div>
                        <div>
                          <label
                            style={{
                              fontSize: "12px",
                              fontWeight: "bold",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            GSTIN (15 characters)
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="27ABCDE1234F1Z5"
                            value={clientForm.gstin}
                            onChange={(e) =>
                              setClientForm({
                                ...clientForm,
                                gstin: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          />
                        </div>
                        <div>
                          <label
                            style={{
                              fontSize: "12px",
                              fontWeight: "bold",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            Udyam (MSME) Registration No
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="UDYAM-MH-12-0012345"
                            value={clientForm.udyamNumber}
                            onChange={(e) =>
                              setClientForm({
                                ...clientForm,
                                udyamNumber: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          />
                        </div>
                        <div>
                          <label
                            style={{
                              fontSize: "12px",
                              fontWeight: "bold",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            Physical Business Address
                          </label>
                          <textarea
                            required
                            value={clientForm.address}
                            onChange={(e) =>
                              setClientForm({
                                ...clientForm,
                                address: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                              height: "60px",
                            }}
                          />
                        </div>
                        <div>
                          <label
                            style={{
                              fontSize: "12px",
                              fontWeight: "bold",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            Assigned Case Executive Manager
                          </label>
                          <input
                            type="text"
                            required
                            value={clientForm.assignedManager}
                            onChange={(e) =>
                              setClientForm({
                                ...clientForm,
                                assignedManager: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        style={{
                          width: "100%",
                          padding: "10px",
                          backgroundColor: "#22c55e",
                          color: "#fff",
                          border: "none",
                          borderRadius: "6px",
                          fontWeight: "600",
                          cursor: "pointer",
                        }}
                      >
                        Save Client Profile
                      </button>
                    </form>
                  </div>
                )}

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "20px",
                  }}
                >
                  {clients.map((c) => (
                    <div
                      key={c._id}
                      style={{
                        backgroundColor: "#fff",
                        padding: "20px",
                        borderRadius: "8px",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                        borderLeft: "4px solid #3b82f6",
                      }}
                    >
                      <h3
                        style={{
                          fontSize: "18px",
                          fontWeight: "700",
                          margin: "0 0 10px 0",
                          color: "#1e293b",
                        }}
                      >
                        {c.firmName}
                      </h3>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "10px",
                          fontSize: "13px",
                          color: "#4b5563",
                        }}
                      >
                        <div>
                          <strong>GSTIN:</strong> {c.gstin}
                        </div>
                        <div>
                          <strong>Udyam:</strong> {c.udyamNumber}
                        </div>
                        <div>
                          <strong>Mobile:</strong> {c.mobile}
                        </div>
                        <div>
                          <strong>Email:</strong> {c.email}
                        </div>
                        <div>
                          <strong>Manager:</strong> {c.assignedManager}
                        </div>
                        <div>
                          <strong>Status:</strong>{" "}
                          <span
                            style={{
                              textTransform: "uppercase",
                              color: "#2563eb",
                              fontWeight: "600",
                            }}
                          >
                            {c.status}
                          </span>
                        </div>
                      </div>

                      <div
                        style={{
                          marginTop: "15px",
                          display: "flex",
                          gap: "10px",
                        }}
                      >
                        <button
                          onClick={() => handleGenerateDocuments(c._id)}
                          style={{
                            padding: "6px 12px",
                            fontSize: "11px",
                            backgroundColor: "#3b82f6",
                            color: "#fff",
                            border: "none",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontWeight: "bold",
                          }}
                        >
                          Generate Onboarding PDFs
                        </button>
                        <span
                          style={{
                            fontSize: "11px",
                            color: "#6b7280",
                            alignSelf: "center",
                          }}
                        >
                          (Roadmap, Letter, Checklist template created)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. DEBTORS VIEW */}
            {currentView === "debtors" && (
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "20px",
                  }}
                >
                  <h2 style={{ fontSize: "22px", fontWeight: "700" }}>
                    Manage Debtors
                  </h2>
                  <button
                    onClick={() => setShowAddDebtor(true)}
                    style={{
                      padding: "8px 15px",
                      backgroundColor: "#22c55e",
                      color: "#fff",
                      border: "none",
                      borderRadius: "6px",
                      fontWeight: "600",
                      display: "flex",
                      alignItems: "center",
                      cursor: "pointer",
                    }}
                  >
                    <Plus size={16} style={{ marginRight: "5px" }} />
                    Add Corporate Debtor
                  </button>
                </div>

                {showAddDebtor && (
                  <div
                    style={{
                      position: "fixed",
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      backgroundColor: "rgba(0,0,0,0.5)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      zIndex: 100,
                    }}
                  >
                    <form
                      onSubmit={handleAddDebtor}
                      style={{
                        backgroundColor: "#fff",
                        padding: "25px",
                        borderRadius: "8px",
                        width: "500px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "15px",
                        }}
                      >
                        <h3
                          style={{
                            fontSize: "18px",
                            fontWeight: "bold",
                            margin: 0,
                          }}
                        >
                          Add Corporate Debtor
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowAddDebtor(false)}
                          style={{
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                          }}
                        >
                          <X size={20} />
                        </button>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                          marginBottom: "20px",
                        }}
                      >
                        <div>
                          <label
                            style={{
                              fontSize: "12px",
                              fontWeight: "bold",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            Select Onboarded Client (Tenant)
                          </label>
                          <select
                            required
                            value={debtorForm.clientId}
                            onChange={(e) =>
                              setDebtorForm({
                                ...debtorForm,
                                clientId: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          >
                            <option value="">-- Choose Client --</option>
                            {clients.map((c) => (
                              <option key={c._id} value={c._id}>
                                {c.firmName}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label
                            style={{
                              fontSize: "12px",
                              fontWeight: "bold",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            Debtor Corporate Name
                          </label>
                          <input
                            type="text"
                            required
                            value={debtorForm.name}
                            onChange={(e) =>
                              setDebtorForm({
                                ...debtorForm,
                                name: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          />
                        </div>
                        <div>
                          <label
                            style={{
                              fontSize: "12px",
                              fontWeight: "bold",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            GSTIN (15 characters)
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="27PQRST5678Q1Z4"
                            value={debtorForm.gstin}
                            onChange={(e) =>
                              setDebtorForm({
                                ...debtorForm,
                                gstin: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          />
                        </div>
                        <div>
                          <label
                            style={{
                              fontSize: "12px",
                              fontWeight: "bold",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            Finance Team Email
                          </label>
                          <input
                            type="email"
                            required
                            value={debtorForm.email}
                            onChange={(e) =>
                              setDebtorForm({
                                ...debtorForm,
                                email: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          />
                        </div>
                        <div>
                          <label
                            style={{
                              fontSize: "12px",
                              fontWeight: "bold",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            Primary Mobile Number (+91)
                          </label>
                          <input
                            type="text"
                            required
                            value={debtorForm.mobile}
                            onChange={(e) =>
                              setDebtorForm({
                                ...debtorForm,
                                mobile: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          />
                        </div>
                        <div>
                          <label
                            style={{
                              fontSize: "12px",
                              fontWeight: "bold",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            Registered Address
                          </label>
                          <input
                            type="text"
                            required
                            value={debtorForm.address}
                            onChange={(e) =>
                              setDebtorForm({
                                ...debtorForm,
                                address: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "8px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        style={{
                          width: "100%",
                          padding: "10px",
                          backgroundColor: "#22c55e",
                          color: "#fff",
                          border: "none",
                          borderRadius: "6px",
                          fontWeight: "600",
                          cursor: "pointer",
                        }}
                      >
                        Save Debtor Profile
                      </button>
                    </form>
                  </div>
                )}

                <div
                  style={{
                    backgroundColor: "#fff",
                    borderRadius: "8px",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                    padding: "20px",
                  }}
                >
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "14px",
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          borderBottom: "2px solid #e2e8f0",
                          textAlign: "left",
                          color: "#4b5563",
                        }}
                      >
                        <th style={{ padding: "10px" }}>Debtor Name</th>
                        <th style={{ padding: "10px" }}>GSTIN</th>
                        <th style={{ padding: "10px" }}>Email</th>
                        <th style={{ padding: "10px" }}>Mobile</th>
                        <th style={{ padding: "10px" }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {debtors.map((d) => (
                        <tr
                          key={d._id}
                          style={{
                            borderBottom: "1px solid #f1f5f9",
                            height: "45px",
                          }}
                        >
                          <td style={{ padding: "10px", fontWeight: "600" }}>
                            {d.name}
                          </td>
                          <td style={{ padding: "10px" }}>{d.gstin}</td>
                          <td style={{ padding: "10px" }}>{d.email}</td>
                          <td style={{ padding: "10px" }}>{d.mobile}</td>
                          <td style={{ padding: "10px" }}>
                            <span
                              style={{
                                padding: "4px 8px",
                                borderRadius: "12px",
                                fontSize: "11px",
                                fontWeight: "bold",
                                textTransform: "uppercase",
                                backgroundColor:
                                  d.status === "active" ? "#dcfce7" : "#fee2e2",
                                color:
                                  d.status === "active" ? "#166534" : "#991b1b",
                              }}
                            >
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

            {/* 4. INVOICES VIEW */}
            {currentView === "invoices" && (
              <div>
                <h2
                  style={{
                    fontSize: "22px",
                    fontWeight: "700",
                    marginBottom: "20px",
                  }}
                >
                  Trade Invoices & Ledgers
                </h2>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "20px",
                    marginBottom: "30px",
                  }}
                >
                  <div
                    style={{
                      backgroundColor: "#fff",
                      padding: "20px",
                      borderRadius: "8px",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                    }}
                  >
                    <h3
                      style={{
                        fontSize: "16px",
                        fontWeight: "bold",
                        marginBottom: "15px",
                        display: "flex",
                        alignItems: "center",
                      }}
                    >
                      <Upload
                        size={18}
                        style={{ marginRight: "8px", color: "#3b82f6" }}
                      />
                      Import Tally Prime / Invoice Document
                    </h3>

                    <form
                      onSubmit={handleInvoiceUpload}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                      }}
                    >
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "10px",
                        }}
                      >
                        <div>
                          <label
                            style={{
                              fontSize: "11px",
                              fontWeight: "bold",
                              display: "block",
                            }}
                          >
                            Select Client
                          </label>
                          <select
                            required
                            value={uploadInvoiceForm.clientId}
                            onChange={(e) =>
                              setUploadInvoiceForm({
                                ...uploadInvoiceForm,
                                clientId: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "6px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          >
                            <option value="">-- Client --</option>
                            {clients.map((c) => (
                              <option key={c._id} value={c._id}>
                                {c.firmName}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label
                            style={{
                              fontSize: "11px",
                              fontWeight: "bold",
                              display: "block",
                            }}
                          >
                            Select Debtor
                          </label>
                          <select
                            required
                            value={uploadInvoiceForm.debtorId}
                            onChange={(e) =>
                              setUploadInvoiceForm({
                                ...uploadInvoiceForm,
                                debtorId: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "6px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          >
                            <option value="">-- Debtor --</option>
                            {debtors.map((d) => (
                              <option key={d._id} value={d._id}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "10px",
                        }}
                      >
                        <div>
                          <label
                            style={{
                              fontSize: "11px",
                              fontWeight: "bold",
                              display: "block",
                            }}
                          >
                            Mock Filename
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="invoice.xml"
                            value={uploadInvoiceForm.fileName}
                            onChange={(e) =>
                              setUploadInvoiceForm({
                                ...uploadInvoiceForm,
                                fileName: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "6px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          />
                        </div>
                        <div>
                          <label
                            style={{
                              fontSize: "11px",
                              fontWeight: "bold",
                              display: "block",
                            }}
                          >
                            Parser Engine
                          </label>
                          <select
                            value={uploadInvoiceForm.fileType}
                            onChange={(e) =>
                              setUploadInvoiceForm({
                                ...uploadInvoiceForm,
                                fileType: e.target.value,
                              })
                            }
                            style={{
                              width: "100%",
                              padding: "6px",
                              border: "1px solid #ccc",
                              borderRadius: "4px",
                            }}
                          >
                            <option value="xml">Tally XML parser</option>
                            <option value="csv">Tally CSV parser</option>
                            <option value="json">Structured JSON parser</option>
                            <option value="pdf">PDF Text parser</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label
                          style={{
                            fontSize: "11px",
                            fontWeight: "bold",
                            display: "block",
                          }}
                        >
                          Mock Raw File Content (XML/CSV/JSON/PDF text)
                        </label>
                        <textarea
                          required
                          placeholder="Paste mock invoice file text content here..."
                          value={uploadInvoiceForm.fileContent}
                          onChange={(e) =>
                            setUploadInvoiceForm({
                              ...uploadInvoiceForm,
                              fileContent: e.target.value,
                            })
                          }
                          style={{
                            width: "100%",
                            padding: "6px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                            height: "80px",
                            fontFamily: "monospace",
                            fontSize: "11px",
                          }}
                        />
                      </div>

                      <button
                        type="submit"
                        style={{
                          padding: "8px",
                          backgroundColor: "#3b82f6",
                          color: "#fff",
                          border: "none",
                          borderRadius: "4px",
                          cursor: "pointer",
                          fontWeight: "bold",
                        }}
                      >
                        Parse & Save Invoice
                      </button>
                    </form>
                  </div>

                  <div
                    style={{
                      backgroundColor: "#fef3c7",
                      padding: "20px",
                      borderRadius: "8px",
                      borderLeft: "4px solid #f59e0b",
                      fontSize: "13px",
                    }}
                  >
                    <h4
                      style={{
                        margin: "0 0 10px 0",
                        color: "#b45309",
                        fontWeight: "bold",
                      }}
                    >
                      Integration Parser Guide
                    </h4>
                    <p style={{ margin: "0 0 8px 0" }}>
                      To simulate actual files, paste mock formats like:
                    </p>
                    <pre
                      style={{
                        margin: 0,
                        padding: "8px",
                        backgroundColor: "#fff",
                        borderRadius: "4px",
                        overflowX: "auto",
                        fontSize: "11px",
                      }}
                    >
                      {`CSV:
invoiceNumber,invoiceDate,totalAmountPaise
INV-MOCK-99,2023-11-25,500000`}
                    </pre>
                    <p style={{ margin: "8px 0 0 0" }}>
                      The parser automatically extracts fields, calculates
                      SHA-256 hashes, and grades confidence level.
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: "#fff",
                    borderRadius: "8px",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                    padding: "20px",
                  }}
                >
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "14px",
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          borderBottom: "2px solid #e2e8f0",
                          textAlign: "left",
                          color: "#4b5563",
                        }}
                      >
                        <th style={{ padding: "10px" }}>Invoice Number</th>
                        <th style={{ padding: "10px" }}>Invoice Date</th>
                        <th style={{ padding: "10px" }}>Total Amount</th>
                        <th style={{ padding: "10px" }}>Outstanding</th>
                        <th style={{ padding: "10px" }}>Status</th>
                        <th style={{ padding: "10px" }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.map((inv) => (
                        <tr
                          key={inv._id}
                          style={{
                            borderBottom: "1px solid #f1f5f9",
                            height: "45px",
                          }}
                        >
                          <td style={{ padding: "10px", fontWeight: "600" }}>
                            {inv.invoiceNumber}
                          </td>
                          <td style={{ padding: "10px" }}>
                            {new Date(inv.invoiceDate).toLocaleDateString()}
                          </td>
                          <td style={{ padding: "10px" }}>
                            {formatINR(inv.totalAmountPaise)}
                          </td>
                          <td style={{ padding: "10px" }}>
                            {formatINR(inv.outstandingAmountPaise)}
                          </td>
                          <td style={{ padding: "10px" }}>
                            <span
                              style={{
                                padding: "4px 8px",
                                borderRadius: "12px",
                                fontSize: "11px",
                                fontWeight: "bold",
                                textTransform: "uppercase",
                                backgroundColor:
                                  inv.status === "approved"
                                    ? "#dcfce7"
                                    : inv.status === "pending_review"
                                      ? "#fee2e2"
                                      : "#e2e8f0",
                                color:
                                  inv.status === "approved"
                                    ? "#166534"
                                    : inv.status === "pending_review"
                                      ? "#991b1b"
                                      : "#4b5563",
                              }}
                            >
                              {inv.status}
                            </span>
                          </td>
                          <td style={{ padding: "10px" }}>
                            <button
                              onClick={() => startRectification(inv._id)}
                              style={{
                                padding: "4px 8px",
                                backgroundColor: "#3b82f6",
                                color: "#fff",
                                border: "none",
                                borderRadius: "4px",
                                cursor: "pointer",
                                fontSize: "12px",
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

            {/* 5. SPLIT-SCREEN MANUAL INVOICE RECTIFICATION */}
            {currentView === "rectification" && (
              <div>
                <h2
                  style={{
                    fontSize: "22px",
                    fontWeight: "700",
                    marginBottom: "20px",
                  }}
                >
                  Manual Rectification Screen
                </h2>
                {(() => {
                  const inv = invoices.find(
                    (i) => i._id === rectifyingInvoiceId,
                  );
                  if (!inv)
                    return (
                      <div style={{ color: "#6b7280" }}>
                        No invoice selected. Select one from the Invoice list to
                        rectify.
                      </div>
                    );

                  return (
                    <RectificationForm
                      invoice={inv}
                      loadData={loadData}
                      setView={setView}
                      addToast={addToast}
                    />
                  );
                })()}
              </div>
            )}

            {/* 6. RECOVERY CASES VIEW */}
            {currentView === "cases" && (
              <div>
                <h2
                  style={{
                    fontSize: "22px",
                    fontWeight: "700",
                    marginBottom: "20px",
                  }}
                >
                  Active Recovery Cases
                </h2>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    gap: "20px",
                  }}
                >
                  {cases.map((c) => (
                    <div
                      key={c._id}
                      style={{
                        backgroundColor: "#fff",
                        padding: "20px",
                        borderRadius: "8px",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                      }}
                    >
                      <h3
                        style={{
                          fontSize: "16px",
                          fontWeight: "bold",
                          margin: "0 0 10px 0",
                        }}
                      >
                        Case ID: {c._id.substring(12)}
                      </h3>

                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "5px",
                          fontSize: "13px",
                          color: "#4b5563",
                          marginBottom: "15px",
                        }}
                      >
                        <div>
                          <strong>Executive:</strong> {c.assignedExecutive}
                        </div>
                        <div>
                          <strong>Next Action:</strong>{" "}
                          {c.nextActionDate
                            ? new Date(c.nextActionDate).toLocaleDateString()
                            : "None"}
                        </div>
                        <div>
                          <strong>Current Status:</strong>{" "}
                          <span
                            style={{ fontWeight: "bold", color: "#3b82f6" }}
                          >
                            {c.status.toUpperCase()}
                          </span>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "5px",
                        }}
                      >
                        {c.status === "communication_scheduled" && (
                          <button
                            onClick={async () => {
                              await window.electronAPI.transitionCaseStatus(
                                c._id,
                                "reminder_sent",
                                "Triggered standard followup 1 reminder",
                              );
                              addToast(
                                "Case status updated successfully!",
                                "success",
                              );
                              loadData();
                            }}
                            style={{
                              padding: "4px 8px",
                              fontSize: "11px",
                              backgroundColor: "#3b82f6",
                              color: "#fff",
                              border: "none",
                              borderRadius: "4px",
                              cursor: "pointer",
                            }}
                          >
                            Mark Reminder Sent
                          </button>
                        )}
                        {c.status === "reminder_sent" && (
                          <button
                            onClick={async () => {
                              await window.electronAPI.transitionCaseStatus(
                                c._id,
                                "gst_preparation",
                                "Ready for GST submission preparation",
                              );
                              addToast(
                                "Case status updated successfully!",
                                "success",
                              );
                              loadData();
                            }}
                            style={{
                              padding: "4px 8px",
                              fontSize: "11px",
                              backgroundColor: "#3b82f6",
                              color: "#fff",
                              border: "none",
                              borderRadius: "4px",
                              cursor: "pointer",
                            }}
                          >
                            Prepare GST Data
                          </button>
                        )}
                        <button
                          onClick={async () => {
                            const note = prompt(
                              "Enter transition details / remarks:",
                            );
                            if (note === null) return;
                            try {
                              const promptStatus = prompt(
                                "Enter exact new status (e.g. draft, disputed, msme_review):",
                              );
                              if (!promptStatus) return;
                              await window.electronAPI.transitionCaseStatus(
                                c._id,
                                promptStatus,
                                note,
                              );
                              addToast(
                                "Case status updated successfully!",
                                "success",
                              );
                              loadData();
                            } catch (e: any) {
                              addToast(e.message, "error");
                            }
                          }}
                          style={{
                            padding: "4px 8px",
                            fontSize: "11px",
                            backgroundColor: "#e2e8f0",
                            border: "none",
                            borderRadius: "4px",
                            cursor: "pointer",
                          }}
                        >
                          Change Status (Manual Override)
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7. COMMUNICATIONS VIEW */}
            {currentView === "communications" && (
              <div>
                <h2
                  style={{
                    fontSize: "22px",
                    fontWeight: "700",
                    marginBottom: "20px",
                  }}
                >
                  Communications & Reminders Log
                </h2>
                <div
                  style={{
                    backgroundColor: "#fff",
                    padding: "20px",
                    borderRadius: "8px",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                  }}
                >
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "14px",
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          borderBottom: "2px solid #e2e8f0",
                          textAlign: "left",
                          color: "#4b5563",
                        }}
                      >
                        <th style={{ padding: "10px" }}>Channel</th>
                        <th style={{ padding: "10px" }}>Recipient</th>
                        <th style={{ padding: "10px" }}>Template Name</th>
                        <th style={{ padding: "10px" }}>Status</th>
                        <th style={{ padding: "10px" }}>Timestamp</th>
                        <th style={{ padding: "10px" }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {communications.map((c) => (
                        <tr
                          key={c._id}
                          style={{
                            borderBottom: "1px solid #f1f5f9",
                            height: "45px",
                          }}
                        >
                          <td
                            style={{
                              padding: "10px",
                              fontWeight: "600",
                              textTransform: "uppercase",
                            }}
                          >
                            {c.type}
                          </td>
                          <td style={{ padding: "10px" }}>{c.recipient}</td>
                          <td style={{ padding: "10px" }}>{c.templateName}</td>
                          <td style={{ padding: "10px" }}>
                            <span
                              style={{
                                padding: "4px 8px",
                                borderRadius: "12px",
                                fontSize: "11px",
                                fontWeight: "bold",
                                textTransform: "uppercase",
                                backgroundColor:
                                  c.status === "sent" ||
                                  c.status === "delivered"
                                    ? "#dcfce7"
                                    : "#fee2e2",
                                color:
                                  c.status === "sent" ||
                                  c.status === "delivered"
                                    ? "#166534"
                                    : "#991b1b",
                              }}
                            >
                              {c.status}
                            </span>
                            {c.errorMessage && (
                              <div
                                style={{ fontSize: "10px", color: "#ef4444" }}
                              >
                                {c.errorMessage}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: "10px" }}>
                            {c.sentAt
                              ? new Date(c.sentAt).toLocaleString()
                              : "Pending Queue"}
                          </td>
                          <td style={{ padding: "10px" }}>
                            <button
                              onClick={async () => {
                                if (
                                  confirm(
                                    "Are you sure you want to resend this reminder?",
                                  )
                                ) {
                                  await window.electronAPI.resendCommunication(
                                    c._id,
                                  );
                                  addToast(
                                    "Resend communication queued!",
                                    "success",
                                  );
                                  loadData();
                                }
                              }}
                              style={{
                                padding: "4px 8px",
                                backgroundColor: "#3b82f6",
                                color: "#fff",
                                border: "none",
                                borderRadius: "4px",
                                cursor: "pointer",
                                fontSize: "12px",
                              }}
                            >
                              Resend
                            </button>
                          </td>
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
                <h2
                  style={{
                    fontSize: "22px",
                    fontWeight: "700",
                    marginBottom: "20px",
                  }}
                >
                  Client Status Reports Preview
                </h2>

                <div
                  style={{
                    backgroundColor: "#fff",
                    padding: "30px",
                    borderRadius: "8px",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div
                    style={{
                      borderBottom: "2px solid #1e293b",
                      paddingBottom: "15px",
                      marginBottom: "20px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <h3
                        style={{
                          fontSize: "20px",
                          fontWeight: "bold",
                          margin: 0,
                        }}
                      >
                        CLIENT STATUS REPORT PREVIEW
                      </h3>
                      <span style={{ fontSize: "12px", color: "#6b7280" }}>
                        Generated: {new Date().toLocaleDateString()} | 30-Day
                        Period
                      </span>
                    </div>
                    <span
                      style={{
                        padding: "5px 10px",
                        backgroundColor: "#fef3c7",
                        color: "#d97706",
                        fontSize: "11px",
                        fontWeight: "bold",
                        borderRadius: "4px",
                      }}
                    >
                      MOCK EXPORT ONLY
                    </span>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "20px",
                      marginBottom: "30px",
                      fontSize: "13px",
                    }}
                  >
                    <div>
                      <strong>Opening Outstanding Amount:</strong>{" "}
                      {formatINR(totalOutstandingPaise + 10000000)}
                      <br />
                      <strong>New Onboarded Invoices:</strong>{" "}
                      {formatINR(totalInvoicedPaise)}
                      <br />
                      <strong>Payments Received:</strong>{" "}
                      {formatINR(recoveredPaise)}
                    </div>
                    <div>
                      <strong>Net Closing Outstanding Balance:</strong>{" "}
                      {formatINR(totalOutstandingPaise)}
                      <br />
                      <strong>Scheduled Communications Queue:</strong> Active
                      <br />
                      <strong>MSME ODR Filing Readiness:</strong> Active Reviews
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      addToast(
                        "Report PDF compiled and saved locally!",
                        "success",
                      )
                    }
                    style={{
                      padding: "8px 15px",
                      backgroundColor: "#1e293b",
                      color: "#fff",
                      border: "none",
                      borderRadius: "6px",
                      fontWeight: "bold",
                      cursor: "pointer",
                    }}
                  >
                    Download Compiled Report (.pdf)
                  </button>
                </div>
              </div>
            )}

            {/* 9. AUTOMATION CENTRE VIEW */}
            {currentView === "automation" && (
              <div>
                <h2
                  style={{
                    fontSize: "22px",
                    fontWeight: "700",
                    marginBottom: "20px",
                  }}
                >
                  Automation Centre
                </h2>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "20px",
                    marginBottom: "30px",
                  }}
                >
                  <div
                    style={{
                      backgroundColor: "#f8fafc",
                      border: "1px dashed #cbd5e1",
                      padding: "20px",
                      borderRadius: "8px",
                    }}
                  >
                    <h3
                      style={{
                        fontSize: "16px",
                        fontWeight: "bold",
                        margin: "0 0 10px 0",
                      }}
                    >
                      GST Portal Automation Engine
                    </h3>
                    <p style={{ fontSize: "13px", color: "#475569" }}>
                      Status:{" "}
                      <span style={{ color: "#d97706", fontWeight: "bold" }}>
                        AWAITING CONNECTOR
                      </span>
                    </p>
                    <p style={{ fontSize: "12px", color: "#64748b" }}>
                      Required for automated GSTR-1 matching & ledger
                      validation. Playwright adapter integration is configured
                      for future execution.
                    </p>
                    <div
                      style={{
                        display: "flex",
                        gap: "10px",
                        marginTop: "15px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "11px",
                          backgroundColor: "#e2e8f0",
                          padding: "4px 8px",
                          borderRadius: "4px",
                          color: "#475569",
                        }}
                      >
                        CAPTCHA Input Pending
                      </span>
                      <span
                        style={{
                          fontSize: "11px",
                          backgroundColor: "#e2e8f0",
                          padding: "4px 8px",
                          borderRadius: "4px",
                          color: "#475569",
                        }}
                      >
                        OTP Required Placeholder
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: "#f8fafc",
                      border: "1px dashed #cbd5e1",
                      padding: "20px",
                      borderRadius: "8px",
                    }}
                  >
                    <h3
                      style={{
                        fontSize: "16px",
                        fontWeight: "bold",
                        margin: "0 0 10px 0",
                      }}
                    >
                      MSME ODR Samadhaan filing module
                    </h3>
                    <p style={{ fontSize: "13px", color: "#475569" }}>
                      Status:{" "}
                      <span style={{ color: "#d97706", fontWeight: "bold" }}>
                        AWAITING ELIGIBILITY CHECK
                      </span>
                    </p>
                    <p style={{ fontSize: "12px", color: "#64748b" }}>
                      Legal MSME dispute review and browser pre-fill module.
                      Manual takeover flow enabled on workstation startup.
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: "#fff",
                    padding: "20px",
                    borderRadius: "8px",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                  }}
                >
                  <h3
                    style={{
                      fontSize: "16px",
                      fontWeight: "bold",
                      marginBottom: "15px",
                    }}
                  >
                    Persistent Job Queue
                  </h3>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "14px",
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          borderBottom: "2px solid #e2e8f0",
                          textAlign: "left",
                          color: "#4b5563",
                        }}
                      >
                        <th style={{ padding: "10px" }}>Job ID</th>
                        <th style={{ padding: "10px" }}>Job Type</th>
                        <th style={{ padding: "10px" }}>Scheduled Time</th>
                        <th style={{ padding: "10px" }}>Status</th>
                        <th style={{ padding: "10px" }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {jobs.map((j) => (
                        <tr
                          key={j._id}
                          style={{
                            borderBottom: "1px solid #f1f5f9",
                            height: "45px",
                          }}
                        >
                          <td style={{ padding: "10px" }}>
                            {j._id.substring(12)}
                          </td>
                          <td style={{ padding: "10px", fontWeight: "600" }}>
                            {j.jobType}
                          </td>
                          <td style={{ padding: "10px" }}>
                            {new Date(j.scheduledFor).toLocaleString()}
                          </td>
                          <td style={{ padding: "10px" }}>
                            <span
                              style={{
                                padding: "4px 8px",
                                borderRadius: "12px",
                                fontSize: "11px",
                                fontWeight: "bold",
                                textTransform: "uppercase",
                                backgroundColor:
                                  j.status === "pending"
                                    ? "#fef3c7"
                                    : j.status === "completed"
                                      ? "#dcfce7"
                                      : "#fee2e2",
                                color:
                                  j.status === "pending"
                                    ? "#b45309"
                                    : j.status === "completed"
                                      ? "#166534"
                                      : "#991b1b",
                              }}
                            >
                              {j.status}
                            </span>
                          </td>
                          <td style={{ padding: "10px" }}>
                            {j.status === "failed" && (
                              <button
                                onClick={async () => {
                                  await window.electronAPI.retryJob(j._id);
                                  addToast(
                                    "Job retry triggered successfully!",
                                    "success",
                                  );
                                  loadData();
                                }}
                                style={{
                                  padding: "4px 8px",
                                  backgroundColor: "#22c55e",
                                  color: "#fff",
                                  border: "none",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  fontSize: "12px",
                                }}
                              >
                                Retry
                              </button>
                            )}
                            <button
                              onClick={async () => {
                                await window.electronAPI.cancelJob(j._id);
                                addToast("Job removed from queue.", "info");
                                loadData();
                              }}
                              style={{
                                padding: "4px 8px",
                                backgroundColor: "#ef4444",
                                color: "#fff",
                                border: "none",
                                borderRadius: "4px",
                                cursor: "pointer",
                                fontSize: "12px",
                                marginLeft: "5px",
                              }}
                            >
                              Cancel
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 10. AUDIT LOGS VIEW */}
            {currentView === "audit" && (
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "20px",
                  }}
                >
                  <h2 style={{ fontSize: "22px", fontWeight: "700" }}>
                    Immutable System Audit Trail
                  </h2>
                  <select
                    value={auditFilter}
                    onChange={(e) => setAuditFilter(e.target.value)}
                    style={{
                      padding: "8px",
                      border: "1px solid #ccc",
                      borderRadius: "6px",
                    }}
                  >
                    <option value="">All Operations</option>
                    <option value="client_creation">Client Onboardings</option>
                    <option value="invoice_uploaded">Invoice Uploads</option>
                    <option value="invoice_manual_correction">
                      Manual Rectifications
                    </option>
                    <option value="shutdown">Safe Shutdowns</option>
                  </select>
                </div>

                <div
                  style={{
                    backgroundColor: "#fff",
                    padding: "20px",
                    borderRadius: "8px",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                  }}
                >
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "14px",
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          borderBottom: "2px solid #e2e8f0",
                          textAlign: "left",
                          color: "#4b5563",
                        }}
                      >
                        <th style={{ padding: "10px" }}>Timestamp</th>
                        <th style={{ padding: "10px" }}>Operator</th>
                        <th style={{ padding: "10px" }}>Action Event</th>
                        <th style={{ padding: "10px" }}>Operational Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs
                        .filter(
                          (log) => !auditFilter || log.action === auditFilter,
                        )
                        .map((log) => (
                          <tr
                            key={log._id}
                            style={{
                              borderBottom: "1px solid #f1f5f9",
                              height: "45px",
                            }}
                          >
                            <td style={{ padding: "10px" }}>
                              {new Date(log.timestamp).toLocaleString()}
                            </td>
                            <td style={{ padding: "10px", fontWeight: "600" }}>
                              {log.user}
                            </td>
                            <td
                              style={{
                                padding: "10px",
                                textTransform: "uppercase",
                              }}
                            >
                              {log.action}
                            </td>
                            <td
                              style={{
                                padding: "10px",
                                fontFamily: "monospace",
                                fontSize: "12px",
                              }}
                            >
                              {JSON.stringify(log.details)}
                            </td>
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
                <h2
                  style={{
                    fontSize: "22px",
                    fontWeight: "700",
                    marginBottom: "20px",
                  }}
                >
                  System Configurations
                </h2>

                <div
                  style={{
                    backgroundColor: "#fff",
                    padding: "25px",
                    borderRadius: "8px",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "20px",
                  }}
                >
                  <div>
                    <h3
                      style={{
                        fontSize: "16px",
                        fontWeight: "bold",
                        margin: "0 0 15px 0",
                      }}
                    >
                      Office Hours Configuration
                    </h3>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr 1fr",
                        gap: "15px",
                      }}
                    >
                      <div>
                        <label
                          style={{
                            fontSize: "12px",
                            fontWeight: "bold",
                            display: "block",
                          }}
                        >
                          Start Time
                        </label>
                        <input
                          type="text"
                          value={settings.startTime}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              startTime: e.target.value,
                            })
                          }
                          style={{
                            width: "100%",
                            padding: "8px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                          }}
                        />
                      </div>
                      <div>
                        <label
                          style={{
                            fontSize: "12px",
                            fontWeight: "bold",
                            display: "block",
                          }}
                        >
                          End Time
                        </label>
                        <input
                          type="text"
                          value={settings.endTime}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              endTime: e.target.value,
                            })
                          }
                          style={{
                            width: "100%",
                            padding: "8px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                          }}
                        />
                      </div>
                      <div>
                        <label
                          style={{
                            fontSize: "12px",
                            fontWeight: "bold",
                            display: "block",
                          }}
                        >
                          Portal Cut-Off Time
                        </label>
                        <input
                          type="text"
                          value={settings.portalCutoffTime}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              portalCutoffTime: e.target.value,
                            })
                          }
                          style={{
                            width: "100%",
                            padding: "8px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3
                      style={{
                        fontSize: "16px",
                        fontWeight: "bold",
                        margin: "0 0 10px 0",
                      }}
                    >
                      Environment & Mock Integrations
                    </h3>
                    <p style={{ fontSize: "13px", color: "#4b5563" }}>
                      <strong>Application Zone:</strong> Asia/Kolkata (IST)
                    </p>
                    <p style={{ fontSize: "13px", color: "#4b5563" }}>
                      <strong>Mock WhatsApp Active:</strong>{" "}
                      MockWhatsAppProvider (No actual network connections
                      initiated)
                    </p>
                    <p style={{ fontSize: "13px", color: "#4b5563" }}>
                      <strong>Mock Email Active:</strong> MockEmailProvider
                    </p>
                  </div>

                  <button
                    onClick={async () => {
                      await window.electronAPI.saveSettings(settings);
                      addToast(
                        "Application settings successfully updated!",
                        "success",
                      );
                    }}
                    style={{
                      padding: "10px 20px",
                      backgroundColor: "#3b82f6",
                      color: "#fff",
                      border: "none",
                      borderRadius: "6px",
                      fontWeight: "bold",
                      alignSelf: "flex-start",
                      cursor: "pointer",
                    }}
                  >
                    Save Configuration
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>

        {/* Global Toast notifications */}
        <div
          style={{
            position: "fixed",
            bottom: "20px",
            right: "20px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            zIndex: 200,
          }}
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              style={{
                padding: "12px 20px",
                borderRadius: "6px",
                color: "#fff",
                fontSize: "14px",
                fontWeight: "600",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                boxShadow: "0 3px 6px rgba(0,0,0,0.15)",
                backgroundColor:
                  t.type === "success"
                    ? "#22c55e"
                    : t.type === "error"
                      ? "#ef4444"
                      : "#3b82f6",
              }}
            >
              <span>{t.message}</span>
              <button
                onClick={() => removeToast(t.id)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#fff",
                  cursor: "pointer",
                  marginLeft: "15px",
                }}
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>

        {/* SAFE SHUTDOWN MODAL PROGRESS BAR */}
        {shutdownProgress !== null && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(15, 23, 42, 0.95)",
              color: "#fff",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
            }}
          >
            <h2 style={{ marginBottom: "10px", fontSize: "24px" }}>
              Executing Safe Shutdown Sequence
            </h2>
            <p
              style={{
                color: "#94a3b8",
                fontSize: "14px",
                marginBottom: "30px",
              }}
            >
              {shutdownStep}
            </p>

            <div
              style={{
                width: "400px",
                height: "8px",
                backgroundColor: "#334155",
                borderRadius: "4px",
                overflow: "hidden",
                marginBottom: "20px",
              }}
            >
              <div
                style={{
                  width: `${shutdownProgress}%`,
                  height: "100%",
                  backgroundColor: "#38bdf8",
                  transition: "all 0.3s",
                }}
              ></div>
            </div>

            <span style={{ fontSize: "13px", color: "#64748b" }}>
              Progress: {shutdownProgress}%
            </span>

            <button
              onClick={() => handleSafeShutdown(true)}
              style={{
                marginTop: "40px",
                padding: "8px 15px",
                backgroundColor: "#ef4444",
                color: "#fff",
                border: "none",
                borderRadius: "4px",
                fontSize: "11px",
                fontWeight: "bold",
                cursor: "pointer",
              }}
            >
              EMERGENCY STOP (FORCE QUIT)
            </button>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}

// Separate component for encapsulation of internal input states
function RectificationForm({
  invoice,
  loadData,
  setView,
  addToast,
}: {
  invoice: any;
  loadData: () => void;
  setView: (v: ViewType) => void;
  addToast: any;
}) {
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
      await window.electronAPI.rejectInvoice(
        invoice._id,
        "Manually rejected during review",
      );
      addToast("Invoice marked as rejected.", "info");
      setView("invoices");
      loadData();
    } catch (err: any) {
      addToast(err.message, "error");
    }
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "20px",
        height: "550px",
      }}
    >
      <div
        style={{
          backgroundColor: "#1e293b",
          color: "#94a3b8",
          padding: "20px",
          borderRadius: "8px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div>
          <h3
            style={{
              color: "#fff",
              fontSize: "16px",
              fontWeight: "bold",
              margin: "0 0 10px 0",
            }}
          >
            Document Preview Pane
          </h3>
          <p style={{ fontSize: "12px" }}>
            File Path:{" "}
            <code style={{ color: "#38bdf8" }}>{invoice.filePath}</code>
          </p>
          <p style={{ fontSize: "12px" }}>
            SHA-256 Hash:{" "}
            <code style={{ color: "#38bdf8" }}>{invoice.fileHash}</code>
          </p>
        </div>

        <div
          style={{
            flex: 1,
            backgroundColor: "#0f172a",
            border: "1px dashed #334155",
            borderRadius: "4px",
            margin: "20px 0",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            padding: "10px",
          }}
        >
          <span style={{ fontSize: "12px" }}>
            [Original Document Visualization]
            <br />
            (PDF Text structure detected successfully)
          </span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "12px",
          }}
        >
          <span>Zoom: 100%</span>
          <span>Page: 1 of 1</span>
        </div>
      </div>

      <div
        style={{
          backgroundColor: "#fff",
          padding: "25px",
          borderRadius: "8px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div>
          <h3
            style={{
              fontSize: "18px",
              fontWeight: "bold",
              margin: "0 0 15px 0",
            }}
          >
            Extracted Meta fields
          </h3>

          <div
            style={{ display: "flex", flexDirection: "column", gap: "15px" }}
          >
            <div>
              <label
                style={{
                  fontSize: "12px",
                  fontWeight: "bold",
                  display: "block",
                }}
              >
                Invoice Number (Extracted)
              </label>
              <input
                type="text"
                value={editNum}
                onChange={(e) => setEditNum(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid #ccc",
                  borderRadius: "4px",
                }}
              />
            </div>

            <div>
              <label
                style={{
                  fontSize: "12px",
                  fontWeight: "bold",
                  display: "block",
                }}
              >
                Total Amount (Paise)
              </label>
              <input
                type="number"
                value={editTotal}
                onChange={(e) => setEditTotal(Number(e.target.value))}
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid #ccc",
                  borderRadius: "4px",
                }}
              />
              <span style={{ fontSize: "11px", color: "#6b7280" }}>
                Value in INR: {formatINR(editTotal)}
              </span>
            </div>

            <div>
              <label
                style={{
                  fontSize: "12px",
                  fontWeight: "bold",
                  display: "block",
                }}
              >
                Taxable Amount (Paise)
              </label>
              <input
                type="number"
                value={editTaxable}
                onChange={(e) => setEditTaxable(Number(e.target.value))}
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid #ccc",
                  borderRadius: "4px",
                }}
              />
              <span style={{ fontSize: "11px", color: "#6b7280" }}>
                Value in INR: {formatINR(editTaxable)}
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: "10px" }}>
          <button
            onClick={handleSaveDraft}
            style={{
              flex: 1,
              padding: "10px",
              backgroundColor: "#e2e8f0",
              border: "none",
              borderRadius: "4px",
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            Save Draft
          </button>
          <button
            onClick={handleApprove}
            style={{
              flex: 1,
              padding: "10px",
              backgroundColor: "#22c55e",
              color: "#fff",
              border: "none",
              borderRadius: "4px",
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            Approve
          </button>
          <button
            onClick={handleReject}
            style={{
              flex: 1,
              padding: "10px",
              backgroundColor: "#ef4444",
              color: "#fff",
              border: "none",
              borderRadius: "4px",
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            Reject
          </button>
        </div>
      </div>
    </div>
  );
}
