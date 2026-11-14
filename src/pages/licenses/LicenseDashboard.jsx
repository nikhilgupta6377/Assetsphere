import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import {
  KeyRound,
  ShieldCheck,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  Layers,
  ArrowRight,
  RefreshCw,
  Plus,
  Laptop
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from "recharts";
import { useAuth } from "../../contexts/AuthContext.jsx";
import { api } from "../../services/api.js";
const CATEGORY_COLORS = ["#4f46e5", "#06b6d4", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#64748b"];
const LicenseDashboard = ({ onNavigate }) => {
  const { selectedPlant, user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.getLicenseDashboard(selectedPlant !== "all" ? selectedPlant : void 0);
      setData(res);
    } catch (err) {
      console.error("Failed to load license dashboard:", err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadDashboard();
  }, [selectedPlant]);
  if (loading && !data) {
    return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-6", children: [
      /* @__PURE__ */ jsx("div", { className: "h-8 bg-slate-200 rounded w-1/4 animate-pulse" }),
      /* @__PURE__ */ jsx("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-4", children: [...Array(8)].map((_, i) => /* @__PURE__ */ jsx("div", { className: "h-24 bg-white border border-slate-200 rounded-xl animate-pulse" }, i)) }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-2 gap-6", children: [
        /* @__PURE__ */ jsx("div", { className: "h-64 bg-white border border-slate-200 rounded-xl animate-pulse" }),
        /* @__PURE__ */ jsx("div", { className: "h-64 bg-white border border-slate-200 rounded-xl animate-pulse" })
      ] })
    ] });
  }
  const summary = data?.summary || {};
  const charts = data?.charts || {};
  const upcomingExpiries = data?.upcoming_expiries || [];
  const recentActivities = data?.recent_activities || [];
  const compliance = summary.compliance_percentage ?? 100;
  const complianceColor = compliance >= 90 ? "text-emerald-700 bg-emerald-50 border-emerald-200" : compliance >= 75 ? "text-amber-700 bg-amber-50 border-amber-200" : "text-rose-700 bg-rose-50 border-rose-200";
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-6", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Software License Dashboard" }),
          /* @__PURE__ */ jsx("span", { className: "text-xs px-2 py-0.5 rounded-md font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200", children: "Chennai Plant" })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Real-time software product utilization, seat allocation, license expiry schedules, and compliance tracking." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        ["Super Admin", "IT Administrator", "IT Engineer"].includes(user?.role || "") && /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsxs(
            "button",
            {
              onClick: () => onNavigate("/licenses/inventory"),
              className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-colors",
              children: [
                /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
                "Add License"
              ]
            }
          ),
          /* @__PURE__ */ jsxs(
            "button",
            {
              onClick: () => onNavigate("/licenses/assignments"),
              className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 shadow-xs transition-colors",
              children: [
                /* @__PURE__ */ jsx(KeyRound, { className: "w-3.5 h-3.5 text-slate-500" }),
                "Assign Seats"
              ]
            }
          )
        ] }),
        user?.role === "Employee" && /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => onNavigate("/licenses/requests"),
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-colors",
            children: [
              /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
              "Request Software"
            ]
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: loadDashboard,
            title: "Refresh statistics",
            className: "p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 border border-slate-200 bg-white",
            children: /* @__PURE__ */ jsx(RefreshCw, { className: "w-3.5 h-3.5" })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-3 rounded-xl border border-slate-200 shadow-xs", children: [
        /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium text-slate-500 block truncate", children: "Software Products" }),
        /* @__PURE__ */ jsxs("div", { className: "mt-1 flex items-baseline justify-between", children: [
          /* @__PURE__ */ jsx("span", { className: "text-xl font-bold font-mono tabular-nums text-slate-900", children: summary.total_products || 0 }),
          /* @__PURE__ */ jsx(Layers, { className: "w-4 h-4 text-indigo-500 shrink-0" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-3 rounded-xl border border-slate-200 shadow-xs", children: [
        /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium text-slate-500 block truncate", children: "Total Purchased" }),
        /* @__PURE__ */ jsxs("div", { className: "mt-1 flex items-baseline justify-between", children: [
          /* @__PURE__ */ jsx("span", { className: "text-xl font-bold font-mono tabular-nums text-slate-900", children: summary.total_purchased || 0 }),
          /* @__PURE__ */ jsx(KeyRound, { className: "w-4 h-4 text-slate-400 shrink-0" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-3 rounded-xl border border-slate-200 shadow-xs", children: [
        /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium text-slate-500 block truncate", children: "Available Seats" }),
        /* @__PURE__ */ jsxs("div", { className: "mt-1 flex items-baseline justify-between", children: [
          /* @__PURE__ */ jsx("span", { className: "text-xl font-bold font-mono tabular-nums text-emerald-600", children: summary.available_licenses || 0 }),
          /* @__PURE__ */ jsx(CheckCircle2, { className: "w-4 h-4 text-emerald-500 shrink-0" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-3 rounded-xl border border-slate-200 shadow-xs", children: [
        /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium text-slate-500 block truncate", children: "Assigned Seats" }),
        /* @__PURE__ */ jsxs("div", { className: "mt-1 flex items-baseline justify-between", children: [
          /* @__PURE__ */ jsx("span", { className: "text-xl font-bold font-mono tabular-nums text-blue-600", children: summary.assigned_licenses || 0 }),
          /* @__PURE__ */ jsx(Laptop, { className: "w-4 h-4 text-blue-500 shrink-0" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-3 rounded-xl border border-slate-200 shadow-xs", children: [
        /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium text-slate-500 block truncate", children: "Expiring in 30d" }),
        /* @__PURE__ */ jsxs("div", { className: "mt-1 flex items-baseline justify-between", children: [
          /* @__PURE__ */ jsx("span", { className: "text-xl font-bold font-mono tabular-nums text-amber-600", children: summary.expiring_soon || 0 }),
          /* @__PURE__ */ jsx(Clock, { className: "w-4 h-4 text-amber-500 shrink-0" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-3 rounded-xl border border-slate-200 shadow-xs", children: [
        /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium text-slate-500 block truncate", children: "Expired Licenses" }),
        /* @__PURE__ */ jsxs("div", { className: "mt-1 flex items-baseline justify-between", children: [
          /* @__PURE__ */ jsx("span", { className: "text-xl font-bold font-mono tabular-nums text-rose-600", children: summary.expired_licenses || 0 }),
          /* @__PURE__ */ jsx(XCircle, { className: "w-4 h-4 text-rose-500 shrink-0" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-3 rounded-xl border border-slate-200 shadow-xs", children: [
        /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium text-slate-500 block truncate", children: "Renewal Pending" }),
        /* @__PURE__ */ jsxs("div", { className: "mt-1 flex items-baseline justify-between", children: [
          /* @__PURE__ */ jsx("span", { className: "text-xl font-bold font-mono tabular-nums text-orange-600", children: summary.renewal_pending || 0 }),
          /* @__PURE__ */ jsx(RefreshCw, { className: "w-4 h-4 text-orange-500 shrink-0" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: `p-3 rounded-xl border shadow-xs ${complianceColor}`, children: [
        /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium block truncate", children: "Compliance" }),
        /* @__PURE__ */ jsxs("div", { className: "mt-1 flex items-baseline justify-between", children: [
          /* @__PURE__ */ jsxs("span", { className: "text-xl font-bold font-mono tabular-nums", children: [
            compliance,
            "%"
          ] }),
          /* @__PURE__ */ jsx(ShieldCheck, { className: "w-4 h-4 shrink-0" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-3 gap-5", children: [
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-2 bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-3 border-b border-slate-100", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h2", { className: "text-xs font-bold text-slate-900", children: "Licenses by Software Category" }),
            /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Total purchased vs assigned seats across software classifications" })
          ] }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              onClick: () => onNavigate("/licenses/inventory"),
              className: "text-xs font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1",
              children: [
                "View Inventory ",
                /* @__PURE__ */ jsx(ArrowRight, { className: "w-3 h-3" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "h-64 mt-3", children: charts.by_category?.length ? /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(BarChart, { data: charts.by_category, margin: { top: 10, right: 10, left: -20, bottom: 20 }, children: [
          /* @__PURE__ */ jsx(CartesianGrid, { strokeDasharray: "3 3", vertical: false, stroke: "#f1f5f9" }),
          /* @__PURE__ */ jsx(XAxis, { dataKey: "name", tick: { fontSize: 10, fill: "#64748b" }, angle: -25, textAnchor: "end", interval: 0 }),
          /* @__PURE__ */ jsx(YAxis, { tick: { fontSize: 10, fill: "#64748b" } }),
          /* @__PURE__ */ jsx(
            Tooltip,
            {
              contentStyle: { backgroundColor: "#0f172a", borderColor: "#334155", borderRadius: 8, color: "#fff", fontSize: 12 }
            }
          ),
          /* @__PURE__ */ jsx(Bar, { dataKey: "total_seats", name: "Purchased Seats", fill: "#cbd5e1", radius: [4, 4, 0, 0] }),
          /* @__PURE__ */ jsx(Bar, { dataKey: "assigned_seats", name: "Assigned Seats", fill: "#4f46e5", radius: [4, 4, 0, 0] })
        ] }) }) : /* @__PURE__ */ jsx("div", { className: "h-full flex items-center justify-center text-xs text-slate-400", children: "No category data recorded" }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col", children: [
        /* @__PURE__ */ jsxs("div", { className: "pb-3 border-b border-slate-100", children: [
          /* @__PURE__ */ jsx("h2", { className: "text-xs font-bold text-slate-900", children: "Seat Utilization Ratio" }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Chennai Plant license deployment ratio" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "h-52 relative flex items-center justify-center mt-2", children: [
          /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(PieChart, { children: [
            /* @__PURE__ */ jsx(
              Pie,
              {
                data: charts.assigned_vs_available || [],
                cx: "50%",
                cy: "50%",
                innerRadius: 55,
                outerRadius: 80,
                paddingAngle: 4,
                dataKey: "value",
                children: (charts.assigned_vs_available || []).map((entry, index) => /* @__PURE__ */ jsx(Cell, { fill: entry.color }, `cell-${index}`))
              }
            ),
            /* @__PURE__ */ jsx(Tooltip, { contentStyle: { backgroundColor: "#0f172a", borderRadius: 8, color: "#fff", fontSize: 12 } })
          ] }) }),
          /* @__PURE__ */ jsxs("div", { className: "absolute text-center", children: [
            /* @__PURE__ */ jsxs("span", { className: "text-xl font-bold font-mono text-slate-900 tabular-nums", children: [
              summary.total_purchased ? Math.round((summary.assigned_licenses || 0) / summary.total_purchased * 100) : 0,
              "%"
            ] }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 block font-medium", children: "UTILIZED" })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2 mt-auto pt-3 border-t border-slate-100 text-xs", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsx("div", { className: "w-3 h-3 rounded-full bg-blue-500" }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-500 block text-[10px]", children: "Assigned" }),
              /* @__PURE__ */ jsxs("span", { className: "font-bold text-slate-900 font-mono tabular-nums", children: [
                summary.assigned_licenses || 0,
                " seats"
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsx("div", { className: "w-3 h-3 rounded-full bg-emerald-500" }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-500 block text-[10px]", children: "Available" }),
              /* @__PURE__ */ jsxs("span", { className: "font-bold text-slate-900 font-mono tabular-nums", children: [
                summary.available_licenses || 0,
                " seats"
              ] })
            ] })
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-3 gap-5", children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-3 border-b border-slate-100", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h2", { className: "text-xs font-bold text-slate-900", children: "Upcoming Expiry Timeline" }),
            /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Expiration schedule in next 6 months" })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => onNavigate("/licenses/renewals"),
              className: "text-xs font-medium text-indigo-600 hover:text-indigo-800",
              children: "Renewals"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "h-52 mt-3", children: charts.expiry_timeline?.length ? /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(AreaChart, { data: charts.expiry_timeline, margin: { top: 10, right: 10, left: -20, bottom: 0 }, children: [
          /* @__PURE__ */ jsx(CartesianGrid, { strokeDasharray: "3 3", vertical: false, stroke: "#f1f5f9" }),
          /* @__PURE__ */ jsx(XAxis, { dataKey: "month_year", tick: { fontSize: 10, fill: "#64748b" } }),
          /* @__PURE__ */ jsx(YAxis, { tick: { fontSize: 10, fill: "#64748b" } }),
          /* @__PURE__ */ jsx(Tooltip, { contentStyle: { backgroundColor: "#0f172a", borderRadius: 8, color: "#fff", fontSize: 12 } }),
          /* @__PURE__ */ jsx(Area, { type: "monotone", dataKey: "count", name: "Expiring Products", stroke: "#f59e0b", fill: "#fef3c7", strokeWidth: 2 })
        ] }) }) : /* @__PURE__ */ jsx("div", { className: "h-full flex items-center justify-center text-xs text-slate-400", children: "No expiries scheduled" }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col", children: [
        /* @__PURE__ */ jsxs("div", { className: "pb-3 border-b border-slate-100", children: [
          /* @__PURE__ */ jsx("h2", { className: "text-xs font-bold text-slate-900", children: "Top Software by Seat Usage" }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Most widely deployed enterprise software" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "mt-3 divide-y divide-slate-100 flex-1", children: charts.top_software?.map((item, i) => {
          const pct = item.total_seats ? Math.round(item.assigned_seats / item.total_seats * 100) : 0;
          return /* @__PURE__ */ jsxs("div", { className: "py-2.5 flex items-center justify-between text-xs", children: [
            /* @__PURE__ */ jsxs("div", { className: "min-w-0 pr-2", children: [
              /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 block truncate", children: item.software_name }),
              /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-500", children: [
                item.publisher,
                " \xB7 ",
                item.category_name
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "text-right shrink-0", children: [
              /* @__PURE__ */ jsxs("span", { className: "font-mono font-bold text-slate-900 tabular-nums", children: [
                item.assigned_seats,
                " / ",
                item.total_seats
              ] }),
              /* @__PURE__ */ jsx("div", { className: "w-20 bg-slate-100 rounded-full h-1.5 mt-1 overflow-hidden", children: /* @__PURE__ */ jsx("div", { className: "bg-indigo-600 h-1.5 rounded-full", style: { width: `${pct}%` } }) })
            ] })
          ] }, i);
        }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col", children: [
        /* @__PURE__ */ jsxs("div", { className: "pb-3 border-b border-slate-100", children: [
          /* @__PURE__ */ jsx("h2", { className: "text-xs font-bold text-slate-900", children: "Department Seat Distribution" }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "License allocations mapped to business units" })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "mt-3 space-y-3 flex-1", children: charts.by_department?.map((dept, i) => /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-xs", children: [
          /* @__PURE__ */ jsx("span", { className: "text-slate-700 truncate pr-2 font-medium", children: dept.name }),
          /* @__PURE__ */ jsxs("span", { className: "px-2 py-0.5 rounded font-mono font-bold text-slate-900 bg-slate-100 text-[11px] tabular-nums shrink-0", children: [
            dept.assigned_count,
            " seats"
          ] })
        ] }, i)) })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-2 gap-5", children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-4 rounded-xl border border-slate-200 shadow-xs", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-3 border-b border-slate-100", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsx(AlertTriangle, { className: "w-4 h-4 text-amber-500" }),
            /* @__PURE__ */ jsx("h2", { className: "text-xs font-bold text-slate-900", children: "Urgent License Renewals Required" })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => onNavigate("/licenses/renewals"),
              className: "text-xs font-medium text-indigo-600 hover:text-indigo-800",
              children: "View All"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "divide-y divide-slate-100 mt-2", children: upcomingExpiries.length ? upcomingExpiries.map((lic) => {
          const days = lic.days_left;
          const isOverdue = days < 0;
          return /* @__PURE__ */ jsxs("div", { className: "py-2.5 flex items-center justify-between text-xs", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsx("span", { className: "font-bold text-slate-900", children: lic.software_name }),
                /* @__PURE__ */ jsx("span", { className: "text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold", children: lic.license_code })
              ] }),
              /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-500", children: [
                lic.plant_name,
                " \xB7 ",
                lic.assigned_count,
                " active seats in use"
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "text-right shrink-0", children: [
              /* @__PURE__ */ jsx("span", { className: `px-2 py-0.5 rounded text-[10px] font-bold ${isOverdue ? "bg-rose-100 text-rose-800" : days <= 15 ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"}`, children: isOverdue ? `Expired ${Math.abs(days)}d ago` : `Expires in ${days}d` }),
              /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 block mt-0.5 font-mono", children: lic.expiry_date })
            ] })
          ] }, lic.id);
        }) : /* @__PURE__ */ jsxs("div", { className: "py-6 text-center text-xs text-slate-400", children: [
          /* @__PURE__ */ jsx(CheckCircle2, { className: "w-8 h-8 text-emerald-400 mx-auto mb-1.5" }),
          "No licenses expiring in the next 30 days."
        ] }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-4 rounded-xl border border-slate-200 shadow-xs", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-3 border-b border-slate-100", children: [
          /* @__PURE__ */ jsx("h2", { className: "text-xs font-bold text-slate-900", children: "Recent License Activity & Audit Trail" }),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => onNavigate("/activity"),
              className: "text-xs font-medium text-indigo-600 hover:text-indigo-800",
              children: "Master Log"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "divide-y divide-slate-100 mt-2", children: recentActivities.length ? recentActivities.map((act) => /* @__PURE__ */ jsxs("div", { className: "py-2.5 text-xs", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900", children: act.action }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 font-mono", children: act.timestamp })
          ] }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-600 mt-0.5 truncate", children: act.entity_reference }),
          /* @__PURE__ */ jsxs("span", { className: "text-[10px] text-slate-400", children: [
            "By ",
            act.user_name
          ] })
        ] }, act.id)) : /* @__PURE__ */ jsx("div", { className: "py-6 text-center text-xs text-slate-400", children: "No license activity recorded yet." }) })
      ] })
    ] })
  ] });
};
export {
  LicenseDashboard
};
