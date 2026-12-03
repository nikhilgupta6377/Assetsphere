import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import {
  UserCheck,
  Plus,
  Search
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
const Assignments = ({ onNavigate }) => {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("Active");
  const [search, setSearch] = useState("");
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(null);
  const [availableAssets, setAvailableAssets] = useState([]);
  const [locations, setLocations] = useState([]);
  const [dashboardLocations, setDashboardLocations] = useState([]);
  const [dashboardLocationsLoading, setDashboardLocationsLoading] = useState(false);
  const [dashboardLocationsError, setDashboardLocationsError] = useState("");
  const [assignAssetId, setAssignAssetId] = useState("");
  const [assignDashboardLocationId, setAssignDashboardLocationId] = useState("");
  const [assignEmployeeId, setAssignEmployeeId] = useState("");
  const [assignEmployeeName, setAssignEmployeeName] = useState("");
  const [employeeLookupStatus, setEmployeeLookupStatus] = useState("");
  const [assignType, setAssignType] = useState("Permanent");
  const [assignExpectedDate, setAssignExpectedDate] = useState("");
  const [assignRemarks, setAssignRemarks] = useState("");
  const [returnCondition, setReturnCondition] = useState("Good");
  const [returnRemarks, setReturnRemarks] = useState("");
  const [returnLocationId, setReturnLocationId] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState(null);
  const loadAssignments = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== "all") params.status = statusFilter;
      const res = await api.getAssignments(params);
      setAssignments(res.assignments || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  const loadMetadata = async () => {
    try {
      const [astRes, locRes] = await Promise.all([
        api.getAssets({ status: "Available", limit: "100" }),
        api.getLocations()
      ]);
      setAvailableAssets(astRes.assets || []);
      setLocations(locRes.locations || []);
      if (astRes.assets?.length > 0) setAssignAssetId(astRes.assets[0].id);
    } catch (err) {
      console.error(err);
    }
  };
  useEffect(() => {
    loadAssignments();
    loadMetadata();
  }, [statusFilter]);
  useEffect(() => {
    if (!showAssignModal) return undefined;
    const selectedAsset = availableAssets.find((asset) => asset.id === assignAssetId);
    if (!selectedAsset?.category_id) {
      setDashboardLocations([]);
      setAssignDashboardLocationId("");
      setDashboardLocationsError("");
      return undefined;
    }

    let active = true;
    setDashboardLocationsLoading(true);
    setDashboardLocationsError("");
    api.getAssetDashboardLocations(selectedAsset.category_id, "Assigned")
      .then((response) => {
        if (!active) return;
        const options = response.locations || [];
        setDashboardLocations(options);
        setAssignDashboardLocationId((current) =>
          options.some((location) => location.id === current)
            ? current
            : options.length === 1 ? options[0].id : ""
        );
        if (options.length === 0) {
          setDashboardLocationsError("Create an Assets In Use location for this category before assigning the asset.");
        }
      })
      .catch((error) => {
        if (!active) return;
        setDashboardLocations([]);
        setAssignDashboardLocationId("");
        setDashboardLocationsError(error.message || "Unable to load Assets In Use locations.");
      })
      .finally(() => {
        if (active) setDashboardLocationsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [showAssignModal, assignAssetId, availableAssets]);
  useEffect(() => {
    const employeeId = assignEmployeeId.trim();
    if (!employeeId) {
      setEmployeeLookupStatus("");
      setAssignEmployeeName("");
      return;
    }

    let active = true;
    setEmployeeLookupStatus("Checking employee ID...");
    const timeout = setTimeout(async () => {
      try {
        const result = await api.lookupEmployee(employeeId);
        if (!active) return;
        if (result.employee) {
          setAssignEmployeeName(result.employee.full_name);
          setEmployeeLookupStatus("Employee found. Name filled from employee records.");
        } else {
          setEmployeeLookupStatus("Employee not found. Enter a name to add this employee during assignment.");
        }
      } catch (err) {
        if (active) setEmployeeLookupStatus(err.message || "Unable to check employee ID.");
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [assignEmployeeId]);
  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignAssetId || !assignEmployeeId.trim()) {
      setActionError("Asset and Employee ID are required.");
      return;
    }
    if (!assignDashboardLocationId) {
      setActionError(dashboardLocationsError || "Select an Assets In Use location for this asset category.");
      return;
    }
    setActionLoading(true);
    setActionError(null);
    try {
      await api.createAssignment({
        asset_id: assignAssetId,
        employee_id: assignEmployeeId.trim(),
        employee_name: assignEmployeeName.trim() || null,
        assignment_type: assignType,
        expected_return_date: assignExpectedDate || null,
        handover_remarks: assignRemarks.trim() || null,
        dashboard_location_id: assignDashboardLocationId
      });
      setShowAssignModal(false);
      setAssignEmployeeId("");
      setAssignEmployeeName("");
      setAssignRemarks("");
      loadAssignments();
      loadMetadata();
    } catch (err) {
      setActionError(err.message || "Failed to assign asset");
    } finally {
      setActionLoading(false);
    }
  };
  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    if (!showReturnModal) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const result = await api.returnAssignment(showReturnModal.id, {
        return_condition: returnCondition,
        return_remarks: returnRemarks,
        return_to_location_id: returnLocationId || void 0
      });
      if (result.approver_email_sent === false) {
        alert(result.email_message || "Return processed, but the approval email could not be sent.");
      }
      setShowReturnModal(null);
      loadAssignments();
      loadMetadata();
    } catch (err) {
      setActionError(err.message || "Failed to process return");
    } finally {
      setActionLoading(false);
    }
  };
  const filtered = assignments.filter((asgn) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return asgn.asset_number?.toLowerCase().includes(q) || asgn.asset_name?.toLowerCase().includes(q) || asgn.employee_name?.toLowerCase().includes(q) || asgn.employee_code?.toLowerCase().includes(q);
  });
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Asset Assignments & Custody Ledger" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Track employee hardware custody, execute handovers, inspect returns, and audit physical accountability." })
      ] }),
      (user?.role === "Admin" || user?.role === "IT Manager") && /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: () => setShowAssignModal(true),
          className: "inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors cursor-pointer",
          children: [
            /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
            /* @__PURE__ */ jsx("span", { children: "Direct Assignment" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-700", children: "Custody State:" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: statusFilter,
              onChange: (e) => setStatusFilter(e.target.value),
              className: "px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-slate-700",
              children: [
                /* @__PURE__ */ jsx("option", { value: "Active", children: "Active Custody Only" }),
                /* @__PURE__ */ jsx("option", { value: "Returned", children: "Historical Returns" }),
                /* @__PURE__ */ jsx("option", { value: "all", children: "All Assignments" })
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
              placeholder: "Filter by asset no or employee...",
              className: "w-full pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("span", { className: "text-slate-500", children: [
        "Showing ",
        /* @__PURE__ */ jsx("strong", { className: "text-slate-900 font-mono", children: filtered.length }),
        " custody records"
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs border-collapse", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Asset Number" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Asset Details" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Assigned Custodian" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Plant & Department" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Assignment Date" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Type" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Assigned By" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Custody Status" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Actions" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: loading ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsxs("td", { colSpan: 9, className: "py-12 text-center text-slate-400", children: [
        /* @__PURE__ */ jsx("div", { className: "w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" }),
        /* @__PURE__ */ jsx("span", { children: "Loading custody ledger..." })
      ] }) }) : filtered.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsxs("td", { colSpan: 9, className: "py-12 text-center text-slate-400", children: [
        /* @__PURE__ */ jsx(UserCheck, { className: "w-8 h-8 text-slate-300 mx-auto mb-2" }),
        /* @__PURE__ */ jsx("p", { className: "font-semibold text-slate-700", children: "No assignment records found" })
      ] }) }) : filtered.map((asgn) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/80 transition-colors", children: [
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => onNavigate(`/inventory/${asgn.asset_id}`),
              className: "font-mono font-bold text-indigo-600 hover:underline",
              children: asgn.asset_number
            }
          ),
          /* @__PURE__ */ jsxs("span", { className: "text-[10px] text-slate-400 block font-mono", children: [
            "SN: ",
            asgn.serial_number || "N/A"
          ] })
        ] }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
          /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 block truncate", children: asgn.asset_name }),
          /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-500 block", children: [
            asgn.asset_brand,
            " ",
            asgn.asset_model
          ] })
        ] }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
          /* @__PURE__ */ jsx("span", { className: "font-bold text-slate-900 block", children: asgn.employee_name }),
          /* @__PURE__ */ jsxs("span", { className: "text-[10px] font-mono text-slate-400 block", children: [
            asgn.employee_code,
            " \xB7 ",
            asgn.employee_dept
          ] })
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600", children: /* @__PURE__ */ jsx("span", { className: "font-medium text-slate-800 block", children: asgn.plant_name }) }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 font-mono text-slate-700", children: [
          asgn.assignment_date,
          asgn.expected_return_date && /* @__PURE__ */ jsxs("span", { className: "text-[10px] text-slate-400 block", children: [
            "Due: ",
            asgn.expected_return_date
          ] })
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600", children: asgn.assignment_type }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600", children: asgn.assigned_by_name }),
        /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
          /* @__PURE__ */ jsx("span", { className: `px-2 py-0.5 rounded text-[10px] font-bold ${asgn.status === "Active" ? "bg-blue-50 text-blue-700 border border-blue-200" : "bg-slate-100 text-slate-600"}`, children: asgn.status }),
          asgn.return_condition && /* @__PURE__ */ jsxs("span", { className: "block text-[10px] text-slate-500 mt-0.5", children: [
            "Condition: ",
            asgn.return_condition
          ] })
        ] }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-right", children: asgn.status === "Active" && user?.role !== "IT Supporter" && /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => {
              setShowReturnModal(asgn);
              setReturnCondition("Good");
              setReturnRemarks("");
            },
            className: "px-2.5 py-1 text-xs font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100/80 rounded-md transition-colors",
            children: "Process Return"
          }
        ) })
      ] }, asgn.id)) })
    ] }) }),
    showAssignModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg border border-slate-200", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Direct Asset Assignment" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Assign an available asset directly to an employee without a requisition ticket." }),
      actionError && /* @__PURE__ */ jsx("div", { className: "mt-3 p-2.5 rounded bg-rose-50 border border-rose-200 text-xs text-rose-700", children: actionError }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleAssignSubmit, className: "mt-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsxs("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: [
            "Select Available Asset * (",
            availableAssets.length,
            " available)"
          ] }),
          /* @__PURE__ */ jsx(
            "select",
            {
              required: true,
              value: assignAssetId,
              onChange: (e) => setAssignAssetId(e.target.value),
              className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
              children: availableAssets.map((ast) => /* @__PURE__ */ jsxs("option", { value: ast.id, children: [
                ast.asset_number,
                " \u2014 ",
                ast.name,
                " (",
                ast.brand,
                " ",
                ast.model,
                ") [",
                ast.plant_name,
                "]"
              ] }, ast.id))
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Assets In Use Location *" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              required: true,
              value: assignDashboardLocationId,
              onChange: (e) => setAssignDashboardLocationId(e.target.value),
              disabled: dashboardLocationsLoading || dashboardLocations.length === 0,
              className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 disabled:bg-slate-100",
              children: [
                /* @__PURE__ */ jsx("option", { value: "", children: dashboardLocationsLoading ? "Loading locations..." : "Select an Assets In Use location" }),
                dashboardLocations.map((location) => /* @__PURE__ */ jsxs("option", { value: location.id, children: [
                  location.name,
                  " (",
                  location.asset_count || 0,
                  ")"
                ] }, location.id))
              ]
            }
          ),
          dashboardLocationsError && /* @__PURE__ */ jsx("p", { role: "alert", className: "mt-1 text-[11px] text-rose-700", children: dashboardLocationsError })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Employee ID *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              maxLength: 50,
              value: assignEmployeeId,
              onChange: (e) => {
                setAssignEmployeeId(e.target.value);
                setAssignEmployeeName("");
              },
              placeholder: "Enter employee ID",
              className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
            }
          ),
          employeeLookupStatus && /* @__PURE__ */ jsx("p", { className: "mt-1 text-[11px] text-slate-500", children: employeeLookupStatus })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Employee Name (required only for a new employee)" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              maxLength: 150,
              value: assignEmployeeName,
              onChange: (e) => setAssignEmployeeName(e.target.value),
              placeholder: "Employee name",
              className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Assignment Type" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: assignType,
                onChange: (e) => setAssignType(e.target.value),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "Permanent", children: "Permanent" }),
                  /* @__PURE__ */ jsx("option", { value: "Temporary", children: "Temporary" }),
                  /* @__PURE__ */ jsx("option", { value: "Shared", children: "Shared" }),
                  /* @__PURE__ */ jsx("option", { value: "Project-based", children: "Project-based" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Expected Return Date" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "date",
                value: assignExpectedDate,
                onChange: (e) => setAssignExpectedDate(e.target.value),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Description (optional)" }),
          /* @__PURE__ */ jsx(
            "textarea",
            {
              rows: 2,
              value: assignRemarks,
              onChange: (e) => setAssignRemarks(e.target.value),
              placeholder: "Optional assignment description",
              className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 flex items-center justify-end gap-2 border-t border-slate-100", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowAssignModal(false),
              className: "px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: actionLoading || dashboardLocationsLoading || !assignDashboardLocationId,
              className: "px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs",
              children: actionLoading ? "Assigning..." : "Confirm Assignment"
            }
          )
        ] })
      ] })
    ] }) }),
    showReturnModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-md border border-slate-200", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Process Asset Return" }),
      /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-0.5", children: [
        "Receiving ",
        /* @__PURE__ */ jsx("strong", { children: showReturnModal.asset_number }),
        " back from ",
        showReturnModal.employee_name,
        "."
      ] }),
      actionError && /* @__PURE__ */ jsx("div", { className: "mt-3 p-2.5 rounded bg-rose-50 border border-rose-200 text-xs text-rose-700", children: actionError }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleReturnSubmit, className: "mt-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Inspected Physical Condition *" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: returnCondition,
              onChange: (e) => setReturnCondition(e.target.value),
              className: "w-full p-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
              children: [
                /* @__PURE__ */ jsx("option", { value: "Good", children: "Good \u2014 Restock as Available" }),
                /* @__PURE__ */ jsx("option", { value: "Needs Repair", children: "Needs Repair \u2014 Send to Maintenance" }),
                /* @__PURE__ */ jsx("option", { value: "Damaged", children: "Damaged \u2014 Flag as Damaged" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Return To Store / Room" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: returnLocationId,
              onChange: (e) => setReturnLocationId(e.target.value),
              className: "w-full p-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
              children: [
                /* @__PURE__ */ jsx("option", { value: "", children: "Default current store" }),
                locations.map((l) => /* @__PURE__ */ jsxs("option", { value: l.id, children: [
                  l.building,
                  " - ",
                  l.room
                ] }, l.id))
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Inspection Remarks" }),
          /* @__PURE__ */ jsx(
            "textarea",
            {
              rows: 2,
              value: returnRemarks,
              onChange: (e) => setReturnRemarks(e.target.value),
              placeholder: "e.g. Returned with original charger, no scratches on chassis",
              className: "w-full p-2 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 flex items-center justify-end gap-2 border-t border-slate-100", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowReturnModal(null),
              className: "px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: actionLoading,
              className: "px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs",
              children: actionLoading ? "Processing..." : "Confirm Return"
            }
          )
        ] })
      ] })
    ] }) })
  ] });
};
export {
  Assignments
};
