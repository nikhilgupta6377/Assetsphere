import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import {
  Search,
  Plus,
  AlertCircle,
  X,
  UserCheck
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext.jsx";
import { api } from "../../services/api.js";
const LicenseRequests = ({ onNavigate }) => {
  const { user, selectedPlant } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState([]);
  const [myAssets, setMyAssets] = useState([]);
  const [availableLicenses, setAvailableLicenses] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showAllocateModal, setShowAllocateModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [createForm, setCreateForm] = useState({
    software_name: "",
    category_id: "",
    purpose: "",
    asset_id: "",
    priority: "Medium",
    remarks: ""
  });
  const [reviewDecision, setReviewDecision] = useState("Approve");
  const [reviewRemarks, setReviewRemarks] = useState("");
  const [allocateLicenseId, setAllocateLicenseId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [reqRes, catRes, assetRes, licRes] = await Promise.all([
        api.getLicenseRequests({
          ...statusFilter !== "all" ? { status: statusFilter } : {},
          ...selectedPlant !== "all" ? { plant_id: selectedPlant } : {}
        }),
        api.getSoftwareCategories(),
        api.getAssets({ limit: "100" }),
        api.getLicenses()
      ]);
      setRequests(reqRes.requests || []);
      setCategories(catRes.categories || []);
      setMyAssets(assetRes.assets || []);
      setAvailableLicenses(licRes.licenses || []);
    } catch (err) {
      console.error("Failed to load license requests:", err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [selectedPlant, statusFilter]);
  const handleOpenCreate = () => {
    setCreateForm({
      software_name: "",
      category_id: categories[0]?.id || "",
      purpose: "",
      asset_id: "",
      priority: "Medium",
      remarks: ""
    });
    setFormError(null);
    setShowCreateModal(true);
  };
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await api.createLicenseRequest(createForm);
      setShowCreateModal(false);
      loadData();
    } catch (err) {
      setFormError(err.message || "Failed to submit request");
    } finally {
      setSubmitting(false);
    }
  };
  const handleOpenReview = (req) => {
    setSelectedRequest(req);
    setReviewDecision("Approve");
    setReviewRemarks("Approved for software deployment.");
    setShowReviewModal(true);
  };
  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRequest) return;
    setSubmitting(true);
    try {
      await api.reviewLicenseRequest(selectedRequest.id, {
        decision: reviewDecision,
        remarks: reviewRemarks,
        rejection_remarks: reviewRemarks
      });
      setShowReviewModal(false);
      loadData();
    } catch (err) {
      alert(err.message || "Operation failed");
    } finally {
      setSubmitting(false);
    }
  };
  const handleOpenAllocate = (req) => {
    setSelectedRequest(req);
    const matched = availableLicenses.find(
      (l) => l.software_name.toLowerCase().includes(req.software_name.toLowerCase()) && l.available_count > 0
    ) || availableLicenses.find((l) => l.available_count > 0);
    setAllocateLicenseId(matched?.id || "");
    setShowAllocateModal(true);
  };
  const handleAllocateSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRequest || !allocateLicenseId) return;
    setSubmitting(true);
    try {
      await api.allocateLicenseRequest(selectedRequest.id, {
        license_id: allocateLicenseId,
        remarks: `Allocated for Requisition ${selectedRequest.request_number}`
      });
      setShowAllocateModal(false);
      loadData();
    } catch (err) {
      alert(err.message || "Allocation failed");
    } finally {
      setSubmitting(false);
    }
  };
  const filtered = requests.filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return r.software_name.toLowerCase().includes(q) || r.request_number.toLowerCase().includes(q) || (r.employee_name || "").toLowerCase().includes(q) || (r.purpose || "").toLowerCase().includes(q);
  });
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Software License Requisition Portal" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Submit software requests, review business justifications, verify license inventory availability, and execute 1-click allocations." })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: handleOpenCreate,
          className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-colors self-start sm:self-auto",
          children: [
            /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
            "Request Software Access"
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs", children: [
      /* @__PURE__ */ jsx("div", { className: "flex items-center gap-2 flex-1 min-w-[240px] max-w-sm", children: /* @__PURE__ */ jsxs("div", { className: "relative w-full", children: [
        /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            value: search,
            onChange: (e) => setSearch(e.target.value),
            placeholder: "Search request ID, software name, requester...",
            className: "w-full pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          }
        )
      ] }) }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: statusFilter,
            onChange: (e) => setStatusFilter(e.target.value),
            className: "px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500",
            children: [
              /* @__PURE__ */ jsx("option", { value: "all", children: "All Request Statuses" }),
              /* @__PURE__ */ jsx("option", { value: "Requested", children: "Requested" }),
              /* @__PURE__ */ jsx("option", { value: "Approved", children: "Approved (Pending Allocation)" }),
              /* @__PURE__ */ jsx("option", { value: "Allocated", children: "Allocated" }),
              /* @__PURE__ */ jsx("option", { value: "Rejected", children: "Rejected" })
            ]
          }
        ),
        /* @__PURE__ */ jsxs("span", { className: "text-slate-500 text-[11px] ml-1", children: [
          "Showing ",
          /* @__PURE__ */ jsx("strong", { className: "text-slate-900 font-mono", children: filtered.length }),
          " requisitions"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-600", children: [
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Req ID" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Software Requested" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Requester / Employee" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Target Device" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Priority" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Date Submitted" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Status" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3 text-right", children: "Actions" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: loading ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 8, className: "py-8 text-center text-slate-400", children: "Loading requisitions..." }) }) : filtered.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 8, className: "py-8 text-center text-slate-400", children: "No software requisitions found." }) }) : filtered.map((req) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/60 transition-colors", children: [
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 font-mono font-bold text-indigo-700 whitespace-nowrap", children: req.request_number }),
        /* @__PURE__ */ jsxs("td", { className: "py-2.5 px-3", children: [
          /* @__PURE__ */ jsx("div", { className: "font-semibold text-slate-900", children: req.software_name }),
          /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 max-w-xs truncate", title: req.purpose, children: req.purpose })
        ] }),
        /* @__PURE__ */ jsxs("td", { className: "py-2.5 px-3", children: [
          /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 block", children: req.employee_name || req.requester_name }),
          /* @__PURE__ */ jsx("span", { className: "text-[11px] text-slate-500 font-mono", children: req.plant_name })
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 whitespace-nowrap", children: req.asset_number ? /* @__PURE__ */ jsx("span", { className: "font-mono text-slate-800", children: req.asset_number }) : /* @__PURE__ */ jsx("span", { className: "text-slate-400 italic", children: "User-bound" }) }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 whitespace-nowrap", children: /* @__PURE__ */ jsx("span", { className: `px-2 py-0.5 rounded text-[10px] font-bold ${req.priority === "Urgent" ? "bg-rose-100 text-rose-800" : req.priority === "High" ? "bg-orange-100 text-orange-800" : req.priority === "Medium" ? "bg-blue-100 text-blue-800" : "bg-slate-100 text-slate-700"}`, children: req.priority }) }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap", children: req.created_at?.split(" ")[0] }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 whitespace-nowrap", children: /* @__PURE__ */ jsx("span", { className: `px-2 py-0.5 rounded text-[10px] font-bold ${req.status === "Approved" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : req.status === "Allocated" ? "bg-blue-50 text-blue-700 border border-blue-200" : req.status === "Requested" ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-rose-50 text-rose-700 border border-rose-200"}`, children: req.status }) }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 text-right whitespace-nowrap", children: ["Super Admin", "IT Administrator", "IT Manager"].includes(user?.role || "") && /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-end gap-1.5", children: [
          req.status === "Requested" && /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => handleOpenReview(req),
              className: "px-2.5 py-1 text-[11px] rounded font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-2xs",
              children: "Review"
            }
          ),
          req.status === "Approved" && /* @__PURE__ */ jsxs(
            "button",
            {
              onClick: () => handleOpenAllocate(req),
              className: "px-2.5 py-1 text-[11px] rounded font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs flex items-center gap-1",
              children: [
                /* @__PURE__ */ jsx(UserCheck, { className: "w-3 h-3" }),
                "Allocate Seat"
              ]
            }
          )
        ] }) })
      ] }, req.id)) })
    ] }) }) }),
    showCreateModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 text-xs", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-3 border-b border-slate-100", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Request Software License" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Provide business justification for IT manager approval." })
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => setShowCreateModal(false),
            className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100",
            children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" })
          }
        )
      ] }),
      formError && /* @__PURE__ */ jsxs("div", { className: "mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2", children: [
        /* @__PURE__ */ jsx(AlertCircle, { className: "w-4 h-4 shrink-0" }),
        /* @__PURE__ */ jsx("span", { children: formError })
      ] }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleCreateSubmit, className: "mt-4 space-y-3.5", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Software Product Name *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              value: createForm.software_name,
              onChange: (e) => setCreateForm({ ...createForm, software_name: e.target.value }),
              placeholder: "e.g. Adobe Acrobat Pro DC, AutoCAD 2024, Visual Studio...",
              className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Software Category" }),
            /* @__PURE__ */ jsx(
              "select",
              {
                value: createForm.category_id,
                onChange: (e) => setCreateForm({ ...createForm, category_id: e.target.value }),
                className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white",
                children: categories.map((c) => /* @__PURE__ */ jsx("option", { value: c.id, children: c.name }, c.id))
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Priority Level" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: createForm.priority,
                onChange: (e) => setCreateForm({ ...createForm, priority: e.target.value }),
                className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "Low", children: "Low" }),
                  /* @__PURE__ */ jsx("option", { value: "Medium", children: "Medium" }),
                  /* @__PURE__ */ jsx("option", { value: "High", children: "High" }),
                  /* @__PURE__ */ jsx("option", { value: "Urgent", children: "Urgent" })
                ]
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Target IT Asset (Workstation/Laptop)" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: createForm.asset_id,
              onChange: (e) => setCreateForm({ ...createForm, asset_id: e.target.value }),
              className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white",
              children: [
                /* @__PURE__ */ jsx("option", { value: "", children: "None / User Cloud Account" }),
                myAssets.map((ast) => /* @__PURE__ */ jsxs("option", { value: ast.id, children: [
                  ast.asset_number,
                  " \u2014 ",
                  ast.name
                ] }, ast.id))
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Business Purpose & Project Justification *" }),
          /* @__PURE__ */ jsx(
            "textarea",
            {
              required: true,
              rows: 3,
              value: createForm.purpose,
              onChange: (e) => setCreateForm({ ...createForm, purpose: e.target.value }),
              placeholder: "Detail project requirements, clients, or engineering deliverables that necessitate this license...",
              className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-2 flex items-center justify-end gap-2", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowCreateModal(false),
              className: "px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: submitting,
              className: "px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold shadow-xs disabled:opacity-50",
              children: submitting ? "Submitting..." : "Submit Requisition"
            }
          )
        ] })
      ] })
    ] }) }),
    showReviewModal && selectedRequest && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 text-xs", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Review Software Requisition" }),
      /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-0.5", children: [
        selectedRequest.request_number,
        " \u2014 ",
        selectedRequest.software_name
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "bg-slate-50 p-3 rounded-xl border border-slate-200 mt-3 space-y-1.5", children: [
        /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 uppercase font-semibold", children: "Business Justification" }),
        /* @__PURE__ */ jsx("p", { className: "text-slate-800", children: selectedRequest.purpose })
      ] }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleReviewSubmit, className: "mt-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Managerial Decision" }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setReviewDecision("Approve"),
                className: `py-2 text-center rounded-lg font-bold border transition-all ${reviewDecision === "Approve" ? "bg-emerald-50 border-emerald-400 text-emerald-800" : "border-slate-200 text-slate-600"}`,
                children: "Approve Request"
              }
            ),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setReviewDecision("Reject"),
                className: `py-2 text-center rounded-lg font-bold border transition-all ${reviewDecision === "Reject" ? "bg-rose-50 border-rose-400 text-rose-800" : "border-slate-200 text-slate-600"}`,
                children: "Reject Request"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: reviewDecision === "Approve" ? "Approval Comments" : "Rejection Reason *" }),
          /* @__PURE__ */ jsx(
            "textarea",
            {
              required: reviewDecision === "Reject",
              rows: 2,
              value: reviewRemarks,
              onChange: (e) => setReviewRemarks(e.target.value),
              className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-2 flex items-center justify-end gap-2", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowReviewModal(false),
              className: "px-3.5 py-1.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: submitting,
              className: "px-3.5 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold shadow-xs disabled:opacity-50",
              children: submitting ? "Submitting..." : "Confirm Decision"
            }
          )
        ] })
      ] })
    ] }) }),
    showAllocateModal && selectedRequest && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 text-xs", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Allocate Available License Seat" }),
      /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-0.5", children: [
        "Select an in-stock license seat to fulfill requisition ",
        /* @__PURE__ */ jsx("strong", { children: selectedRequest.request_number }),
        "."
      ] }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleAllocateSubmit, className: "mt-4 space-y-3.5", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Select Available License Pool *" }),
          /* @__PURE__ */ jsx(
            "select",
            {
              required: true,
              value: allocateLicenseId,
              onChange: (e) => setAllocateLicenseId(e.target.value),
              className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white",
              children: availableLicenses.map((lic) => /* @__PURE__ */ jsxs(
                "option",
                {
                  value: lic.id,
                  disabled: lic.available_count <= 0,
                  children: [
                    lic.software_name,
                    " v",
                    lic.version,
                    " (",
                    lic.license_code,
                    ") \u2014 ",
                    lic.available_count,
                    " seats free"
                  ]
                },
                lic.id
              ))
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-2 flex items-center justify-end gap-2", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowAllocateModal(false),
              className: "px-3.5 py-1.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: submitting || !allocateLicenseId,
              className: "px-3.5 py-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-semibold shadow-xs disabled:opacity-50",
              children: submitting ? "Allocating..." : "Fulfill & Assign Seat"
            }
          )
        ] })
      ] })
    ] }) })
  ] });
};
export {
  LicenseRequests
};
