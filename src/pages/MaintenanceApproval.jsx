import { jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, ArrowLeft, Wrench } from "lucide-react";
import { api } from "../services/api.js";
import { StatusBadge } from "../components/StatusBadge.jsx";

const MaintenanceApproval = ({ ticketId, approvalToken, onNavigate }) => {
  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const loadTicket = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = approvalToken
        ? await api.getMaintenanceTicketApprovalByLink(ticketId, approvalToken)
        : await api.getMaintenanceTicketApproval(ticketId);
      setTicket(result.ticket);
    } catch (err) {
      setError(err.message || "Unable to load this maintenance ticket.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTicket();
  }, [ticketId]);

  const decide = async (decision) => {
    if (decision === "Rejected" && !comments.trim()) {
      setError("Please enter a reason before rejecting this ticket.");
      return;
    }
    setActionLoading(true);
    setError(null);
    try {
      if (approvalToken) {
        await api.reviewMaintenanceTicketApprovalByLink(ticketId, {
          token: approvalToken,
          decision,
          comments: comments.trim() || null
        });
        setTicket((current) => ({ ...current, approval_status: decision, approval_comments: comments.trim() || null }));
      } else {
        await api.reviewMaintenanceTicketApproval(ticketId, {
          decision,
          comments: comments.trim() || null
        });
        await loadTicket();
      }
      setNotice(`Ticket ${decision.toLowerCase()} successfully.`);
    } catch (err) {
      setError(err.message || "Unable to submit your decision.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return /* @__PURE__ */ jsx("div", { className: "p-8 text-center text-sm text-slate-500", children: "Loading maintenance ticket..." });
  }
  if (!ticket) {
    return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-3xl mx-auto space-y-4", children: [
      /* @__PURE__ */ jsx("div", { className: "p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700", children: error || "Ticket not found." }),
      /* @__PURE__ */ jsx("button", { onClick: () => onNavigate("/maintenance"), className: "text-sm text-indigo-600 hover:underline", children: "Back to Maintenance" })
    ] });
  }

  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-4xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("button", { onClick: () => onNavigate("/maintenance"), className: "inline-flex items-center gap-2 text-sm text-slate-600 hover:text-indigo-600", children: [
      /* @__PURE__ */ jsx(ArrowLeft, { className: "w-4 h-4" }),
      "Back to Maintenance"
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-4 pb-3 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold text-slate-900", children: "Maintenance Ticket Approval" }),
        /* @__PURE__ */ jsxs("p", { className: "text-sm text-slate-500 mt-1", children: ["Ticket ", ticket.ticket_number] })
      ] }),
      /* @__PURE__ */ jsx(StatusBadge, { status: ticket.approval_status === "Pending" ? "Pending Approval" : ticket.approval_status, size: "sm" })
    ] }),
    notice && /* @__PURE__ */ jsx("div", { className: "p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800", children: notice }),
    error && /* @__PURE__ */ jsx("div", { className: "p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700", children: error }),
    /* @__PURE__ */ jsxs("section", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 pb-3 border-b border-slate-100", children: [
        /* @__PURE__ */ jsx(Wrench, { className: "w-4 h-4 text-amber-600" }),
        /* @__PURE__ */ jsx("h2", { className: "text-sm font-bold text-slate-900", children: "Ticket Details" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm", children: [
        /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Asset" }), /* @__PURE__ */ jsxs("p", { className: "font-semibold text-slate-900", children: [ticket.asset_number, " — ", ticket.asset_name] })] }),
        /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Category / Model" }), /* @__PURE__ */ jsxs("p", { className: "font-semibold text-slate-900", children: [ticket.category_name, " · ", ticket.brand || "", " ", ticket.model || ""] })] }),
        /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Serial Number" }), /* @__PURE__ */ jsx("p", { className: "font-semibold text-slate-900", children: ticket.serial_number || "Not recorded" })] }),
        /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Reported By / Date" }), /* @__PURE__ */ jsxs("p", { className: "font-semibold text-slate-900", children: [ticket.reported_by_name || "Portal user", " · ", ticket.reported_date] })] }),
        /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Priority / Ticket Status" }), /* @__PURE__ */ jsxs("p", { className: "font-semibold text-slate-900", children: [ticket.priority, " · ", ticket.status] })] }),
        /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Technician" }), /* @__PURE__ */ jsx("p", { className: "font-semibold text-slate-900", children: ticket.assigned_technician_name || "Unassigned" })] }),
        /* @__PURE__ */ jsxs("div", { className: "sm:col-span-2", children: [/* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Problem Description" }), /* @__PURE__ */ jsx("p", { className: "mt-1 whitespace-pre-wrap text-slate-800", children: ticket.problem_description })] }),
        ticket.spare_parts && /* @__PURE__ */ jsxs("div", { className: "sm:col-span-2", children: [/* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Required Parts" }), /* @__PURE__ */ jsx("p", { className: "mt-1 text-slate-800", children: ticket.spare_parts })] })
      ] })
    ] }),
    ticket.approval_status === "Pending" ? /* @__PURE__ */ jsxs("section", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3", children: [
      /* @__PURE__ */ jsx("label", { className: "block text-sm font-semibold text-slate-800", children: "Approver Comments (required for rejection)" }),
      /* @__PURE__ */ jsx("textarea", { rows: 3, maxLength: 2000, value: comments, onChange: (event) => setComments(event.target.value), className: "w-full p-3 text-sm border border-slate-300 rounded-lg text-slate-900", placeholder: "Add a reason or notes..." }),
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap justify-end gap-2", children: [
        /* @__PURE__ */ jsxs("button", { disabled: actionLoading, onClick: () => decide("Rejected"), className: "inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg disabled:opacity-50", children: [/* @__PURE__ */ jsx(XCircle, { className: "w-4 h-4" }), actionLoading ? "Submitting..." : "Reject"] }),
        /* @__PURE__ */ jsxs("button", { disabled: actionLoading, onClick: () => decide("Approved"), className: "inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-50", children: [/* @__PURE__ */ jsx(CheckCircle2, { className: "w-4 h-4" }), actionLoading ? "Submitting..." : "Approve"] })
      ] })
    ] }) : /* @__PURE__ */ jsxs("section", { className: "bg-slate-50 p-5 rounded-xl border border-slate-200", children: [
      /* @__PURE__ */ jsx("h2", { className: "text-sm font-bold text-slate-900", children: `Ticket ${ticket.approval_status.toLowerCase()}` }),
      ticket.approval_comments && /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm text-slate-700 whitespace-pre-wrap", children: ticket.approval_comments })
    ] })
  ] });
};

export { MaintenanceApproval };
