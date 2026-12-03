import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import {
  Wrench,
  Plus,
  Search
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
import { StatusBadge } from "../components/StatusBadge.jsx";
const activeTicketStatuses = new Set(["Open", "In Progress", "Waiting for Parts", "Waiting for Vendor"]);
const Maintenance = ({ onNavigate, initialStatusFilter = "all" }) => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [approvalFilter, setApprovalFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(null);
  const [assets, setAssets] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [createAssetId, setCreateAssetId] = useState("");
  const [createDesc, setCreateDesc] = useState("");
  const [createPriority, setCreatePriority] = useState("Medium");
  const [createTechnician, setCreateTechnician] = useState("");
  const [createVendorId, setCreateVendorId] = useState("");
  const [createParts, setCreateParts] = useState("");
  const [updateStatus, setUpdateStatus] = useState("In Progress");
  const [updateTechnician, setUpdateTechnician] = useState("");
  const [updateVendorId, setUpdateVendorId] = useState("");
  const [updateCost, setUpdateCost] = useState(0);
  const [updateParts, setUpdateParts] = useState("");
  const [updateNotes, setUpdateNotes] = useState("");
  const [updateCondition, setUpdateCondition] = useState("Good");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState(null);
  const loadTickets = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== "all" && statusFilter !== "active") params.status = statusFilter;
      if (approvalFilter !== "all") params.approval_status = approvalFilter;
      if (priorityFilter !== "all") params.priority = priorityFilter;
      const res = await api.getMaintenanceTickets(params);
      setTickets(res.tickets || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  const loadMetadata = async () => {
    try {
      const [astRes, venRes] = await Promise.all([
        api.getAssets({ limit: "100" }),
        api.getVendors()
      ]);
      setAssets(astRes.assets || []);
      setVendors(venRes.vendors || []);
      if (astRes.assets?.length > 0) setCreateAssetId(astRes.assets[0].id);
    } catch (err) {
      console.error(err);
    }
  };
  useEffect(() => {
    loadTickets();
    loadMetadata();
  }, [statusFilter, approvalFilter, priorityFilter]);
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!createAssetId || !createDesc) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const result = await api.createMaintenanceTicket({
        asset_id: createAssetId,
        problem_description: createDesc,
        priority: createPriority,
        assigned_technician_name: createTechnician || null,
        vendor_id: createVendorId || null,
        spare_parts: createParts || null
      });
      if (!result.approver_email_sent) {
        alert(result.email_message || "Ticket created, but the approval email could not be sent.");
      }
      setShowCreateModal(false);
      setCreateDesc("");
      setCreateParts("");
      loadTickets();
    } catch (err) {
      setActionError(err.message || "Failed to create maintenance ticket");
    } finally {
      setActionLoading(false);
    }
  };
  const openUpdateModal = (tkt) => {
    setShowUpdateModal(tkt);
    setUpdateStatus(tkt.status);
    setUpdateTechnician(tkt.assigned_technician_name || "");
    setUpdateVendorId(tkt.vendor_id || "");
    setUpdateCost(tkt.repair_cost || 0);
    setUpdateParts(tkt.spare_parts || "");
    setUpdateNotes(tkt.resolution_notes || "");
  };
  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    if (!showUpdateModal) return;
    setActionLoading(true);
    setActionError(null);
    try {
      await api.updateMaintenanceTicket(showUpdateModal.id, {
        status: updateStatus,
        assigned_technician_name: updateTechnician,
        vendor_id: updateVendorId || null,
        repair_cost: updateCost,
        spare_parts: updateParts,
        resolution_notes: updateNotes,
        return_condition: updateCondition
      });
      setShowUpdateModal(null);
      loadTickets();
    } catch (err) {
      setActionError(err.message || "Failed to update ticket");
    } finally {
      setActionLoading(false);
    }
  };
  const filtered = tickets.filter((tkt) => {
    if (statusFilter === "active" && !activeTicketStatuses.has(tkt.status)) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return tkt.ticket_number.toLowerCase().includes(q) || tkt.asset_number?.toLowerCase().includes(q) || tkt.problem_description.toLowerCase().includes(q) || tkt.assigned_technician_name?.toLowerCase().includes(q);
  });
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Maintenance & Repair Management" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Diagnostic ticketing, technician dispatching, OEM vendor repairs, and component expenditure tracking." })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: () => setShowCreateModal(true),
          className: "inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-xs transition-colors cursor-pointer",
          children: [
            /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
            /* @__PURE__ */ jsx("span", { children: "Log Maintenance Ticket" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-700", children: "Status:" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: statusFilter,
              onChange: (e) => setStatusFilter(e.target.value),
              className: "px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-slate-700",
              children: [
                /* @__PURE__ */ jsx("option", { value: "all", children: "All Statuses" }),
                /* @__PURE__ */ jsx("option", { value: "active", children: "Under Maintenance (Active Tickets)" }),
                /* @__PURE__ */ jsx("option", { value: "Open", children: "Open" }),
                /* @__PURE__ */ jsx("option", { value: "In Progress", children: "In Progress" }),
                /* @__PURE__ */ jsx("option", { value: "Waiting for Parts", children: "Waiting for Parts" }),
                /* @__PURE__ */ jsx("option", { value: "Resolved", children: "Resolved" }),
                /* @__PURE__ */ jsx("option", { value: "Closed", children: "Closed" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-700", children: "Approval:" }),
          /* @__PURE__ */ jsxs("select", {
            value: approvalFilter,
            onChange: (e) => setApprovalFilter(e.target.value),
            className: "px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-slate-700",
            children: [
              /* @__PURE__ */ jsx("option", { value: "all", children: "All Approvals" }),
              /* @__PURE__ */ jsx("option", { value: "Pending", children: "Pending Approval" }),
              /* @__PURE__ */ jsx("option", { value: "Approved", children: "Approved" }),
              /* @__PURE__ */ jsx("option", { value: "Rejected", children: "Rejected" })
            ]
          })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-700", children: "Priority:" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: priorityFilter,
              onChange: (e) => setPriorityFilter(e.target.value),
              className: "px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-slate-700",
              children: [
                /* @__PURE__ */ jsx("option", { value: "all", children: "All Priorities" }),
                /* @__PURE__ */ jsx("option", { value: "Critical", children: "Critical" }),
                /* @__PURE__ */ jsx("option", { value: "High", children: "High" }),
                /* @__PURE__ */ jsx("option", { value: "Medium", children: "Medium" }),
                /* @__PURE__ */ jsx("option", { value: "Low", children: "Low" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "relative w-64", children: [
          /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: search,
              onChange: (e) => setSearch(e.target.value),
              placeholder: "Search ticket, asset, or issue...",
              className: "w-full pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("span", { className: "text-slate-500", children: [
        "Showing ",
        /* @__PURE__ */ jsx("strong", { className: "text-slate-900 font-mono", children: filtered.length }),
        " repair tickets"
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs border-collapse", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Ticket No" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Asset Number" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Issue Description" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Priority" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Technician / Vendor" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Reported Date" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Repair Cost" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Status" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Approval" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Actions" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: loading ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsxs("td", { colSpan: 10, className: "py-12 text-center text-slate-400", children: [
        /* @__PURE__ */ jsx("div", { className: "w-5 h-5 border-2 border-amber-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" }),
        /* @__PURE__ */ jsx("span", { children: "Loading maintenance records..." })
      ] }) }) : filtered.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsxs("td", { colSpan: 10, className: "py-12 text-center text-slate-400", children: [
        /* @__PURE__ */ jsx(Wrench, { className: "w-8 h-8 text-slate-300 mx-auto mb-2" }),
        /* @__PURE__ */ jsx("p", { className: "font-semibold text-slate-700", children: "No maintenance tickets found" })
      ] }) }) : filtered.map((tkt) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/80 transition-colors", children: [
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono font-bold text-amber-700", children: tkt.ticket_number }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => onNavigate(`/inventory/${tkt.asset_id}`),
              className: "font-mono font-bold text-indigo-600 hover:underline block",
              children: tkt.asset_number
            }
          ),
          /* @__PURE__ */ jsx("span", { className: "text-[11px] text-slate-500 block truncate", children: tkt.asset_name })
        ] }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 max-w-xs", children: [
          /* @__PURE__ */ jsx("span", { className: "font-medium text-slate-900 block truncate", children: tkt.problem_description }),
          tkt.spare_parts && /* @__PURE__ */ jsxs("span", { className: "text-[10px] text-slate-500 block truncate mt-0.5", children: [
            "Parts: ",
            tkt.spare_parts
          ] })
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx("span", { className: `px-2 py-0.5 rounded text-[10px] font-bold ${tkt.priority === "Critical" ? "bg-rose-50 text-rose-700 border border-rose-200" : tkt.priority === "High" ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-slate-100 text-slate-700"}`, children: tkt.priority }) }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 text-slate-700", children: [
          /* @__PURE__ */ jsx("span", { className: "font-medium block", children: tkt.assigned_technician_name || "Unassigned" }),
          /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 block", children: tkt.vendor_name || "In-House Service" })
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono text-slate-600", children: tkt.reported_date }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 font-mono font-bold text-slate-900", children: [
          "\u20B9",
          Number(tkt.repair_cost || 0).toLocaleString("en-IN")
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx(StatusBadge, { status: tkt.status, size: "sm" }) }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
          /* @__PURE__ */ jsx(StatusBadge, { status: tkt.approval_status === "Pending" ? "Pending Approval" : tkt.approval_status, size: "sm" }),
          tkt.approval_status === "Pending" && tkt.approval_approver_user_id === user?.id && user?.role !== "IT Supporter" && /* @__PURE__ */ jsx("button", { onClick: () => onNavigate(`/maintenance/approval/${tkt.id}`), className: "block text-[10px] font-semibold text-indigo-600 hover:underline", children: "Review" }),
          tkt.approval_comments && /* @__PURE__ */ jsx("p", { className: "max-w-48 text-[10px] text-slate-500 truncate", title: tkt.approval_comments, children: tkt.approval_comments })
        ] }) }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-right", children: user?.role === "Admin" && /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => openUpdateModal(tkt),
            className: "px-2.5 py-1 text-xs font-semibold text-amber-800 hover:text-amber-900 bg-amber-50 hover:bg-amber-100/80 rounded-md transition-colors",
            children: "Update"
          }
        ) })
      ] }, tkt.id)) })
    ] }) }),
    showCreateModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg border border-slate-200", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Log Maintenance Ticket" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: 'Asset status will be marked "Under Maintenance" until resolved.' }),
      actionError && /* @__PURE__ */ jsx("div", { className: "mt-3 p-2.5 rounded bg-rose-50 border border-rose-200 text-xs text-rose-700", children: actionError }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleCreateSubmit, className: "mt-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Select Asset *" }),
          /* @__PURE__ */ jsx(
            "select",
            {
              required: true,
              value: createAssetId,
              onChange: (e) => setCreateAssetId(e.target.value),
              className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
              children: assets.map((ast) => /* @__PURE__ */ jsxs("option", { value: ast.id, children: [
                ast.asset_number,
                " \u2014 ",
                ast.brand,
                " ",
                ast.model,
                " (",
                ast.plant_name,
                ")"
              ] }, ast.id))
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Issue Description *" }),
          /* @__PURE__ */ jsx(
            "textarea",
            {
              required: true,
              rows: 3,
              value: createDesc,
              onChange: (e) => setCreateDesc(e.target.value),
              placeholder: "Describe failure symptoms, error codes, physical damages...",
              className: "w-full p-2 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Priority" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: createPriority,
                onChange: (e) => setCreatePriority(e.target.value),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "Low", children: "Low" }),
                  /* @__PURE__ */ jsx("option", { value: "Medium", children: "Medium" }),
                  /* @__PURE__ */ jsx("option", { value: "High", children: "High" }),
                  /* @__PURE__ */ jsx("option", { value: "Critical", children: "Critical" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Assigned Technician" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: createTechnician,
                onChange: (e) => setCreateTechnician(e.target.value),
                placeholder: "e.g. Ramesh Verma",
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Service Vendor" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: createVendorId,
                onChange: (e) => setCreateVendorId(e.target.value),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "", children: "In-House Repair" }),
                  vendors.map((v) => /* @__PURE__ */ jsx("option", { value: v.id, children: v.name }, v.id))
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Required Spare Parts" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: createParts,
                onChange: (e) => setCreateParts(e.target.value),
                placeholder: "e.g. Heatsink, fan, battery",
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 flex items-center justify-end gap-2 border-t border-slate-100", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowCreateModal(false),
              className: "px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: actionLoading,
              className: "px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-xs",
              children: actionLoading ? "Creating..." : "Log Ticket"
            }
          )
        ] })
      ] })
    ] }) }),
    showUpdateModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg border border-slate-200", children: [
      /* @__PURE__ */ jsxs("h3", { className: "text-base font-bold text-slate-900", children: [
        "Update Ticket ",
        showUpdateModal.ticket_number
      ] }),
      /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-0.5", children: [
        "Asset: ",
        showUpdateModal.asset_number,
        " \u2014 ",
        showUpdateModal.asset_name
      ] }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleUpdateSubmit, className: "mt-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Ticket Status *" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: updateStatus,
                onChange: (e) => setUpdateStatus(e.target.value),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 font-semibold",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "Open", children: "Open" }),
                  /* @__PURE__ */ jsx("option", { value: "In Progress", children: "In Progress" }),
                  /* @__PURE__ */ jsx("option", { value: "Waiting for Parts", children: "Waiting for Parts" }),
                  /* @__PURE__ */ jsx("option", { value: "Waiting for Vendor", children: "Waiting for Vendor" }),
                  /* @__PURE__ */ jsx("option", { value: "Resolved", children: "Resolved (Restock Available)" }),
                  /* @__PURE__ */ jsx("option", { value: "Closed", children: "Closed" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Total Repair Cost (INR)" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "number",
                value: updateCost,
                onChange: (e) => setUpdateCost(Number(e.target.value)),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Technician" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: updateTechnician,
                onChange: (e) => setUpdateTechnician(e.target.value),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Parts Replaced" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: updateParts,
                onChange: (e) => setUpdateParts(e.target.value),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Resolution / Diagnostic Notes" }),
          /* @__PURE__ */ jsx(
            "textarea",
            {
              rows: 2,
              value: updateNotes,
              onChange: (e) => setUpdateNotes(e.target.value),
              placeholder: "Record fix details, stress test results...",
              className: "w-full p-2 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        (updateStatus === "Resolved" || updateStatus === "Closed") && /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Asset Condition on Return" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: updateCondition,
              onChange: (e) => setUpdateCondition(e.target.value),
              className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
              children: [
                /* @__PURE__ */ jsx("option", { value: "Good", children: "Good" }),
                /* @__PURE__ */ jsx("option", { value: "Fair", children: "Fair" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 flex items-center justify-end gap-2 border-t border-slate-100", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowUpdateModal(null),
              className: "px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: actionLoading,
              className: "px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-xs",
              children: actionLoading ? "Saving..." : "Save Ticket Updates"
            }
          )
        ] })
      ] })
    ] }) })
  ] });
};
export {
  Maintenance
};
