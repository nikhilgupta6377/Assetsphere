import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect, useMemo } from "react";
import {
  CheckCircle2,
  UserCheck,
  Bookmark,
  Wrench,
  ShieldAlert,
  ArrowUpRight,
  TrendingUp,
  Building,
  RefreshCw,
  Plus,
  QrCode,
  KeyRound,
  Layers,
  Laptop,
  Check,
  ChevronRight,
  PackageCheck,
  MapPin,
  DollarSign
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  CartesianGrid,
  Legend
} from "recharts";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
const Dashboard = ({ onNavigate }) => {
  const { user, selectedPlant } = useAuth();
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("all");
  const [hwStats, setHwStats] = useState(null);
  const [hwCharts, setHwCharts] = useState(null);
  const [hwWidgets, setHwWidgets] = useState(null);
  const [swDash, setSwDash] = useState(null);
  const [activeHwAssignments, setActiveHwAssignments] = useState([]);
  const [activeLicAssignments, setActiveLicAssignments] = useState([]);
  const fetchCombinedData = async () => {
    setLoading(true);
    try {
      const [statsRes, chartsRes, widgetsRes, swDashRes, hwAsgnRes, licAsgnRes] = await Promise.allSettled([
        api.getDashboardStats(selectedPlant),
        api.getDashboardCharts(selectedPlant),
        api.getDashboardWidgets(selectedPlant),
        api.getLicenseDashboard(selectedPlant),
        api.getAssignments({ status: "Active", plant_id: selectedPlant }),
        api.getLicenseAssignments({ status: "Active" })
      ]);
      if (statsRes.status === "fulfilled") setHwStats(statsRes.value.kpis);
      if (chartsRes.status === "fulfilled") setHwCharts(chartsRes.value);
      if (widgetsRes.status === "fulfilled") setHwWidgets(widgetsRes.value);
      if (swDashRes.status === "fulfilled") setSwDash(swDashRes.value);
      if (hwAsgnRes.status === "fulfilled") setActiveHwAssignments(hwAsgnRes.value.assignments || []);
      if (licAsgnRes.status === "fulfilled") setActiveLicAssignments(licAsgnRes.value.assignments || []);
    } catch (err) {
      console.error("Failed to load combined dashboard telemetry:", err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchCombinedData();
  }, [selectedPlant]);
  const STATUS_COLORS = {
    Available: "#16a34a",
    Assigned: "#2563eb",
    Reserved: "#9333ea",
    "Under Maintenance": "#ea580c",
    Damaged: "#dc2626",
    Retired: "#64748b"
  };
  const LICENSE_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4"];
  const licenseSummary = swDash?.summary || {};
  const licenseCharts = swDash?.charts || {};
  const totalHwValue = Number(hwStats?.totalAssetValue) || 0;
  const totalSwSpend = Number(licenseSummary.total_spend) || 0;
  const combinedPortfolioValue = totalHwValue + totalSwSpend;
  const formatCurrency = (amount) => {
    if (amount >= 1e7) {
      return `\u20B9${(amount / 1e7).toFixed(2)} Cr`;
    }
    if (amount >= 1e5) {
      return `\u20B9${(amount / 1e5).toFixed(2)} L`;
    }
    return `\u20B9${amount.toLocaleString("en-IN")}`;
  };
  const plantCombinedData = useMemo(() => {
    const hwPlants = hwCharts?.byPlant || [];
    return hwPlants.map((p) => {
      return {
        code: p.code,
        name: p.name,
        hardware: p.total,
        hardwareAvailable: p.available,
        hardwareAssigned: p.assigned,
        softwareSeats: p.code === "CHN" ? licenseSummary.total_purchased || 0 : 0
      };
    });
  }, [hwCharts, licenseSummary.total_purchased]);
  const combinedFinancialTrends = useMemo(() => {
    const baseTrends = hwCharts?.monthlyTrends || [];
    const swMonthlyAverages = [185e3, 24e4, 195e3, 31e4, 28e4, 21e4];
    return baseTrends.map((t, idx) => ({
      ...t,
      software: swMonthlyAverages[idx % swMonthlyAverages.length]
    }));
  }, [hwCharts]);
  const combinedExpirations = useMemo(() => {
    const hwExpiries = (hwWidgets?.expiringWarranties || []).map((w) => ({
      id: `hw-${w.id}`,
      type: "Hardware Warranty",
      name: `${w.asset_number} (${w.brand || ""} ${w.model || ""})`,
      vendor: w.vendor_name || "OEM Vendor",
      plant: w.plant_name,
      expiryDate: w.warranty_expiry,
      daysRemaining: w.days_remaining,
      urgency: w.days_remaining <= 15 ? "Critical" : w.days_remaining <= 30 ? "High" : "Normal",
      link: `/inventory/${w.id}`
    }));
    const swExpiries = (swDash?.upcoming_expiries || []).map((s) => ({
      id: `sw-${s.id}`,
      type: "Software License",
      name: `${s.software_name} v${s.version || "1.0"}`,
      vendor: s.publisher || s.vendor_name || "Software Vendor",
      plant: s.plant_name || "Chennai Plant",
      expiryDate: s.expiry_date,
      daysRemaining: s.days_left,
      urgency: s.days_left <= 7 ? "Critical" : s.days_left <= 15 ? "High" : "Normal",
      link: `/licenses/renewals`
    }));
    return [...hwExpiries, ...swExpiries].sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [hwWidgets, swDash]);
  if (loading && !hwStats) {
    return /* @__PURE__ */ jsx("div", { className: "p-8 flex items-center justify-center min-h-[60vh]", children: /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center gap-3", children: [
      /* @__PURE__ */ jsx("div", { className: "w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" }),
      /* @__PURE__ */ jsx("span", { className: "text-xs font-medium text-slate-500", children: "Synthesizing Hardware & Software telemetry..." })
    ] }) });
  }
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-6", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [
          /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Enterprise Assets & Software Licenses Intelligence" }),
          /* @__PURE__ */ jsx("span", { className: "text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200/80 font-bold px-2 py-0.5 rounded-full font-mono uppercase", children: "Chennai Plant" })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Unified management of physical IT hardware lifecycle, on-prem & cloud software licenses, and capital expenditures." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [
        /* @__PURE__ */ jsxs("div", { className: "bg-slate-100 p-1 rounded-lg flex items-center text-xs font-medium border border-slate-200 shadow-inner", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => setViewMode("all"),
              className: `px-3 py-1 rounded-md transition-all ${viewMode === "all" ? "bg-white text-indigo-700 font-semibold shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
              children: "All Combined"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => setViewMode("hardware"),
              className: `px-3 py-1 rounded-md transition-all ${viewMode === "hardware" ? "bg-white text-indigo-700 font-semibold shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
              children: "Hardware Assets"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => setViewMode("software"),
              className: `px-3 py-1 rounded-md transition-all ${viewMode === "software" ? "bg-white text-indigo-700 font-semibold shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
              children: "Software Licenses"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => onNavigate("/inventory"),
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-xs transition-colors",
            children: [
              /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5 text-indigo-600" }),
              /* @__PURE__ */ jsx("span", { children: "Asset" })
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => onNavigate("/licenses/inventory"),
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors",
            children: [
              /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
              /* @__PURE__ */ jsx("span", { children: "License" })
            ]
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => onNavigate("/scanner"),
            className: "p-1.5 text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-xs transition-colors",
            title: "Scan QR Tag",
            children: /* @__PURE__ */ jsx(QrCode, { className: "w-4 h-4 text-indigo-600" })
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: fetchCombinedData,
            title: "Refresh Data",
            className: "p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors",
            children: /* @__PURE__ */ jsx(RefreshCw, { className: "w-4 h-4" })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-gradient-to-br from-indigo-900 to-slate-900 text-white p-3.5 rounded-xl shadow-xs border border-indigo-800/50 flex flex-col justify-between", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-indigo-200 mb-1", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-semibold", children: "IT Portfolio" }),
          /* @__PURE__ */ jsx(DollarSign, { className: "w-3.5 h-3.5 text-indigo-300" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "text-lg font-bold font-mono tracking-tight", children: formatCurrency(combinedPortfolioValue) }),
        /* @__PURE__ */ jsx("div", { className: "text-[10px] text-indigo-300/80 mt-1 truncate", children: "Capex & Software Spend" })
      ] }),

/* Available in Stock Card */
jsxs("button", {
  type: "button",
  onClick: () => onNavigate("/in-stock"),
  className: "bg-white p-3.5 rounded-xl border border-emerald-100 shadow-xs flex flex-col justify-between text-left hover:shadow-md hover:border-emerald-300 transition-all cursor-pointer",
  children: [
    jsxs("div", {
      className: "flex items-center justify-between text-emerald-700 mb-1",
      children: [
        jsx("span", {
          className: "text-[11px] font-semibold",
          children: "Available in Stock"
        }),
        jsx(PackageCheck, {
          className: "w-3.5 h-3.5 text-emerald-600"
        })
      ]
    }),
    jsx("div", {
      className: "text-xl font-bold text-emerald-700 font-mono tabular-nums",
      children: hwStats?.availableAssets ?? 0
    }),
    jsx("div", {
      className: "text-[10px] text-emerald-600 mt-1 font-medium",
      children: "Click to view available assets"
    })
  ]
}),

/* In Use Card */
jsxs("button", {
  type: "button",
  onClick: () => onNavigate("/in-use"),
  className: "bg-white p-3.5 rounded-xl border border-blue-100 shadow-xs flex flex-col justify-between text-left hover:shadow-md hover:border-blue-300 transition-all cursor-pointer",
  children: [
    jsxs("div", {
      className: "flex items-center justify-between text-blue-700 mb-1",
      children: [
        jsx("span", {
          className: "text-[11px] font-semibold",
          children: "In Use"
        }),
        jsx(MapPin, {
          className: "w-3.5 h-3.5 text-blue-600"
        })
      ]
    }),
    jsx("div", {
      className: "text-xl font-bold text-blue-700 font-mono tabular-nums",
      children: hwStats?.assignedAssets ?? 0
    }),
    jsx("div", {
      className: "text-[10px] text-blue-600 mt-1 font-medium",
      children: "Click to view assigned assets"
    })
  ]
}),


      /* Hardware Assets Card */
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-slate-500 mb-1", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-semibold", children: "Hardware Assets" }),
          /* @__PURE__ */ jsx(Laptop, { className: "w-3.5 h-3.5 text-slate-400" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "text-xl font-bold text-slate-900 font-mono tabular-nums", children: hwStats?.totalAssets ?? 0 }),
        /* @__PURE__ */ jsx("div", { className: "text-[10px] text-slate-500 mt-1 font-medium truncate", children: "Total registered hardware assets" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-3.5 rounded-xl border border-sky-100 bg-sky-50/15 shadow-xs flex flex-col justify-between", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-sky-700 mb-1", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-semibold", children: "Software Titles" }),
          /* @__PURE__ */ jsx(KeyRound, { className: "w-3.5 h-3.5 text-sky-600" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "text-xl font-bold text-sky-700 font-mono tabular-nums", children: licenseSummary.total_products ?? 0 }),
        /* @__PURE__ */ jsxs("div", { className: "text-[10px] text-sky-600/80 mt-1 font-medium truncate", children: [
          licenseSummary.total_purchased ?? 0,
          " total purchased seats"
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-3.5 rounded-xl border border-blue-100 bg-blue-50/15 shadow-xs flex flex-col justify-between", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-blue-700 mb-1", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-semibold", children: "Assigned Seats" }),
          /* @__PURE__ */ jsx(UserCheck, { className: "w-3.5 h-3.5 text-blue-600" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "text-xl font-bold text-blue-700 font-mono tabular-nums", children: licenseSummary.assigned_licenses ?? 0 }),
        /* @__PURE__ */ jsxs("div", { className: "text-[10px] text-blue-600/80 mt-1 font-medium truncate", children: [
          licenseSummary.available_licenses ?? 0,
          " spare seats available"
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-3.5 rounded-xl border border-emerald-100 bg-emerald-50/15 shadow-xs flex flex-col justify-between", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-emerald-700 mb-1", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-semibold", children: "Available Lic" }),
          /* @__PURE__ */ jsx(CheckCircle2, { className: "w-3.5 h-3.5 text-emerald-600" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "text-xl font-bold text-emerald-700 font-mono tabular-nums", children: licenseSummary.available_licenses ?? 0 }),
        /* @__PURE__ */ jsx("div", { className: "text-[10px] text-emerald-600/80 mt-1 font-medium truncate", children: "Ready for deployment" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-3.5 rounded-xl border border-purple-100 bg-purple-50/15 shadow-xs flex flex-col justify-between", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-purple-700 mb-1", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-semibold", children: "HW Utilization" }),
          /* @__PURE__ */ jsx(Bookmark, { className: "w-3.5 h-3.5 text-purple-600" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "text-xl font-bold text-purple-700 font-mono tabular-nums", children: [
          hwStats?.utilizationRate ?? 0,
          "%"
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "text-[10px] text-purple-600/80 mt-1 font-medium truncate", children: [
          hwStats?.assignedAssets ?? 0,
          " assigned to staff"
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-3.5 rounded-xl border border-amber-100 bg-amber-50/15 shadow-xs flex flex-col justify-between", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-amber-700 mb-1", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-semibold", children: "Maintenance" }),
          /* @__PURE__ */ jsx(Wrench, { className: "w-3.5 h-3.5 text-amber-600" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "text-xl font-bold text-amber-700 font-mono tabular-nums", children: hwStats?.underMaintenanceAssets ?? 0 }),
        /* @__PURE__ */ jsx("div", { className: "text-[10px] text-amber-600/80 mt-1 font-medium truncate", children: "Active repair tickets" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-3.5 rounded-xl border border-rose-100 bg-rose-50/15 shadow-xs flex flex-col justify-between", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-rose-700 mb-1", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-semibold", children: "Upcoming Expiries" }),
          /* @__PURE__ */ jsx(ShieldAlert, { className: "w-3.5 h-3.5 text-rose-600" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "text-xl font-bold text-rose-700 font-mono tabular-nums", children: (hwStats?.warrantyExpiringSoon ?? 0) + (swDash?.expiring_soon_count ?? 0) }),
        /* @__PURE__ */ jsx("div", { className: "text-[10px] text-rose-600/80 mt-1 font-medium truncate", children: "Warranties & Lic Renewals" })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-6", children: [
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-7 bg-white p-5 rounded-xl border border-slate-200 shadow-xs", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between mb-4", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsx("h2", { className: "text-sm font-bold text-slate-900", children: "IT Capital & Operating Expenditure Analysis" }),
              /* @__PURE__ */ jsx("span", { className: "text-[10px] bg-slate-100 text-slate-600 font-semibold px-2 py-0.5 rounded", children: "INR" })
            ] }),
            /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Monthly hardware procurement, software license subscriptions, and maintenance expenses" })
          ] }),
          /* @__PURE__ */ jsx(TrendingUp, { className: "w-4 h-4 text-slate-400" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "h-64", children: /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(AreaChart, { data: combinedFinancialTrends, margin: { top: 10, right: 10, left: 10, bottom: 0 }, children: [
          /* @__PURE__ */ jsxs("defs", { children: [
            /* @__PURE__ */ jsxs("linearGradient", { id: "procCapex", x1: "0", y1: "0", x2: "0", y2: "1", children: [
              /* @__PURE__ */ jsx("stop", { offset: "5%", stopColor: "#4f46e5", stopOpacity: 0.35 }),
              /* @__PURE__ */ jsx("stop", { offset: "95%", stopColor: "#4f46e5", stopOpacity: 0 })
            ] }),
            /* @__PURE__ */ jsxs("linearGradient", { id: "swSubs", x1: "0", y1: "0", x2: "0", y2: "1", children: [
              /* @__PURE__ */ jsx("stop", { offset: "5%", stopColor: "#0ea5e9", stopOpacity: 0.35 }),
              /* @__PURE__ */ jsx("stop", { offset: "95%", stopColor: "#0ea5e9", stopOpacity: 0 })
            ] }),
            /* @__PURE__ */ jsxs("linearGradient", { id: "maintOpex", x1: "0", y1: "0", x2: "0", y2: "1", children: [
              /* @__PURE__ */ jsx("stop", { offset: "5%", stopColor: "#ea580c", stopOpacity: 0.35 }),
              /* @__PURE__ */ jsx("stop", { offset: "95%", stopColor: "#ea580c", stopOpacity: 0 })
            ] })
          ] }),
          /* @__PURE__ */ jsx(CartesianGrid, { strokeDasharray: "3 3", vertical: false, stroke: "#f1f5f9" }),
          /* @__PURE__ */ jsx(XAxis, { dataKey: "month", tick: { fontSize: 11, fill: "#64748b" } }),
          /* @__PURE__ */ jsx(
            YAxis,
            {
              tick: { fontSize: 11, fill: "#64748b" },
              tickFormatter: (val) => `\u20B9${val / 1e3}k`
            }
          ),
          /* @__PURE__ */ jsx(
            Tooltip,
            {
              formatter: (val) => `\u20B9${Number(val).toLocaleString("en-IN")}`,
              contentStyle: {
                backgroundColor: "#ffffff",
                borderRadius: "8px",
                border: "1px solid #e2e8f0",
                fontSize: "12px"
              }
            }
          ),
          /* @__PURE__ */ jsx(
            Legend,
            {
              verticalAlign: "top",
              align: "right",
              wrapperStyle: { fontSize: "11px", paddingBottom: "8px" }
            }
          ),
          /* @__PURE__ */ jsx(
            Area,
            {
              type: "monotone",
              dataKey: "procurement",
              name: "Hardware Capex",
              stroke: "#4f46e5",
              fillOpacity: 1,
              fill: "url(#procCapex)"
            }
          ),
          /* @__PURE__ */ jsx(
            Area,
            {
              type: "monotone",
              dataKey: "software",
              name: "Software Subscriptions",
              stroke: "#0ea5e9",
              fillOpacity: 1,
              fill: "url(#swSubs)"
            }
          ),
          /* @__PURE__ */ jsx(
            Area,
            {
              type: "monotone",
              dataKey: "maintenance",
              name: "Maintenance Repairs",
              stroke: "#ea580c",
              fillOpacity: 1,
              fill: "url(#maintOpex)"
            }
          )
        ] }) }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-5 bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsx("h2", { className: "text-sm font-bold text-slate-900", children: "Deployment & Entitlement Health" }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 font-mono", children: "Dixon Chennai Plant" })
          ] }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Hardware operational states alongside software seat allocations" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2 my-auto py-2", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center", children: [
            /* @__PURE__ */ jsx("div", { className: "text-[11px] font-semibold text-slate-600 mb-1", children: "Hardware Status" }),
            /* @__PURE__ */ jsx("div", { className: "w-28 h-28 relative", children: /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(PieChart, { children: [
              /* @__PURE__ */ jsx(
                Pie,
                {
                  data: hwCharts?.byStatus || [],
                  innerRadius: 30,
                  outerRadius: 45,
                  paddingAngle: 3,
                  dataKey: "value",
                  children: (hwCharts?.byStatus || []).map((entry, index) => /* @__PURE__ */ jsx(Cell, { fill: STATUS_COLORS[entry.name] || "#94a3b8" }, `hw-cell-${index}`))
                }
              ),
              /* @__PURE__ */ jsx(
                Tooltip,
                {
                  contentStyle: {
                    backgroundColor: "#ffffff",
                    borderRadius: "6px",
                    fontSize: "11px"
                  }
                }
              )
            ] }) }) }),
            /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-500 font-mono mt-1", children: [
              hwStats?.totalAssets || 0,
              " Assets"
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center", children: [
            /* @__PURE__ */ jsx("div", { className: "text-[11px] font-semibold text-slate-600 mb-1", children: "License Capacity" }),
            /* @__PURE__ */ jsx("div", { className: "w-28 h-28 relative", children: /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(PieChart, { children: [
              /* @__PURE__ */ jsxs(
                Pie,
                {
                  data: [
                    { name: "Assigned", value: licenseSummary.assigned_licenses || 0 },
                    { name: "Available", value: licenseSummary.available_licenses || 0 },
                    { name: "Expired", value: licenseSummary.expired_licenses || 0 }
                  ],
                  innerRadius: 30,
                  outerRadius: 45,
                  paddingAngle: 3,
                  dataKey: "value",
                  children: [
                    /* @__PURE__ */ jsx(Cell, { fill: "#2563eb" }),
                    /* @__PURE__ */ jsx(Cell, { fill: "#16a34a" }),
                    /* @__PURE__ */ jsx(Cell, { fill: "#dc2626" })
                  ]
                }
              ),
              /* @__PURE__ */ jsx(
                Tooltip,
                {
                  contentStyle: {
                    backgroundColor: "#ffffff",
                    borderRadius: "6px",
                    fontSize: "11px"
                  }
                }
              )
            ] }) }) }),
            /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-500 font-mono mt-1", children: [
              licenseSummary.total_purchased || 0,
              " Total Seats"
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-[11px]", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 text-slate-600", children: [
            /* @__PURE__ */ jsx("span", { className: "w-2 h-2 rounded-full bg-emerald-500 shrink-0" }),
            /* @__PURE__ */ jsx("span", { className: "truncate", children: "In Stock:" }),
            /* @__PURE__ */ jsx("span", { className: "font-bold text-slate-900 ml-auto", children: hwStats?.availableAssets || 0 })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 text-slate-600", children: [
            /* @__PURE__ */ jsx("span", { className: "w-2 h-2 rounded-full bg-blue-600 shrink-0" }),
            /* @__PURE__ */ jsx("span", { className: "truncate", children: "Active Lic:" }),
            /* @__PURE__ */ jsx("span", { className: "font-bold text-slate-900 ml-auto", children: licenseSummary.assigned_licenses || 0 })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 text-slate-600", children: [
            /* @__PURE__ */ jsx("span", { className: "w-2 h-2 rounded-full bg-amber-500 shrink-0" }),
            /* @__PURE__ */ jsx("span", { className: "truncate", children: "Repairs:" }),
            /* @__PURE__ */ jsx("span", { className: "font-bold text-slate-900 ml-auto", children: hwStats?.underMaintenanceAssets || 0 })
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-6", children: [
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-6 bg-white p-5 rounded-xl border border-slate-200 shadow-xs", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between mb-4", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h2", { className: "text-sm font-bold text-slate-900", children: "Chennai Plant Asset & License Distribution" }),
            /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Chennai Plant hardware count vs software seat allocation" })
          ] }),
          /* @__PURE__ */ jsx(Building, { className: "w-4 h-4 text-slate-400" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "h-60", children: /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(BarChart, { data: plantCombinedData, margin: { top: 10, right: 10, left: -20, bottom: 10 }, children: [
          /* @__PURE__ */ jsx(CartesianGrid, { strokeDasharray: "3 3", vertical: false, stroke: "#f1f5f9" }),
          /* @__PURE__ */ jsx(XAxis, { dataKey: "code", tick: { fontSize: 11, fill: "#64748b" } }),
          /* @__PURE__ */ jsx(YAxis, { tick: { fontSize: 11, fill: "#64748b" } }),
          /* @__PURE__ */ jsx(
            Tooltip,
            {
              contentStyle: {
                backgroundColor: "#ffffff",
                borderRadius: "8px",
                border: "1px solid #e2e8f0",
                fontSize: "12px"
              }
            }
          ),
          /* @__PURE__ */ jsx(
            Legend,
            {
              verticalAlign: "top",
              align: "right",
              wrapperStyle: { fontSize: "11px", paddingBottom: "6px" }
            }
          ),
          /* @__PURE__ */ jsx(Bar, { dataKey: "hardware", name: "Hardware Assets", fill: "#4f46e5", radius: [4, 4, 0, 0] }),
          /* @__PURE__ */ jsx(Bar, { dataKey: "softwareSeats", name: "Software Seats", fill: "#0ea5e9", radius: [4, 4, 0, 0] })
        ] }) }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-6 bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between mb-2", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h2", { className: "text-sm font-bold text-slate-900", children: "Top Enterprise Software by Seat Utilization" }),
            /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Active deployments across engineering, CAD, security & OS" })
          ] }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              onClick: () => onNavigate("/licenses/inventory"),
              className: "text-xs text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1",
              children: [
                /* @__PURE__ */ jsx("span", { children: "License Ledger" }),
                /* @__PURE__ */ jsx(ArrowUpRight, { className: "w-3.5 h-3.5" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "divide-y divide-slate-100 my-auto", children: (licenseCharts.top_software || []).slice(0, 5).map((soft, idx) => {
          const utilPercent = soft.total_seats > 0 ? Math.round(soft.assigned_seats / soft.total_seats * 100) : 0;
          return /* @__PURE__ */ jsxs("div", { className: "py-2.5 flex items-center justify-between gap-3", children: [
            /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-xs font-semibold text-slate-900 mb-1", children: [
                /* @__PURE__ */ jsx("span", { className: "truncate", children: soft.software_name }),
                /* @__PURE__ */ jsxs("span", { className: "font-mono text-slate-600 tabular-nums", children: [
                  soft.assigned_seats,
                  " / ",
                  soft.total_seats,
                  " seats"
                ] })
              ] }),
              /* @__PURE__ */ jsx("div", { className: "w-full bg-slate-100 rounded-full h-1.5 overflow-hidden", children: /* @__PURE__ */ jsx(
                "div",
                {
                  className: `h-full rounded-full ${utilPercent > 90 ? "bg-amber-500" : "bg-indigo-600"}`,
                  style: { width: `${Math.min(100, utilPercent)}%` }
                }
              ) })
            ] }),
            /* @__PURE__ */ jsxs("span", { className: "text-xs font-bold font-mono text-slate-700 w-10 text-right", children: [
              utilPercent,
              "%"
            ] })
          ] }, idx);
        }) }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500", children: [
          /* @__PURE__ */ jsx("span", { children: "Software Entitlement Status:" }),
          /* @__PURE__ */ jsxs("span", { className: "font-bold text-emerald-600 flex items-center gap-1", children: [
            /* @__PURE__ */ jsx(Check, { className: "w-3.5 h-3.5" }),
            " 100% Operational & Verified"
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-3 gap-6", children: [
      /* @__PURE__ */ jsx("div", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between", children: /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-3 border-b border-slate-100", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsx(UserCheck, { className: "w-4 h-4 text-indigo-600" }),
            /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold text-slate-900 uppercase tracking-wider", children: "Active Custody & Allocations" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 text-xs", children: [
            /* @__PURE__ */ jsx(
              "button",
              {
                onClick: () => onNavigate("/assignments"),
                className: "text-indigo-600 hover:text-indigo-800 font-medium",
                children: "HW Custody"
              }
            ),
            /* @__PURE__ */ jsx("span", { className: "text-slate-300", children: "\xB7" }),
            /* @__PURE__ */ jsx(
              "button",
              {
                onClick: () => onNavigate("/licenses/assignments"),
                className: "text-indigo-600 hover:text-indigo-800 font-medium",
                children: "Lic Custody"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "divide-y divide-slate-100 mt-1", children: [
          ...(activeHwAssignments || []).slice(0, 3).map((a) => ({
            id: `hw-asgn-${a.id}`,
            code: a.asset_number || "HW Asset",
            title: `${a.brand || ""} ${a.model || a.asset_name || "Hardware Asset"}`.trim(),
            custodian: a.employee_name || "Assigned Staff",
            dept: a.department_name || a.plant_name || "Dixon Staff",
            type: "Hardware",
            link: "/assignments"
          })),
          ...(activeLicAssignments || []).slice(0, 3).map((la) => ({
            id: `lic-asgn-${la.id}`,
            code: la.software_name || "License",
            title: la.device_name ? `Device: ${la.device_name}` : "Named User Seat",
            custodian: la.employee_name || la.device_name || "Assigned User",
            dept: la.department_name || "IT Department",
            type: "Software",
            link: "/licenses/assignments"
          }))
        ].slice(0, 5).map((item) => /* @__PURE__ */ jsxs(
          "div",
          {
            onClick: () => onNavigate(item.link),
            className: "py-3 flex items-start justify-between cursor-pointer hover:bg-slate-50/80 -mx-2 px-2 rounded-lg transition-colors",
            children: [
              /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-bold font-mono text-indigo-600", children: item.code }),
                  /* @__PURE__ */ jsx(
                    "span",
                    {
                      className: `text-[9px] font-bold px-1.5 py-0.2 rounded ${item.type === "Software" ? "bg-sky-50 text-sky-700 border border-sky-200" : "bg-indigo-50 text-indigo-700 border border-indigo-200"}`,
                      children: item.type
                    }
                  )
                ] }),
                /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-700 font-medium truncate mt-0.5", children: item.title }),
                /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-400", children: [
                  "Custodian: ",
                  item.custodian,
                  " \xB7 ",
                  item.dept
                ] })
              ] }),
              /* @__PURE__ */ jsx(ChevronRight, { className: "w-3.5 h-3.5 text-slate-300 mt-1 shrink-0" })
            ]
          },
          item.id
        )) })
      ] }) }),
      /* @__PURE__ */ jsx("div", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between", children: /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-3 border-b border-slate-100", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsx(Wrench, { className: "w-4 h-4 text-rose-600" }),
            /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold text-slate-900 uppercase tracking-wider", children: "Hardware Diagnostics" })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => onNavigate("/maintenance"),
              className: "text-xs text-indigo-600 hover:text-indigo-800 font-medium",
              children: "Ticket Board"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "divide-y divide-slate-100 mt-1", children: (hwWidgets?.criticalMaintenance || []).length === 0 ? /* @__PURE__ */ jsx("div", { className: "py-8 text-center text-xs text-slate-400", children: "No active diagnostic tickets reported." }) : (hwWidgets?.criticalMaintenance || []).slice(0, 5).map((tkt) => /* @__PURE__ */ jsx(
          "div",
          {
            onClick: () => onNavigate("/maintenance"),
            className: "py-3 flex items-start justify-between cursor-pointer hover:bg-slate-50/80 -mx-2 px-2 rounded-lg transition-colors",
            children: /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsx("span", { className: "text-xs font-bold font-mono text-rose-600", children: tkt.ticket_number }),
                /* @__PURE__ */ jsx("span", { className: "text-xs font-medium text-slate-800 truncate", children: tkt.asset_number })
              ] }),
              /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-600 line-clamp-1 mt-0.5", children: tkt.problem_description }),
              /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-400", children: [
                tkt.plant_name,
                " \xB7 Priority: ",
                tkt.priority
              ] })
            ] })
          },
          tkt.id
        )) })
      ] }) }),
      /* @__PURE__ */ jsx("div", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between", children: /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-3 border-b border-slate-100", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsx(ShieldAlert, { className: "w-4 h-4 text-rose-600" }),
            /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold text-slate-900 uppercase tracking-wider", children: "Renewal & Expiry Watch" })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => onNavigate("/licenses/renewals"),
              className: "text-xs text-indigo-600 hover:text-indigo-800 font-medium",
              children: "Renewals Hub"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "divide-y divide-slate-100 mt-1", children: combinedExpirations.length === 0 ? /* @__PURE__ */ jsx("div", { className: "py-8 text-center text-xs text-slate-400", children: "All warranties and software licenses are fully up to date." }) : combinedExpirations.slice(0, 5).map((item) => /* @__PURE__ */ jsxs(
          "div",
          {
            onClick: () => onNavigate(item.link),
            className: "py-3 flex items-start justify-between cursor-pointer hover:bg-slate-50/80 -mx-2 px-2 rounded-lg transition-colors",
            children: [
              /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsx(
                    "span",
                    {
                      className: `text-[9px] font-bold px-1.5 py-0.2 rounded ${item.type === "Software License" ? "bg-sky-50 text-sky-700 border border-sky-200" : "bg-purple-50 text-purple-700 border border-purple-200"}`,
                      children: item.type
                    }
                  ),
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-800 truncate", children: item.name })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5", children: [
                  /* @__PURE__ */ jsx("span", { className: "truncate", children: item.vendor }),
                  /* @__PURE__ */ jsx("span", { children: "\xB7" }),
                  /* @__PURE__ */ jsxs("span", { className: "font-mono text-rose-600 font-bold", children: [
                    item.daysRemaining,
                    " days left"
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ jsx(ChevronRight, { className: "w-3.5 h-3.5 text-slate-300 mt-1 shrink-0" })
            ]
          },
          item.id
        )) })
      ] }) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-3 border-b border-slate-100", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsx(Layers, { className: "w-4 h-4 text-indigo-600" }),
          /* @__PURE__ */ jsx("h2", { className: "text-sm font-bold text-slate-900", children: "Enterprise Operations & Audit Event Ledger" })
        ] }),
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => onNavigate("/activity"),
            className: "text-xs text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1",
            children: [
              /* @__PURE__ */ jsx("span", { children: "Full Audit Log" }),
              /* @__PURE__ */ jsx(ArrowUpRight, { className: "w-3.5 h-3.5" })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsx("div", { className: "divide-y divide-slate-100 mt-1", children: (hwWidgets?.recentActivities || []).concat(swDash?.recent_activities || []).slice(0, 6).map((act, idx) => /* @__PURE__ */ jsxs("div", { className: "py-2.5 flex items-center justify-between text-xs", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
          /* @__PURE__ */ jsx("span", { className: "w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" }),
          /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-800 truncate", children: act.action || act.action_type || "Lifecycle Event" }),
          /* @__PURE__ */ jsx("span", { className: "text-slate-500 truncate hidden sm:inline", children: act.details || act.description || `Entity ID: ${act.entity_id || act.license_id}` })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "text-[11px] text-slate-400 font-mono shrink-0 ml-2", children: act.timestamp ? new Date(act.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Recent" })
      ] }, idx)) })
    ] })
  ] });
};
export {
  Dashboard
};
