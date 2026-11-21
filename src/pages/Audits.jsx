import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import {
  Plus,
  QrCode
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
import { StatusBadge, ConditionBadge } from "../components/StatusBadge.jsx";
const Audits = ({ onNavigate }) => {
  const { user, selectedPlant } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showNewModal, setShowNewModal] = useState(false);
  const [auditTitle, setAuditTitle] = useState("");
  const [auditPlantId, setAuditPlantId] = useState("");
  const [plants, setPlants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [scopeCategory, setScopeCategory] = useState("all");
  const [scanCode, setScanCode] = useState("");
  const [scanCondition, setScanCondition] = useState("Good");
  const [scanNotes, setScanNotes] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState(null);
  const loadSessions = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedPlant !== "all") params.plant_id = selectedPlant;
      const res = await api.getAuditSessions(params);
      setSessions(res.sessions || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  const loadMetadata = async () => {
    try {
      const [pRes, cRes] = await Promise.all([api.getPlants(), api.getCategories()]);
      setPlants(pRes.plants || []);
      setCategories(cRes.categories || []);
      if (pRes.plants?.length > 0) setAuditPlantId(pRes.plants[0].id);
    } catch (err) {
      console.error(err);
    }
  };
  useEffect(() => {
    loadSessions();
    loadMetadata();
  }, [selectedPlant]);
  const openSessionDetail = async (id) => {
    setLoading(true);
    try {
      const res = await api.getAuditSession(id);
      setActiveSession(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  const handleStartSession = async (e) => {
    e.preventDefault();
    if (!auditTitle || !auditPlantId) return;
    setActionLoading(true);
    try {
      const res = await api.createAuditSession({
        title: auditTitle,
        plant_id: auditPlantId,
        scope_category_id: scopeCategory !== "all" ? scopeCategory : null
      });
      setShowNewModal(false);
      setAuditTitle("");
      await loadSessions();
      if (res.session_id) {
        openSessionDetail(res.session_id);
      }
    } catch (err) {
      alert(err.message || "Failed to start audit session");
    } finally {
      setActionLoading(false);
    }
  };
  const handleScanVerify = async (e) => {
    e.preventDefault();
    if (!activeSession || !scanCode.trim()) return;
    setActionLoading(true);
    setActionMessage(null);
    try {
      const res = await api.scanAuditItem(activeSession.session.id, {
        asset_query: scanCode.trim(),
        condition: scanCondition,
        discrepancy_notes: scanNotes || void 0
      });
      setActionMessage(`Scanned ${res.asset_number}: Result [${res.verification_status}]`);
      setScanCode("");
      setScanNotes("");
      openSessionDetail(activeSession.session.id);
    } catch (err) {
      setActionMessage(`Error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };
  const handleCompleteAudit = async () => {
    if (!activeSession) return;
    if (!confirm('Are you sure you want to finalize this audit? All unverified expected assets will be recorded as "Not Found".')) {
      return;
    }
    setActionLoading(true);
    try {
      await api.completeAuditSession(activeSession.session.id);
      await openSessionDetail(activeSession.session.id);
      loadSessions();
    } catch (err) {
      alert(err.message || "Failed to complete audit");
    } finally {
      setActionLoading(false);
    }
  };
  const canAudit = user?.role === "Super Admin" || user?.role === "Approver" || user?.role === "IT Administrator";
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Physical Verification & Asset Audits" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Execute scheduled physical inventory audits, scan QR labels on-site, and compile compliance discrepancy reports." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        activeSession && /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => setActiveSession(null),
            className: "px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg",
            children: "Back to Audit Sessions"
          }
        ),
        !activeSession && canAudit && /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => setShowNewModal(true),
            className: "inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors cursor-pointer",
            children: [
              /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
              /* @__PURE__ */ jsx("span", { children: "Launch Audit Session" })
            ]
          }
        )
      ] })
    ] }),
    activeSession ? /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
      /* @__PURE__ */ jsxs("div", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsx("span", { className: "font-mono text-xs font-bold text-indigo-600", children: activeSession.session.audit_number }),
              /* @__PURE__ */ jsx(StatusBadge, { status: activeSession.session.status, size: "sm" })
            ] }),
            /* @__PURE__ */ jsx("h2", { className: "text-lg font-bold text-slate-900 mt-0.5", children: activeSession.session.title }),
            /* @__PURE__ */ jsxs("span", { className: "text-xs text-slate-500", children: [
              "Plant: ",
              activeSession.session.plant_name,
              " \xB7 Approver: ",
              activeSession.session.auditor_name
            ] })
          ] }),
          activeSession.session.status !== "Completed" && canAudit && /* @__PURE__ */ jsx(
            "button",
            {
              onClick: handleCompleteAudit,
              disabled: actionLoading,
              className: "px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs",
              children: "Finalize & Lock Audit Discrepancies"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-4 text-center", children: [
          /* @__PURE__ */ jsxs("div", { className: "p-2.5 rounded-lg bg-slate-50 border border-slate-200", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-500 font-semibold block uppercase", children: "Expected" }),
            /* @__PURE__ */ jsx("span", { className: "text-lg font-bold font-mono text-slate-900", children: activeSession.stats.totalExpected })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-2.5 rounded-lg bg-emerald-50 border border-emerald-200", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-emerald-700 font-semibold block uppercase", children: "Verified" }),
            /* @__PURE__ */ jsx("span", { className: "text-lg font-bold font-mono text-emerald-700", children: activeSession.stats.verifiedCount })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-2.5 rounded-lg bg-amber-50 border border-amber-200", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-amber-700 font-semibold block uppercase", children: "Wrong Location" }),
            /* @__PURE__ */ jsx("span", { className: "text-lg font-bold font-mono text-amber-700", children: activeSession.stats.wrongLocationCount })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-2.5 rounded-lg bg-purple-50 border border-purple-200", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-purple-700 font-semibold block uppercase", children: "Wrong Custodian" }),
            /* @__PURE__ */ jsx("span", { className: "text-lg font-bold font-mono text-purple-700", children: activeSession.stats.wrongCustodianCount })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-2.5 rounded-lg bg-rose-50 border border-rose-200", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-rose-700 font-semibold block uppercase", children: "Damaged" }),
            /* @__PURE__ */ jsx("span", { className: "text-lg font-bold font-mono text-rose-700", children: activeSession.stats.damagedCount })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-2.5 rounded-lg bg-slate-100 border border-slate-300", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-600 font-semibold block uppercase", children: "Not Found" }),
            /* @__PURE__ */ jsx("span", { className: "text-lg font-bold font-mono text-slate-800", children: activeSession.stats.notFoundCount })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-2.5 rounded-lg bg-indigo-50 border border-indigo-200", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[10px] text-indigo-700 font-semibold block uppercase", children: "Completion" }),
            /* @__PURE__ */ jsxs("span", { className: "text-lg font-bold font-mono text-indigo-700", children: [
              activeSession.stats.completionPercentage,
              "%"
            ] })
          ] })
        ] })
      ] }),
      activeSession.session.status !== "Completed" && /* @__PURE__ */ jsxs("div", { className: "bg-white p-5 rounded-xl border-2 border-indigo-500 shadow-sm space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsxs("h3", { className: "text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsx(QrCode, { className: "w-4 h-4 text-indigo-600" }),
            /* @__PURE__ */ jsx("span", { children: "Rapid Physical Scan Input" })
          ] }),
          /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400", children: "Barcode scanner / manual entry active" })
        ] }),
        actionMessage && /* @__PURE__ */ jsx("div", { className: `p-2.5 rounded-lg text-xs font-medium ${actionMessage.startsWith("Error") ? "bg-rose-50 text-rose-700 border border-rose-200" : "bg-emerald-50 text-emerald-800 border border-emerald-200"}`, children: actionMessage }),
        /* @__PURE__ */ jsxs("form", { onSubmit: handleScanVerify, className: "grid grid-cols-1 sm:grid-cols-12 gap-3 items-end", children: [
          /* @__PURE__ */ jsxs("div", { className: "sm:col-span-5", children: [
            /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-slate-700 mb-1", children: "Asset No or Barcode *" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                required: true,
                value: scanCode,
                onChange: (e) => setScanCode(e.target.value),
                placeholder: "Scan sticker or type DX-IT-000001...",
                className: "w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "sm:col-span-3", children: [
            /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-slate-700 mb-1", children: "Physical Condition" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: scanCondition,
                onChange: (e) => setScanCondition(e.target.value),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "Good", children: "Good Condition" }),
                  /* @__PURE__ */ jsx("option", { value: "New", children: "New / Pristine" }),
                  /* @__PURE__ */ jsx("option", { value: "Fair", children: "Fair (Minor Wear)" }),
                  /* @__PURE__ */ jsx("option", { value: "Poor", children: "Poor" }),
                  /* @__PURE__ */ jsx("option", { value: "Damaged", children: "Physical Damage Noted" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "sm:col-span-3", children: [
            /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-slate-700 mb-1", children: "Approver Notes" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: scanNotes,
                onChange: (e) => setScanNotes(e.target.value),
                placeholder: "e.g. Relocated to Bay 2",
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
              }
            )
          ] }),
          /* @__PURE__ */ jsx("div", { className: "sm:col-span-1", children: /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: actionLoading,
              className: "w-full py-1.5 px-3 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs disabled:opacity-50",
              children: "Verify"
            }
          ) })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: [
        /* @__PURE__ */ jsxs("div", { className: "p-4 border-b border-slate-200", children: [
          /* @__PURE__ */ jsx("h3", { className: "text-sm font-bold text-slate-900", children: "Audit Scope Verification Ledger" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Expected plant assets mapped against physical scanner verifications." })
        ] }),
        /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs border-collapse", children: [
          /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold", children: [
            /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Asset Number" }),
            /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Category & Model" }),
            /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Expected Location" }),
            /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Expected Custodian" }),
            /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Physical Status" }),
            /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Condition" }),
            /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Discrepancy Notes" })
          ] }) }),
          /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: (activeSession.items || []).map((it) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50", children: [
            /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono font-bold text-indigo-600", children: it.asset_number }),
            /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
              /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 block", children: it.asset_name }),
              /* @__PURE__ */ jsxs("span", { className: "text-[10px] text-slate-400 block", children: [
                it.brand,
                " ",
                it.model
              ] })
            ] }),
            /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600", children: it.expected_room || "Warehouse Store" }),
            /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600", children: it.expected_employee_name || "Unallocated" }),
            /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx(StatusBadge, { status: it.verification_status, size: "sm" }) }),
            /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: it.condition ? /* @__PURE__ */ jsx(ConditionBadge, { condition: it.condition }) : /* @__PURE__ */ jsx("span", { className: "text-slate-400", children: "Pending" }) }),
            /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600 max-w-xs truncate", children: it.discrepancy_notes || "Nominal" })
          ] }, it.id)) })
        ] })
      ] })
    ] }) : (
      /* SESSIONS DIRECTORY */
      /* @__PURE__ */ jsx("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs border-collapse", children: [
        /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold", children: [
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Audit ID" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Audit Title" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Plant" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Approver" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Start Date" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Verified / Expected" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Discrepancies" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Status" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Actions" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: loading ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 9, className: "py-12 text-center text-slate-400", children: "Loading audit records..." }) }) : sessions.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 9, className: "py-12 text-center text-slate-400", children: "No audit sessions recorded." }) }) : sessions.map((s) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/80 transition-colors", children: [
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono font-bold text-indigo-600", children: s.audit_number }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-semibold text-slate-900", children: s.title }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-700", children: s.plant_name }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600", children: s.auditor_name }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono text-slate-600", children: s.start_date }),
          /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 font-mono", children: [
            s.verified_count || 0,
            " / ",
            s.expected_count || 0
          ] }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono font-bold text-amber-600", children: s.discrepancy_count || 0 }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx(StatusBadge, { status: s.status, size: "sm" }) }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-right", children: /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => openSessionDetail(s.id),
              className: "px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100/80 rounded-md transition-colors",
              children: "Inspect / Scan"
            }
          ) })
        ] }, s.id)) })
      ] }) })
    ),
    showNewModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-md border border-slate-200", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Launch Physical Verification Audit" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Creates an audit session and automatically loads registered plant assets." }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleStartSession, className: "mt-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Audit Title *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              value: auditTitle,
              onChange: (e) => setAuditTitle(e.target.value),
              placeholder: "e.g. Q4 Chennai Comprehensive Physical Audit",
              className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Target Plant *" }),
          /* @__PURE__ */ jsx(
            "select",
            {
              required: true,
              value: auditPlantId,
              onChange: (e) => setAuditPlantId(e.target.value),
              className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
              children: plants.map((p) => /* @__PURE__ */ jsx("option", { value: p.id, children: p.name }, p.id))
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Scope Category (Optional)" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: scopeCategory,
              onChange: (e) => setScopeCategory(e.target.value),
              className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
              children: [
                /* @__PURE__ */ jsx("option", { value: "all", children: "All Asset Categories" }),
                categories.map((c) => /* @__PURE__ */ jsx("option", { value: c.id, children: c.name }, c.id))
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 flex items-center justify-end gap-2 border-t border-slate-100", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowNewModal(false),
              className: "px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: actionLoading,
              className: "px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs",
              children: actionLoading ? "Initializing..." : "Start Audit"
            }
          )
        ] })
      ] })
    ] }) })
  ] });
};
export {
  Audits
};
