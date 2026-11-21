import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
import TechnicalSpecificationAdmin from "../components/TechnicalSpecificationAdmin.jsx";
const Settings = () => {
  const { user } = useAuth();
  const [approverEmail, setApproverEmail] = useState("");
  const [approverLoading, setApproverLoading] = useState(false);
  const [approverSaving, setApproverSaving] = useState(false);
  const [approverError, setApproverError] = useState(null);
  const [approverMessage, setApproverMessage] = useState(null);
  const canManageApprover = user?.role === "Super Admin" || user?.role === "IT Administrator";
  useEffect(() => {
    if (!canManageApprover) return;
    setApproverLoading(true);
    api.getMaintenanceApprovalSettings()
      .then((res) => setApproverEmail(res.approver_email || ""))
      .catch((err) => setApproverError(err.message || "Unable to load approver settings."))
      .finally(() => setApproverLoading(false));
  }, [canManageApprover]);
  const saveApprover = async (event) => {
    event.preventDefault();
    setApproverSaving(true);
    setApproverError(null);
    setApproverMessage(null);
    try {
      const result = await api.updateMaintenanceApprovalSettings(approverEmail);
      setApproverEmail(result.approver_email);
      setApproverMessage(result.approver_email_sent === false
        ? `Approver updated to ${result.approver_name} (${result.approver_email}), but pending ticket emails could not be sent.`
        : `Approver updated to ${result.approver_name} (${result.approver_email}).`);
      if (result.approver_email_sent === false) {
        setApproverError(result.email_message || "Configure SMTP to send approval links.");
      }
    } catch (err) {
      setApproverError(err.message || "Unable to update the approver.");
    } finally {
      setApproverSaving(false);
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-5xl mx-auto space-y-6", children: [
    /* @__PURE__ */ jsxs("div", { className: "pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "System Settings & Governance" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Chennai Plant configuration parameters and RBAC security credentials." })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold uppercase tracking-wider text-slate-400", children: "Enterprise Environment" }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Organization" }),
          /* @__PURE__ */ jsx("span", { className: "font-bold text-slate-900 mt-0.5 block", children: "Dixon Technologies India" })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Deployment Profile" }),
          /* @__PURE__ */ jsx("span", { className: "font-semibold text-indigo-600 mt-0.5 block", children: "Chennai Plant Edition" })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Database Storage" }),
          /* @__PURE__ */ jsx("span", { className: "font-mono font-semibold text-emerald-700 mt-0.5 block", children: "Microsoft SQL Server" })
        ] })
      ] })
    ] }),
    canManageApprover && /* @__PURE__ */ jsxs("section", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold uppercase tracking-wider text-slate-500", children: "Maintenance Ticket Approver" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-1", children: "Enter the email of an active employee in this plant or an assigned portal user. Directory employees can approve using a secure email link." })
      ] }),
      approverError && /* @__PURE__ */ jsx("div", { className: "p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700", children: approverError }),
      approverMessage && /* @__PURE__ */ jsx("div", { className: "p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700", children: approverMessage }),
      /* @__PURE__ */ jsxs("form", { onSubmit: saveApprover, className: "flex flex-col sm:flex-row gap-2", children: [
        /* @__PURE__ */ jsx("input", { type: "email", required: true, maxLength: 254, value: approverEmail, onChange: (event) => setApproverEmail(event.target.value), disabled: approverLoading || approverSaving, placeholder: "approver@company.com", className: "flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100" }),
        /* @__PURE__ */ jsx("button", { type: "submit", disabled: approverLoading || approverSaving || !approverEmail.trim(), className: "px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50", children: approverSaving ? "Saving..." : approverLoading ? "Loading..." : "Save Approver" })
      ] }),
      /* @__PURE__ */ jsx("p", { className: "text-[11px] text-amber-700", children: "Approval links expire after 3 days. Configure SMTP to deliver approval emails." })
    ] }),
    (user?.role === "Super Admin" || user?.role === "IT Administrator") && /* @__PURE__ */ jsx(TechnicalSpecificationAdmin, {}),
    /* @__PURE__ */ jsxs("div", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4", children: [
      /* @__PURE__ */ jsx("div", { className: "flex items-center justify-between", children: /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold uppercase tracking-wider text-slate-400", children: "Configured Plant" }) }),
      /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 text-xs", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsx("span", { className: "font-bold text-slate-900", children: "Chennai Plant" }),
          /* @__PURE__ */ jsx("span", { className: "font-mono text-[10px] bg-slate-200/80 px-1.5 py-0.2 rounded font-semibold text-slate-700", children: "CHE" })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "text-slate-600 mt-1", children: "Chennai, Tamil Nadu" }),
        /* @__PURE__ */ jsxs("div", { className: "mt-2 pt-2 border-t border-slate-200/70 flex items-center justify-between text-[11px] text-slate-500", children: [
          /* @__PURE__ */ jsx("span", { className: "font-mono", children: "plant-chennai" })
        ] })
      ] })
      ] })
    ] }),
  ] });
};
export {
  Settings
};
