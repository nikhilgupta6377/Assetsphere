import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import {
  ShieldCheck,
  AlertTriangle,
  XCircle,
  RefreshCw,
  UserX,
  FileQuestion
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext.jsx";
import { api } from "../../services/api.js";
const LicenseCompliance = ({ onNavigate }) => {
  const { selectedPlant } = useAuth();
  const [auditData, setAuditData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const loadAudit = async () => {
    setLoading(true);
    try {
      const res = await api.getLicenseCompliance(selectedPlant !== "all" ? selectedPlant : void 0);
      setAuditData(res);
    } catch (err) {
      console.error("Failed to load compliance audit:", err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadAudit();
  }, [selectedPlant]);
  if (loading && !auditData) {
    return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-4", children: [
      /* @__PURE__ */ jsx("div", { className: "h-8 bg-slate-200 rounded w-1/3 animate-pulse" }),
      /* @__PURE__ */ jsx("div", { className: "h-28 bg-white border border-slate-200 rounded-xl animate-pulse" }),
      /* @__PURE__ */ jsx("div", { className: "h-64 bg-white border border-slate-200 rounded-xl animate-pulse" })
    ] });
  }
  const overall = auditData?.overall_status || "Compliant";
  const summary = auditData?.summary || {};
  const findings = auditData?.findings || {};
  const statusBg = overall === "Compliant" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : overall === "Warning" ? "bg-amber-50 border-amber-200 text-amber-800" : "bg-rose-50 border-rose-200 text-rose-800";
  const statusIcon = overall === "Compliant" ? /* @__PURE__ */ jsx(ShieldCheck, { className: "w-8 h-8 text-emerald-600" }) : overall === "Warning" ? /* @__PURE__ */ jsx(AlertTriangle, { className: "w-8 h-8 text-amber-600" }) : /* @__PURE__ */ jsx(XCircle, { className: "w-8 h-8 text-rose-600" });
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Software License Compliance Audit" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Automated internal audit engine flagging over-allocation, expired usage, idle seats, and documentation gaps." })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: loadAudit,
          className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 shadow-xs transition-colors self-start sm:self-auto",
          children: [
            /* @__PURE__ */ jsx(RefreshCw, { className: "w-3.5 h-3.5" }),
            "Re-Scan Compliance"
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: `p-5 rounded-2xl border ${statusBg} flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs`, children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-4", children: [
        /* @__PURE__ */ jsx("div", { className: "p-2.5 rounded-xl bg-white/80 shadow-2xs shrink-0", children: statusIcon }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsx("span", { className: "text-xs uppercase font-bold tracking-wider opacity-75", children: "Audit Verdict" }),
            /* @__PURE__ */ jsx("span", { className: "px-2 py-0.5 rounded-full text-[11px] font-extrabold uppercase bg-white/80 shadow-2xs", children: overall })
          ] }),
          /* @__PURE__ */ jsx("h2", { className: "text-base font-bold mt-0.5", children: overall === "Compliant" ? "All software licenses satisfy contractual allocations & validity rules." : overall === "Warning" ? "Moderate compliance warnings detected requiring administrative review." : "Severe non-compliant license violations detected! Immediate remediation required." }),
          /* @__PURE__ */ jsxs("p", { className: "text-xs opacity-80 mt-0.5", children: [
            "Identified ",
            summary.total_findings || 0,
            " total discrepancy findings across active enterprise software registers."
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "flex items-center gap-2 shrink-0", children: /* @__PURE__ */ jsx(
        "button",
        {
          onClick: () => onNavigate("/licenses/reports"),
          className: "px-3.5 py-2 text-xs font-semibold rounded-lg bg-white text-slate-900 shadow-2xs hover:bg-slate-50 border border-black/10 transition-colors",
          children: "Export Compliance Report"
        }
      ) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3", children: [
      /* @__PURE__ */ jsxs(
        "div",
        {
          onClick: () => setActiveTab("over_assigned"),
          className: `p-3 rounded-xl border cursor-pointer transition-all ${activeTab === "over_assigned" ? "border-rose-400 bg-rose-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300 shadow-xs"}`,
          children: [
            /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium text-slate-500 block truncate", children: "Over-Assigned" }),
            /* @__PURE__ */ jsx("span", { className: "text-xl font-bold font-mono text-rose-600 block mt-1 tabular-nums", children: summary.over_assigned_count || 0 }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 mt-0.5 block", children: "Exceeds purchased" })
          ]
        }
      ),
      /* @__PURE__ */ jsxs(
        "div",
        {
          onClick: () => setActiveTab("expired_assigned"),
          className: `p-3 rounded-xl border cursor-pointer transition-all ${activeTab === "expired_assigned" ? "border-rose-400 bg-rose-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300 shadow-xs"}`,
          children: [
            /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium text-slate-500 block truncate", children: "Expired in Use" }),
            /* @__PURE__ */ jsx("span", { className: "text-xl font-bold font-mono text-rose-600 block mt-1 tabular-nums", children: summary.expired_assigned_count || 0 }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 mt-0.5 block", children: "Active on expired" })
          ]
        }
      ),
      /* @__PURE__ */ jsxs(
        "div",
        {
          onClick: () => setActiveTab("inactive_emp"),
          className: `p-3 rounded-xl border cursor-pointer transition-all ${activeTab === "inactive_emp" ? "border-amber-400 bg-amber-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300 shadow-xs"}`,
          children: [
            /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium text-slate-500 block truncate", children: "Inactive Personnel" }),
            /* @__PURE__ */ jsx("span", { className: "text-xl font-bold font-mono text-amber-600 block mt-1 tabular-nums", children: summary.inactive_employee_count || 0 }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 mt-0.5 block", children: "Held by offboarded" })
          ]
        }
      ),
      /* @__PURE__ */ jsxs(
        "div",
        {
          onClick: () => setActiveTab("unused"),
          className: `p-3 rounded-xl border cursor-pointer transition-all ${activeTab === "unused" ? "border-blue-400 bg-blue-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300 shadow-xs"}`,
          children: [
            /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium text-slate-500 block truncate", children: "Unused Licenses" }),
            /* @__PURE__ */ jsx("span", { className: "text-xl font-bold font-mono text-blue-600 block mt-1 tabular-nums", children: summary.unused_count || 0 }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 mt-0.5 block", children: "Zero utilization" })
          ]
        }
      ),
      /* @__PURE__ */ jsxs(
        "div",
        {
          onClick: () => setActiveTab("all"),
          className: "p-3 rounded-xl border border-slate-200 bg-white hover:border-slate-300 shadow-xs cursor-pointer",
          children: [
            /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium text-slate-500 block truncate", children: "Expiring in 30d" }),
            /* @__PURE__ */ jsx("span", { className: "text-xl font-bold font-mono text-orange-600 block mt-1 tabular-nums", children: summary.expiring_soon_count || 0 }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 mt-0.5 block", children: "Due for extension" })
          ]
        }
      ),
      /* @__PURE__ */ jsxs(
        "div",
        {
          onClick: () => setActiveTab("missing_docs"),
          className: `p-3 rounded-xl border cursor-pointer transition-all ${activeTab === "missing_docs" ? "border-amber-400 bg-amber-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300 shadow-xs"}`,
          children: [
            /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium text-slate-500 block truncate", children: "Missing Invoices" }),
            /* @__PURE__ */ jsx("span", { className: "text-xl font-bold font-mono text-slate-700 block mt-1 tabular-nums", children: summary.missing_doc_count || 0 }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 mt-0.5 block", children: "PO or invoice absent" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: [
      /* @__PURE__ */ jsxs("div", { className: "p-3.5 border-b border-slate-200 flex items-center justify-between", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold text-slate-900", children: "Audit Finding Items & Remediation Directives" }),
          /* @__PURE__ */ jsxs("span", { className: "text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold", children: [
            "Filter: ",
            activeTab.replace("_", " ").toUpperCase()
          ] })
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => setActiveTab("all"),
            className: "text-xs text-indigo-600 hover:text-indigo-800 font-semibold",
            children: "Show All Findings"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "divide-y divide-slate-100 text-xs", children: [
        (activeTab === "all" || activeTab === "over_assigned") && findings.over_assigned?.map((item) => /* @__PURE__ */ jsxs("div", { className: "p-4 flex items-start justify-between gap-4 hover:bg-slate-50/60", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-3", children: [
            /* @__PURE__ */ jsx("div", { className: "w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-200 font-bold", children: "!" }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsxs("span", { className: "font-bold text-slate-900", children: [
                  item.software_name,
                  " v",
                  item.version
                ] }),
                /* @__PURE__ */ jsxs("span", { className: "font-mono text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold", children: [
                  "EXCESS ALLOCATION (",
                  item.excess_seats,
                  " SEATS OVER)"
                ] })
              ] }),
              /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-600 mt-0.5", children: [
                "Plant: ",
                item.plant_name,
                " \xB7 Total Purchased: ",
                /* @__PURE__ */ jsx("strong", { children: item.total_purchased }),
                " \xB7 Currently Assigned: ",
                /* @__PURE__ */ jsx("strong", { children: item.assigned_count })
              ] }),
              /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-rose-700 font-medium mt-1", children: [
                "Directive: Purchase ",
                item.excess_seats,
                " additional enterprise license seats or release seats from inactive devices."
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => onNavigate("/licenses/inventory"),
              className: "px-2.5 py-1 text-[11px] rounded font-semibold bg-rose-600 text-white hover:bg-rose-700 shadow-2xs shrink-0",
              children: "Purchase / Edit"
            }
          )
        ] }, `over-${item.id}`)),
        (activeTab === "all" || activeTab === "expired_assigned") && findings.expired_still_assigned?.map((item) => /* @__PURE__ */ jsxs("div", { className: "p-4 flex items-start justify-between gap-4 hover:bg-slate-50/60", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-3", children: [
            /* @__PURE__ */ jsx("div", { className: "w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-200", children: /* @__PURE__ */ jsx(XCircle, { className: "w-4 h-4" }) }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsx("span", { className: "font-bold text-slate-900", children: item.software_name }),
                /* @__PURE__ */ jsx("span", { className: "font-mono text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold", children: "EXPIRED LICENSE IN USE" })
              ] }),
              /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-600 mt-0.5", children: [
                "Assigned to: ",
                /* @__PURE__ */ jsxs("strong", { children: [
                  item.employee_name,
                  " (",
                  item.employee_code,
                  ")"
                ] }),
                " \xB7 Device: ",
                /* @__PURE__ */ jsx("strong", { children: item.asset_number || "BYOD" })
              ] }),
              /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 font-mono mt-0.5", children: [
                "Expired on ",
                item.expiry_date,
                " \xB7 Plant: ",
                item.plant_name
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => onNavigate("/licenses/renewals"),
              className: "px-2.5 py-1 text-[11px] rounded font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-2xs shrink-0",
              children: "Authorize Renewal"
            }
          )
        ] }, `exp-${item.assignment_id}`)),
        (activeTab === "all" || activeTab === "inactive_emp") && findings.inactive_employee_assignments?.map((item) => /* @__PURE__ */ jsxs("div", { className: "p-4 flex items-start justify-between gap-4 hover:bg-slate-50/60", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-3", children: [
            /* @__PURE__ */ jsx("div", { className: "w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200", children: /* @__PURE__ */ jsx(UserX, { className: "w-4 h-4" }) }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsx("span", { className: "font-bold text-slate-900", children: item.software_name }),
                /* @__PURE__ */ jsx("span", { className: "font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold", children: "INACTIVE PERSONNEL CUSTODIAN" })
              ] }),
              /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-600 mt-0.5", children: [
                "Assigned to offboarded staff: ",
                /* @__PURE__ */ jsxs("strong", { children: [
                  item.employee_name,
                  " (",
                  item.employee_code,
                  ")"
                ] }),
                " \xB7 Status: ",
                item.employee_status
              ] }),
              /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 mt-0.5", children: "Directive: Release seat back to company pool or reassign to active team member." })
            ] })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => onNavigate("/licenses/assignments"),
              className: "px-2.5 py-1 text-[11px] rounded font-semibold bg-amber-600 text-white hover:bg-amber-700 shadow-2xs shrink-0",
              children: "Release Seat"
            }
          )
        ] }, `inact-${item.assignment_id}`)),
        (activeTab === "all" || activeTab === "unused") && findings.unused_licenses?.map((item) => /* @__PURE__ */ jsxs("div", { className: "p-4 flex items-start justify-between gap-4 hover:bg-slate-50/60", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-3", children: [
            /* @__PURE__ */ jsx("div", { className: "w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-200 font-bold", children: "0%" }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsx("span", { className: "font-bold text-slate-900", children: item.software_name }),
                /* @__PURE__ */ jsxs("span", { className: "font-mono text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 font-bold", children: [
                  "ZERO UTILIZATION (",
                  item.total_purchased,
                  " SEATS IDLE)"
                ] })
              ] }),
              /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-600 mt-0.5", children: [
                "Purchased on ",
                item.purchase_date,
                " at \u20B9",
                item.cost?.toLocaleString() || 0,
                " \xB7 0 seats currently deployed."
              ] }),
              /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 mt-0.5", children: "Optimization candidate: Reallocate to other plants or avoid renewing next billing cycle." })
            ] })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => onNavigate("/licenses/assignments"),
              className: "px-2.5 py-1 text-[11px] rounded font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 shadow-2xs shrink-0",
              children: "Assign Seats"
            }
          )
        ] }, `unused-${item.id}`)),
        (activeTab === "all" || activeTab === "missing_docs") && findings.missing_documentation?.map((item) => /* @__PURE__ */ jsxs("div", { className: "p-4 flex items-start justify-between gap-4 hover:bg-slate-50/60", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-3", children: [
            /* @__PURE__ */ jsx("div", { className: "w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0", children: /* @__PURE__ */ jsx(FileQuestion, { className: "w-4 h-4" }) }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsx("span", { className: "font-bold text-slate-900", children: item.software_name }),
                /* @__PURE__ */ jsx("span", { className: "font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-800 font-bold", children: "MISSING PO / INVOICE NUMBER" })
              ] }),
              /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-600 mt-0.5", children: [
                "Publisher: ",
                item.publisher,
                " \xB7 Plant: ",
                item.plant_name
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => onNavigate("/licenses/inventory"),
              className: "px-2.5 py-1 text-[11px] rounded font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 shadow-2xs shrink-0",
              children: "Update PO"
            }
          )
        ] }, `doc-${item.id}`))
      ] })
    ] })
  ] });
};
export {
  LicenseCompliance
};
