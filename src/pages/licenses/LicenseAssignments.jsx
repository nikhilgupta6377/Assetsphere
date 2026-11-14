import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import {
  Search,
  Plus,
  X,
  AlertCircle,
  ArrowRightLeft,
  Trash2
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext.jsx";
import { api } from "../../services/api.js";
const LicenseAssignments = ({ onNavigate }) => {
  const { selectedPlant, user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [availableLicenses, setAvailableLicenses] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [assets, setAssets] = useState([]);
  const [plants, setPlants] = useState([]);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showReleaseModal, setShowReleaseModal] = useState(false);
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [formData, setFormData] = useState({
    license_id: "",
    employee_id: "",
    asset_id: "",
    plant_id: "",
    department_id: "",
    assignment_date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
    expiry_date: "",
    remarks: ""
  });
  const [releaseRemarks, setReleaseRemarks] = useState("");
  const [reassignTarget, setReassignTarget] = useState({
    new_employee_id: "",
    new_asset_id: "",
    reassign_remarks: ""
  });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedPlant !== "all") params.plant_id = selectedPlant;
      if (statusFilter !== "all") params.status = statusFilter;
      const [asgRes, licRes, empRes, assetRes, plantRes] = await Promise.all([
        api.getLicenseAssignments(params),
        api.getLicenses(selectedPlant !== "all" ? { plant_id: selectedPlant } : {}),
        api.getEmployees(selectedPlant !== "all" ? selectedPlant : void 0),
        api.getAssets({ limit: "100", ...selectedPlant !== "all" ? { plant_id: selectedPlant } : {} }),
        api.getPlants()
      ]);
      setAssignments(asgRes.assignments || []);
      setAvailableLicenses(licRes.licenses || []);
      setEmployees(empRes.employees || []);
      setAssets(assetRes.assets || []);
      setPlants(plantRes.plants || []);
    } catch (err) {
      console.error("Failed to load license assignments:", err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [selectedPlant, statusFilter]);
  const filtered = assignments.filter((asg) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (asg.software_name || "").toLowerCase().includes(q) || (asg.license_code || "").toLowerCase().includes(q) || (asg.employee_name || "").toLowerCase().includes(q) || (asg.employee_code || "").toLowerCase().includes(q) || (asg.asset_number || "").toLowerCase().includes(q) || (asg.asset_name || "").toLowerCase().includes(q) || (asg.plant_name || "").toLowerCase().includes(q);
  });
  const handleOpenAssign = () => {
    setFormError(null);
    const firstLic = availableLicenses.find((l) => l.available_count > 0) || availableLicenses[0];
    setFormData({
      license_id: firstLic?.id || "",
      employee_id: employees[0]?.id || "",
      asset_id: "",
      plant_id: selectedPlant !== "all" ? selectedPlant : plants[0]?.id || "",
      department_id: "",
      assignment_date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
      expiry_date: firstLic?.expiry_date || "",
      remarks: "Allocated software seat to active personnel"
    });
    setShowAssignModal(true);
  };
  const handleLicenseSelect = (licId) => {
    const lic = availableLicenses.find((l) => l.id === licId);
    setFormData((prev) => ({
      ...prev,
      license_id: licId,
      expiry_date: lic?.expiry_date || "",
      plant_id: lic?.plant_id || prev.plant_id
    }));
  };
  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      await api.createLicenseAssignment(formData);
      setShowAssignModal(false);
      loadData();
    } catch (err) {
      setFormError(err.message || "Failed to assign license seat");
    } finally {
      setSubmitting(false);
    }
  };
  const handleOpenRelease = (asg) => {
    setSelectedAssignment(asg);
    setReleaseRemarks("Employee offboarded / Hardware decommissioning");
    setShowReleaseModal(true);
  };
  const handleReleaseSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAssignment) return;
    setSubmitting(true);
    try {
      await api.releaseLicenseAssignment(selectedAssignment.id, { release_remarks: releaseRemarks });
      setShowReleaseModal(false);
      loadData();
    } catch (err) {
      alert(err.message || "Failed to release license");
    } finally {
      setSubmitting(false);
    }
  };
  const handleOpenReassign = (asg) => {
    setSelectedAssignment(asg);
    setReassignTarget({
      new_employee_id: "",
      new_asset_id: "",
      reassign_remarks: "Transferred seat to replacement employee"
    });
    setShowReassignModal(true);
  };
  const handleReassignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAssignment) return;
    setSubmitting(true);
    try {
      await api.reassignLicenseAssignment(selectedAssignment.id, reassignTarget);
      setShowReassignModal(false);
      loadData();
    } catch (err) {
      alert(err.message || "Failed to reassign license");
    } finally {
      setSubmitting(false);
    }
  };
  const selectedLicObj = availableLicenses.find((l) => l.id === formData.license_id);
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "License Assignment Management" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Active employee allocations, device bindings, seat reassignment, and de-allocation release ledger." })
      ] }),
      ["Super Admin", "IT Administrator", "IT Engineer", "Store Manager"].includes(user?.role || "") && /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: handleOpenAssign,
          className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-colors",
          children: [
            /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
            "Allocate New Seat"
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
            placeholder: "Search software, employee name/ID, asset ID...",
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
              /* @__PURE__ */ jsx("option", { value: "all", children: "All Statuses" }),
              /* @__PURE__ */ jsx("option", { value: "Active", children: "Active Allocations" }),
              /* @__PURE__ */ jsx("option", { value: "Reassigned", children: "Reassigned" }),
              /* @__PURE__ */ jsx("option", { value: "Released", children: "Released / Returned" })
            ]
          }
        ),
        /* @__PURE__ */ jsxs("span", { className: "text-slate-500 text-[11px] ml-1", children: [
          "Showing ",
          /* @__PURE__ */ jsx("strong", { className: "text-slate-900 font-mono", children: filtered.length }),
          " assignments"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-600", children: [
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Software Product" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Assigned Employee" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Linked Device / Asset" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Plant & Dept" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Assignment Date" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Seat Expiry" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Status" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3 text-right", children: "Actions" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: loading ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 8, className: "py-8 text-center text-slate-400", children: "Loading assignments..." }) }) : filtered.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 8, className: "py-8 text-center text-slate-400", children: "No license seat assignments found matching criteria." }) }) : filtered.map((asg) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/60 transition-colors", children: [
        /* @__PURE__ */ jsxs("td", { className: "py-2.5 px-3", children: [
          /* @__PURE__ */ jsx("div", { className: "font-semibold text-slate-900", children: asg.software_name }),
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 text-[11px] text-slate-500", children: [
            /* @__PURE__ */ jsx("span", { className: "font-mono text-indigo-700 font-bold", children: asg.license_code }),
            /* @__PURE__ */ jsx("span", { children: "\xB7" }),
            /* @__PURE__ */ jsxs("span", { children: [
              "v",
              asg.version
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3", children: asg.employee_name ? /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 block", children: asg.employee_name }),
          /* @__PURE__ */ jsxs("span", { className: "text-[11px] font-mono text-slate-500", children: [
            asg.employee_code,
            " \xB7 ",
            asg.employee_dept
          ] })
        ] }) : /* @__PURE__ */ jsx("span", { className: "text-slate-400 italic", children: "Device-bound (No user)" }) }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3", children: asg.asset_number ? /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "font-mono font-bold text-slate-900 block", children: asg.asset_number }),
          /* @__PURE__ */ jsx("span", { className: "text-[11px] text-slate-500", children: asg.asset_name })
        ] }) : /* @__PURE__ */ jsx("span", { className: "text-slate-400 italic", children: "User-bound (Cloud / BYOD)" }) }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 text-slate-600 whitespace-nowrap", children: asg.plant_name }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap", children: asg.assignment_date }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 font-mono text-[11px] whitespace-nowrap", children: asg.expiry_date || /* @__PURE__ */ jsx("span", { className: "text-slate-400 font-sans", children: "Perpetual" }) }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 whitespace-nowrap", children: /* @__PURE__ */ jsx("span", { className: `px-2 py-0.5 rounded text-[10px] font-bold ${asg.status === "Active" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : asg.status === "Reassigned" ? "bg-blue-50 text-blue-700 border border-blue-200" : "bg-slate-100 text-slate-500 border border-slate-200"}`, children: asg.status }) }),
        /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 text-right whitespace-nowrap", children: asg.status === "Active" && ["Super Admin", "IT Administrator", "IT Engineer"].includes(user?.role || "") && /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-end gap-1", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => handleOpenReassign(asg),
              title: "Reassign Seat to Another User/Device",
              className: "p-1 text-slate-500 hover:text-blue-600 rounded hover:bg-slate-100",
              children: /* @__PURE__ */ jsx(ArrowRightLeft, { className: "w-3.5 h-3.5" })
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => handleOpenRelease(asg),
              title: "Release Seat Back to Available Pool",
              className: "p-1 text-slate-500 hover:text-rose-600 rounded hover:bg-slate-100",
              children: /* @__PURE__ */ jsx(Trash2, { className: "w-3.5 h-3.5" })
            }
          )
        ] }) })
      ] }, asg.id)) })
    ] }) }) }),
    showAssignModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 my-8", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-3 border-b border-slate-100", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Allocate Software License Seat" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Bind an active license seat to an employee or hardware asset." })
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => setShowAssignModal(false),
            className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100",
            children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" })
          }
        )
      ] }),
      formError && /* @__PURE__ */ jsxs("div", { className: "mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2", children: [
        /* @__PURE__ */ jsx(AlertCircle, { className: "w-4 h-4 shrink-0" }),
        /* @__PURE__ */ jsx("span", { children: formError })
      ] }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleAssignSubmit, className: "mt-4 space-y-4 text-xs", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Select Software License *" }),
          /* @__PURE__ */ jsx(
            "select",
            {
              required: true,
              value: formData.license_id,
              onChange: (e) => handleLicenseSelect(e.target.value),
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
                    " / ",
                    lic.total_purchased,
                    " available"
                  ]
                },
                lic.id
              ))
            }
          ),
          selectedLicObj && /* @__PURE__ */ jsxs("div", { className: "mt-1.5 p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] flex items-center justify-between", children: [
            /* @__PURE__ */ jsxs("span", { className: "text-slate-600", children: [
              "Model: ",
              /* @__PURE__ */ jsx("strong", { children: selectedLicObj.license_model }),
              " \xB7 Plant: ",
              /* @__PURE__ */ jsx("strong", { children: selectedLicObj.plant_name })
            ] }),
            /* @__PURE__ */ jsxs("span", { className: `font-mono font-bold ${selectedLicObj.available_count > 0 ? "text-emerald-700" : "text-rose-700"}`, children: [
              selectedLicObj.available_count,
              " seats free"
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Target Employee (User Seat)" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: formData.employee_id,
              onChange: (e) => setFormData({ ...formData, employee_id: e.target.value }),
              className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white",
              children: [
                /* @__PURE__ */ jsx("option", { value: "", children: "None / Device Only Assignment" }),
                employees.map((emp) => /* @__PURE__ */ jsxs("option", { value: emp.id, children: [
                  emp.full_name,
                  " (",
                  emp.employee_id,
                  ") \u2014 ",
                  emp.department
                ] }, emp.id))
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Target IT Asset (Device Seat)" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: formData.asset_id,
              onChange: (e) => setFormData({ ...formData, asset_id: e.target.value }),
              className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white",
              children: [
                /* @__PURE__ */ jsx("option", { value: "", children: "None / User Cloud Seat" }),
                assets.map((ast) => /* @__PURE__ */ jsxs("option", { value: ast.id, children: [
                  ast.asset_number,
                  " \u2014 ",
                  ast.name,
                  " (",
                  ast.brand,
                  " ",
                  ast.model,
                  ")"
                ] }, ast.id))
              ]
            }
          ),
          /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-500 mt-1 block", children: "Assign to an employee, a device, or both." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Assignment Date *" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "date",
                required: true,
                value: formData.assignment_date,
                onChange: (e) => setFormData({ ...formData, assignment_date: e.target.value }),
                className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Seat Expiry (Inherited from license)" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "date",
                value: formData.expiry_date,
                onChange: (e) => setFormData({ ...formData, expiry_date: e.target.value }),
                className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Remarks & Authorization Note" }),
          /* @__PURE__ */ jsx(
            "textarea",
            {
              rows: 2,
              value: formData.remarks,
              onChange: (e) => setFormData({ ...formData, remarks: e.target.value }),
              placeholder: "e.g. Authorized by Department Head for CAD project",
              className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 border-t border-slate-100 flex items-center justify-end gap-2", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowAssignModal(false),
              className: "px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: submitting || selectedLicObj && selectedLicObj.available_count <= 0,
              className: "px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold shadow-xs disabled:opacity-50",
              children: submitting ? "Allocating..." : "Allocate Seat"
            }
          )
        ] })
      ] })
    ] }) }),
    showReleaseModal && selectedAssignment && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 text-xs", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Release Software License Seat" }),
      /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-1", children: [
        "Are you sure you want to release the seat for ",
        /* @__PURE__ */ jsx("strong", { children: selectedAssignment.software_name }),
        "? This will increment available licenses by 1 and return it to the company pool."
      ] }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleReleaseSubmit, className: "mt-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Release Reason / Note *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              value: releaseRemarks,
              onChange: (e) => setReleaseRemarks(e.target.value),
              placeholder: "e.g. Employee offboarded / Hardware decommissioning",
              className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-2 flex items-center justify-end gap-2", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowReleaseModal(false),
              className: "px-3 py-1.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: submitting,
              className: "px-3 py-1.5 bg-rose-600 text-white rounded-lg hover:bg-rose-700 font-semibold shadow-xs disabled:opacity-50",
              children: submitting ? "Releasing..." : "Confirm Release"
            }
          )
        ] })
      ] })
    ] }) }),
    showReassignModal && selectedAssignment && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 text-xs", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Reassign Software License" }),
      /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-1", children: [
        "Transfer ",
        /* @__PURE__ */ jsx("strong", { children: selectedAssignment.software_name }),
        " from ",
        selectedAssignment.employee_name || selectedAssignment.asset_number,
        " to another recipient."
      ] }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleReassignSubmit, className: "mt-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "New Employee Recipient" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: reassignTarget.new_employee_id,
              onChange: (e) => setReassignTarget({ ...reassignTarget, new_employee_id: e.target.value }),
              className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white",
              children: [
                /* @__PURE__ */ jsx("option", { value: "", children: "None / Device Only" }),
                employees.map((emp) => /* @__PURE__ */ jsxs("option", { value: emp.id, children: [
                  emp.full_name,
                  " (",
                  emp.employee_id,
                  ")"
                ] }, emp.id))
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "New Target IT Asset" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: reassignTarget.new_asset_id,
              onChange: (e) => setReassignTarget({ ...reassignTarget, new_asset_id: e.target.value }),
              className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white",
              children: [
                /* @__PURE__ */ jsx("option", { value: "", children: "None / User Only" }),
                assets.map((ast) => /* @__PURE__ */ jsxs("option", { value: ast.id, children: [
                  ast.asset_number,
                  " \u2014 ",
                  ast.name
                ] }, ast.id))
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Transfer Note" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: reassignTarget.reassign_remarks,
              onChange: (e) => setReassignTarget({ ...reassignTarget, reassign_remarks: e.target.value }),
              className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-2 flex items-center justify-end gap-2", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowReassignModal(false),
              className: "px-3 py-1.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: submitting,
              className: "px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold shadow-xs disabled:opacity-50",
              children: submitting ? "Transferring..." : "Transfer Seat"
            }
          )
        ] })
      ] })
    ] }) })
  ] });
};
export {
  LicenseAssignments
};
