import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import {
  FileText,
  Plus,
  CheckCircle,
  XCircle,
  Check
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
import { StatusBadge } from "../components/StatusBadge.jsx";
const Requests = ({ onNavigate }) => {
  const { user, selectedPlant } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [availabilitySummary, setAvailabilitySummary] = useState(null);
  const [plants, setPlants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(null);
  const [showAllocateModal, setShowAllocateModal] = useState(null);
  const [matchingAssets, setMatchingAssets] = useState([]);
  const [selectedAssetId, setSelectedAssetId] = useState("");
  const [handoverRemarks, setHandoverRemarks] = useState("");
  const [reviewDecision, setReviewDecision] = useState("Approve");
  const [rejectionRemarks, setRejectionRemarks] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [formPlantId, setFormPlantId] = useState("");
  const [formCategoryId, setFormCategoryId] = useState("");
  const [formPurpose, setFormPurpose] = useState("");
  const [formPriority, setFormPriority] = useState("Medium");
  const [formRequiredDate, setFormRequiredDate] = useState(
    new Date(Date.now() + 7 * 864e5).toISOString().split("T")[0]
  );
  const [formSpecs, setFormSpecs] = useState("");
  const [formLocation, setFormLocation] = useState("");
  const [formEmployeeId, setFormEmployeeId] = useState("");
  const loadRequests = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedPlant !== "all") params.plant_id = selectedPlant;
      if (statusFilter !== "all") params.status = statusFilter;
      if (priorityFilter !== "all") params.priority = priorityFilter;
      const [reqRes, sumRes] = await Promise.all([
        api.getRequests(params),
        api.getAvailabilitySummary(selectedPlant !== "all" ? selectedPlant : void 0)
      ]);
      setRequests(reqRes.requests || []);
      setAvailabilitySummary(sumRes.summary);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  const loadMetadata = async () => {
    try {
      const [pRes, cRes, dRes, eRes] = await Promise.all([
        api.getPlants(),
        api.getCategories(),
        api.getDepartments(),
        api.getEmployees()
      ]);
      setPlants(pRes.plants || []);
      setCategories(cRes.categories || []);
      setDepartments(dRes.departments || []);
      setEmployees(eRes.employees || []);
      if (pRes.plants?.length > 0) setFormPlantId(user?.plant_id || pRes.plants[0].id);
      if (cRes.categories?.length > 0) setFormCategoryId(cRes.categories[0].id);
    } catch (err) {
      console.error(err);
    }
  };
  useEffect(() => {
    loadMetadata();
  }, []);
  useEffect(() => {
    loadRequests();
  }, [statusFilter, priorityFilter, selectedPlant]);
  const handleCreateRequest = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setActionError(null);
    try {
      await api.createRequest({
        plant_id: formPlantId,
        category_id: formCategoryId,
        purpose: formPurpose,
        priority: formPriority,
        required_date: formRequiredDate,
        specifications: formSpecs || null,
        required_location: formLocation || null,
        employee_id: formEmployeeId || null
      });
      setShowCreateModal(false);
      setFormPurpose("");
      setFormSpecs("");
      loadRequests();
    } catch (err) {
      setActionError(err.message || "Failed to submit request");
    } finally {
      setActionLoading(false);
    }
  };
  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!showReviewModal) return;
    setActionLoading(true);
    setActionError(null);
    try {
      await api.reviewRequest(showReviewModal.id, {
        decision: reviewDecision,
        rejection_remarks: rejectionRemarks
      });
      setShowReviewModal(null);
      setRejectionRemarks("");
      loadRequests();
    } catch (err) {
      setActionError(err.message || "Review action failed");
    } finally {
      setActionLoading(false);
    }
  };
  const openAllocateModal = async (req) => {
    setShowAllocateModal(req);
    setSelectedAssetId("");
    setHandoverRemarks(`Handed over for request ${req.request_number}`);
    try {
      const res = await api.getMatchingAssets(req.id);
      setMatchingAssets(res.assets || []);
      if (res.assets?.length > 0) {
        setSelectedAssetId(res.assets[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };
  const handleAllocateSubmit = async (e) => {
    e.preventDefault();
    if (!showAllocateModal || !selectedAssetId) return;
    setActionLoading(true);
    setActionError(null);
    try {
      await api.allocateRequest(showAllocateModal.id, {
        asset_id: selectedAssetId,
        handover_remarks: handoverRemarks
      });
      setShowAllocateModal(null);
      loadRequests();
    } catch (err) {
      setActionError(err.message || "Failed to allocate asset");
    } finally {
      setActionLoading(false);
    }
  };
  const canApprove = user?.role === "Super Admin" || user?.role === "IT Administrator" || user?.role === "IT Manager";
  const canAllocate = user?.role === "Super Admin" || user?.role === "IT Administrator" || user?.role === "IT Engineer" || user?.role === "Store Manager";
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Asset Requests & Allocation Portal" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Submit equipment requisitions, review approvals, verify availability, and execute physical handovers." })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: () => setShowCreateModal(true),
          className: "inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors cursor-pointer",
          children: [
            /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
            /* @__PURE__ */ jsx("span", { children: "New Requisition" })
          ]
        }
      )
    ] }),
    availabilitySummary && /* @__PURE__ */ jsxs("div", { className: "bg-slate-900 text-white rounded-xl p-4 shadow-sm grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 uppercase tracking-wider block font-medium", children: "Total Inventory" }),
        /* @__PURE__ */ jsx("span", { className: "text-lg font-bold font-mono tabular-nums", children: availabilitySummary.total })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("span", { className: "text-[10px] text-emerald-400 uppercase tracking-wider block font-medium", children: "Available to Deploy" }),
        /* @__PURE__ */ jsx("span", { className: "text-lg font-bold font-mono text-emerald-400 tabular-nums", children: availabilitySummary.available })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("span", { className: "text-[10px] text-blue-400 uppercase tracking-wider block font-medium", children: "Assigned" }),
        /* @__PURE__ */ jsx("span", { className: "text-lg font-bold font-mono text-blue-400 tabular-nums", children: availabilitySummary.assigned })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("span", { className: "text-[10px] text-purple-400 uppercase tracking-wider block font-medium", children: "Reserved" }),
        /* @__PURE__ */ jsx("span", { className: "text-lg font-bold font-mono text-purple-400 tabular-nums", children: availabilitySummary.reserved })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("span", { className: "text-[10px] text-amber-400 uppercase tracking-wider block font-medium", children: "In Maintenance" }),
        /* @__PURE__ */ jsx("span", { className: "text-lg font-bold font-mono text-amber-400 tabular-nums", children: availabilitySummary.under_maintenance })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("span", { className: "text-[10px] text-rose-400 uppercase tracking-wider block font-medium", children: "Damaged" }),
        /* @__PURE__ */ jsx("span", { className: "text-lg font-bold font-mono text-rose-400 tabular-nums", children: availabilitySummary.damaged })
      ] })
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
                /* @__PURE__ */ jsx("option", { value: "Requested", children: "Requested (New)" }),
                /* @__PURE__ */ jsx("option", { value: "Approved", children: "Approved (Awaiting Handover)" }),
                /* @__PURE__ */ jsx("option", { value: "Completed", children: "Allocated & Completed" }),
                /* @__PURE__ */ jsx("option", { value: "Rejected", children: "Rejected" })
              ]
            }
          )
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
                /* @__PURE__ */ jsx("option", { value: "Urgent", children: "Urgent" }),
                /* @__PURE__ */ jsx("option", { value: "High", children: "High" }),
                /* @__PURE__ */ jsx("option", { value: "Medium", children: "Medium" }),
                /* @__PURE__ */ jsx("option", { value: "Low", children: "Low" })
              ]
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("span", { className: "text-slate-500 font-medium", children: [
        "Showing ",
        /* @__PURE__ */ jsx("strong", { className: "text-slate-900 font-mono", children: requests.length }),
        " requisition orders"
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs border-collapse", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Request No" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Requester & Plant" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Asset Category" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Purpose & Specifications" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Required Date" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Priority" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Status" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Actions" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: loading ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsxs("td", { colSpan: 8, className: "py-12 text-center text-slate-400", children: [
        /* @__PURE__ */ jsx("div", { className: "w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" }),
        /* @__PURE__ */ jsx("span", { children: "Loading asset requisition ledger..." })
      ] }) }) : requests.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsxs("td", { colSpan: 8, className: "py-12 text-center text-slate-400", children: [
        /* @__PURE__ */ jsx(FileText, { className: "w-8 h-8 text-slate-300 mx-auto mb-2" }),
        /* @__PURE__ */ jsx("p", { className: "font-semibold text-slate-700", children: "No requests match criteria" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-400 mt-1", children: "Submit a new request or adjust filters." })
      ] }) }) : requests.map((req) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/80 transition-colors", children: [
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono font-bold text-indigo-600", children: req.request_number }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
          /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 block", children: req.requester_name }),
          /* @__PURE__ */ jsx("span", { className: "text-[11px] text-slate-400 block", children: req.plant_name })
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-medium text-slate-800", children: req.category_name }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 max-w-xs", children: [
          /* @__PURE__ */ jsx("span", { className: "text-slate-900 font-medium block truncate", children: req.purpose }),
          req.specifications && /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-500 block truncate mt-0.5", children: [
            "Specs: ",
            req.specifications
          ] })
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono text-slate-600", children: req.required_date }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx("span", { className: `px-2 py-0.5 rounded text-[10px] font-bold ${req.priority === "Urgent" ? "bg-rose-50 text-rose-700 border border-rose-200" : req.priority === "High" ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-slate-100 text-slate-700"}`, children: req.priority }) }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
          /* @__PURE__ */ jsx(StatusBadge, { status: req.status, size: "sm" }),
          req.rejection_remarks && /* @__PURE__ */ jsxs("span", { className: "block text-[10px] text-rose-600 mt-0.5 truncate max-w-xs", title: req.rejection_remarks, children: [
            "Reason: ",
            req.rejection_remarks
          ] })
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-right", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-end gap-1.5", children: [
          canApprove && (req.status === "Requested" || req.status === "Under Review") && /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => setShowReviewModal(req),
              className: "px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100/80 rounded-md transition-colors",
              children: "Review"
            }
          ),
          canAllocate && req.status === "Approved" && /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => openAllocateModal(req),
              className: "px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md shadow-xs transition-colors",
              children: "Handover & Allocate"
            }
          ),
          req.status === "Completed" && /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-emerald-700 font-semibold flex items-center gap-1", children: [
            /* @__PURE__ */ jsx(Check, { className: "w-3.5 h-3.5" }),
            /* @__PURE__ */ jsx("span", { children: "Fulfilled" })
          ] })
        ] }) })
      ] }, req.id)) })
    ] }) }),
    showReviewModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-md border border-slate-200", children: [
      /* @__PURE__ */ jsxs("h3", { className: "text-base font-bold text-slate-900", children: [
        "Review Request ",
        showReviewModal.request_number
      ] }),
      /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-0.5", children: [
        "Requisition for ",
        /* @__PURE__ */ jsx("strong", { children: showReviewModal.category_name }),
        " submitted by ",
        showReviewModal.requester_name,
        "."
      ] }),
      actionError && /* @__PURE__ */ jsx("div", { className: "mt-3 p-2.5 rounded bg-rose-50 border border-rose-200 text-xs text-rose-700", children: actionError }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleReviewSubmit, className: "mt-4 space-y-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-2", children: "Review Decision" }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
            /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                onClick: () => setReviewDecision("Approve"),
                className: `p-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${reviewDecision === "Approve" ? "bg-emerald-50 border-emerald-500 text-emerald-700 shadow-xs" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"}`,
                children: [
                  /* @__PURE__ */ jsx(CheckCircle, { className: "w-4 h-4 text-emerald-600" }),
                  /* @__PURE__ */ jsx("span", { children: "Approve Request" })
                ]
              }
            ),
            /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                onClick: () => setReviewDecision("Reject"),
                className: `p-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${reviewDecision === "Reject" ? "bg-rose-50 border-rose-500 text-rose-700 shadow-xs" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"}`,
                children: [
                  /* @__PURE__ */ jsx(XCircle, { className: "w-4 h-4 text-rose-600" }),
                  /* @__PURE__ */ jsx("span", { children: "Reject Request" })
                ]
              }
            )
          ] })
        ] }),
        reviewDecision === "Reject" && /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-rose-700 mb-1", children: "Rejection Reason *" }),
          /* @__PURE__ */ jsx(
            "textarea",
            {
              required: true,
              rows: 2,
              value: rejectionRemarks,
              onChange: (e) => setRejectionRemarks(e.target.value),
              placeholder: "Provide specific reason for rejection...",
              className: "w-full p-2 text-xs border border-rose-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 flex items-center justify-end gap-2 border-t border-slate-100", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowReviewModal(null),
              className: "px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: actionLoading,
              className: `px-4 py-2 text-xs font-semibold text-white rounded-lg shadow-xs ${reviewDecision === "Approve" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"}`,
              children: actionLoading ? "Recording..." : `Confirm ${reviewDecision}`
            }
          )
        ] })
      ] })
    ] }) }),
    showAllocateModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg border border-slate-200", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Physical Handover & Allocation" }),
      /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-0.5", children: [
        "Fulfilling requisition ",
        /* @__PURE__ */ jsx("strong", { children: showAllocateModal.request_number }),
        " for ",
        showAllocateModal.requester_name,
        "."
      ] }),
      actionError && /* @__PURE__ */ jsx("div", { className: "mt-3 p-2.5 rounded bg-rose-50 border border-rose-200 text-xs text-rose-700", children: actionError }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleAllocateSubmit, className: "mt-4 space-y-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsxs("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: [
            "Select Available Asset (",
            matchingAssets.length,
            " matching in ",
            showAllocateModal.plant_name,
            ")"
          ] }),
          matchingAssets.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800", children: [
            "No matching Available ",
            showAllocateModal.category_name,
            " units in ",
            showAllocateModal.plant_name,
            ". You may need to receive procurement stock."
          ] }) : /* @__PURE__ */ jsx("div", { className: "space-y-1.5 max-h-48 overflow-y-auto border border-slate-200 rounded-lg p-1.5", children: matchingAssets.map((ast) => /* @__PURE__ */ jsxs(
            "label",
            {
              className: `flex items-center justify-between p-2 rounded-md border text-xs cursor-pointer transition-colors ${selectedAssetId === ast.id ? "bg-indigo-50 border-indigo-400 font-semibold" : "hover:bg-slate-50 border-transparent"}`,
              children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsx(
                    "input",
                    {
                      type: "radio",
                      name: "allocatedAsset",
                      value: ast.id,
                      checked: selectedAssetId === ast.id,
                      onChange: () => setSelectedAssetId(ast.id),
                      className: "text-indigo-600"
                    }
                  ),
                  /* @__PURE__ */ jsxs("div", { children: [
                    /* @__PURE__ */ jsx("span", { className: "font-mono text-indigo-700", children: ast.asset_number }),
                    /* @__PURE__ */ jsxs("span", { className: "text-slate-800 ml-2", children: [
                      ast.brand,
                      " ",
                      ast.model
                    ] })
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-500 font-mono", children: [
                  "SN: ",
                  ast.serial_number
                ] })
              ]
            },
            ast.id
          )) })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Handover Notes" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: handoverRemarks,
              onChange: (e) => setHandoverRemarks(e.target.value),
              placeholder: "e.g. Issued with laptop bag, charger, and HDMI adapter",
              className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 flex items-center justify-end gap-2 border-t border-slate-100", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowAllocateModal(null),
              className: "px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: actionLoading || !selectedAssetId,
              className: "px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs disabled:opacity-50",
              children: actionLoading ? "Assigning..." : "Confirm Handover & Allocate"
            }
          )
        ] })
      ] })
    ] }) }),
    showCreateModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg border border-slate-200", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Submit Asset Requisition" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Create an IT or Infrastructure hardware requisition ticket." }),
      actionError && /* @__PURE__ */ jsx("div", { className: "mt-3 p-2.5 rounded bg-rose-50 border border-rose-200 text-xs text-rose-700", children: actionError }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleCreateRequest, className: "mt-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Plant Location *" }),
            /* @__PURE__ */ jsx(
              "select",
              {
                required: true,
                value: formPlantId,
                onChange: (e) => setFormPlantId(e.target.value),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
                children: plants.map((p) => /* @__PURE__ */ jsx("option", { value: p.id, children: p.name }, p.id))
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Asset Category *" }),
            /* @__PURE__ */ jsx(
              "select",
              {
                required: true,
                value: formCategoryId,
                onChange: (e) => setFormCategoryId(e.target.value),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
                children: categories.map((c) => /* @__PURE__ */ jsx("option", { value: c.id, children: c.name }, c.id))
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Business Purpose / Justification *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              value: formPurpose,
              onChange: (e) => setFormPurpose(e.target.value),
              placeholder: "e.g. New embedded firmware development bench",
              className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Priority" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: formPriority,
                onChange: (e) => setFormPriority(e.target.value),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "Low", children: "Low" }),
                  /* @__PURE__ */ jsx("option", { value: "Medium", children: "Medium" }),
                  /* @__PURE__ */ jsx("option", { value: "High", children: "High" }),
                  /* @__PURE__ */ jsx("option", { value: "Urgent", children: "Urgent" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Required By Date" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "date",
                required: true,
                value: formRequiredDate,
                onChange: (e) => setFormRequiredDate(e.target.value),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Required Specifications" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: formSpecs,
              onChange: (e) => setFormSpecs(e.target.value),
              placeholder: "Describe any technical requirements for this asset",
              className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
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
              className: "px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs",
              children: actionLoading ? "Submitting..." : "Submit Requisition"
            }
          )
        ] })
      ] })
    ] }) })
  ] });
};
export {
  Requests
};
