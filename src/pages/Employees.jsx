import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import { Search, Mail, Building, Briefcase, KeyRound, X, Plus } from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
const Employees = ({ onNavigate }) => {
  const { selectedPlant, hasRole } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [empLicenses, setEmpLicenses] = useState([]);
  const [loadingLicenses, setLoadingLicenses] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [savingEmployee, setSavingEmployee] = useState(false);
  const [createError, setCreateError] = useState("");
  const [employeeForm, setEmployeeForm] = useState({
    employee_id: "",
    full_name: "",
    email: "",
    department: "",
    designation: "",
    phone: ""
  });
  useEffect(() => {
    setLoading(true);
    api.getEmployees(selectedPlant !== "all" ? selectedPlant : void 0).then((res) => setEmployees(res.employees || [])).catch(console.error).finally(() => setLoading(false));
  }, [selectedPlant]);
  const handleSelectEmployee = async (emp) => {
    setSelectedEmp(emp);
    setLoadingLicenses(true);
    try {
      const res = await api.getLicensesByEmployee(emp.id);
      setEmpLicenses(res.licenses || []);
    } catch (err) {
      console.error(err);
      setEmpLicenses([]);
    } finally {
      setLoadingLicenses(false);
    }
  };
  const handleCreateEmployee = async (event) => {
    event.preventDefault();
    setSavingEmployee(true);
    setCreateError("");
    try {
      const result = await api.createEmployee(employeeForm);
      setEmployees((current) => [...current, result.employee].sort((a, b) => a.full_name.localeCompare(b.full_name)));
      setEmployeeForm({ employee_id: "", full_name: "", email: "", department: "", designation: "", phone: "" });
      setShowAddModal(false);
    } catch (err) {
      setCreateError(err.message || "Failed to add employee.");
    } finally {
      setSavingEmployee(false);
    }
  };
  const filtered = employees.filter((emp) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return emp.full_name.toLowerCase().includes(q) || emp.employee_id.toLowerCase().includes(q) || emp.department.toLowerCase().includes(q) || emp.designation.toLowerCase().includes(q) || emp.email.toLowerCase().includes(q);
  });
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Personnel & Custodian Directory" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Dixon Technologies staff directory with active hardware possessions and allocated software licenses." })
      ] }),
      hasRole(["IT Administrator"]) && /* @__PURE__ */ jsxs("button", {
        type: "button",
        onClick: () => {
          setCreateError("");
          setShowAddModal(true);
        },
        className: "inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs",
        children: [/* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }), "Add Employee"]
      })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between gap-3 text-xs", children: [
      /* @__PURE__ */ jsxs("div", { className: "relative w-72", children: [
        /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            value: search,
            onChange: (e) => setSearch(e.target.value),
            placeholder: "Search employee, ID, department...",
            className: "w-full pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("span", { className: "text-slate-500", children: [
        "Showing ",
        /* @__PURE__ */ jsx("strong", { className: "text-slate-900 font-mono", children: filtered.length }),
        " personnel records"
      ] })
    ] }),
    showAddModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg border border-slate-200", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Add Employee" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Add a staff member to the employee directory." }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleCreateEmployee, className: "mt-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Employee ID *" }),
            /* @__PURE__ */ jsx("input", { type: "text", required: true, maxLength: 50, value: employeeForm.employee_id, onChange: (event) => setEmployeeForm({ ...employeeForm, employee_id: event.target.value }), className: "w-full p-2 text-xs border border-slate-300 rounded-lg", placeholder: "e.g. EMP-CHE-003" })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Full Name *" }),
            /* @__PURE__ */ jsx("input", { type: "text", required: true, maxLength: 150, value: employeeForm.full_name, onChange: (event) => setEmployeeForm({ ...employeeForm, full_name: event.target.value }), className: "w-full p-2 text-xs border border-slate-300 rounded-lg", placeholder: "Employee name" })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Email *" }),
          /* @__PURE__ */ jsx("input", { type: "email", required: true, maxLength: 200, value: employeeForm.email, onChange: (event) => setEmployeeForm({ ...employeeForm, email: event.target.value }), className: "w-full p-2 text-xs border border-slate-300 rounded-lg", placeholder: "employee@company.com" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Department *" }),
            /* @__PURE__ */ jsx("input", { type: "text", required: true, maxLength: 150, value: employeeForm.department, onChange: (event) => setEmployeeForm({ ...employeeForm, department: event.target.value }), className: "w-full p-2 text-xs border border-slate-300 rounded-lg", placeholder: "Department" })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Designation *" }),
            /* @__PURE__ */ jsx("input", { type: "text", required: true, maxLength: 150, value: employeeForm.designation, onChange: (event) => setEmployeeForm({ ...employeeForm, designation: event.target.value }), className: "w-full p-2 text-xs border border-slate-300 rounded-lg", placeholder: "Job title" })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Phone" }),
          /* @__PURE__ */ jsx("input", { type: "tel", maxLength: 50, value: employeeForm.phone, onChange: (event) => setEmployeeForm({ ...employeeForm, phone: event.target.value }), className: "w-full p-2 text-xs border border-slate-300 rounded-lg", placeholder: "Optional" })
        ] }),
        createError && /* @__PURE__ */ jsx("p", { role: "alert", className: "text-xs text-red-600", children: createError }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 flex items-center justify-end gap-2 border-t border-slate-100", children: [
          /* @__PURE__ */ jsx("button", { type: "button", onClick: () => setShowAddModal(false), disabled: savingEmployee, className: "px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50", children: "Cancel" }),
          /* @__PURE__ */ jsx("button", { type: "submit", disabled: savingEmployee, className: "px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs disabled:opacity-50", children: savingEmployee ? "Adding..." : "Add Employee" })
        ] })
      ] })
    ] }) }),
    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4", children: filtered.map((emp) => /* @__PURE__ */ jsxs(
      "div",
      {
        onClick: () => handleSelectEmployee(emp),
        className: "bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-300 transition-colors cursor-pointer flex flex-col justify-between",
        children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
                /* @__PURE__ */ jsx("div", { className: "w-10 h-10 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold flex items-center justify-center text-xs", children: emp.full_name.charAt(0) }),
                /* @__PURE__ */ jsxs("div", { children: [
                  /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold text-slate-900", children: emp.full_name }),
                  /* @__PURE__ */ jsx("span", { className: "text-[10px] font-mono text-indigo-600 font-semibold", children: emp.employee_id })
                ] })
              ] }),
              /* @__PURE__ */ jsxs("span", { className: `px-2 py-0.5 rounded text-[10px] font-bold ${(emp.assigned_asset_count || 0) > 0 ? "bg-blue-50 text-blue-700 border border-blue-200" : "bg-slate-100 text-slate-500"}`, children: [
                emp.assigned_asset_count || 0,
                " Assets"
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "mt-3 space-y-1.5 text-xs text-slate-600", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsx(Briefcase, { className: "w-3.5 h-3.5 text-slate-400 shrink-0" }),
                /* @__PURE__ */ jsx("span", { className: "truncate", children: emp.designation })
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsx(Building, { className: "w-3.5 h-3.5 text-slate-400 shrink-0" }),
                /* @__PURE__ */ jsxs("span", { className: "truncate", children: [
                  emp.department,
                  " \xB7 ",
                  emp.plant_name
                ] })
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsx(Mail, { className: "w-3.5 h-3.5 text-slate-400 shrink-0" }),
                /* @__PURE__ */ jsx("span", { className: "truncate text-slate-500", children: emp.email })
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-indigo-600 font-semibold", children: [
            /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1", children: [
              /* @__PURE__ */ jsx(KeyRound, { className: "w-3 h-3 text-indigo-500" }),
              "View Software Licenses"
            ] }),
            /* @__PURE__ */ jsx("span", { children: "\u2192" })
          ] })
        ]
      },
      emp.id
    )) }),
    selectedEmp && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 text-xs space-y-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-3 border-b border-slate-100", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
          /* @__PURE__ */ jsx("div", { className: "w-10 h-10 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold flex items-center justify-center text-sm", children: selectedEmp.full_name.charAt(0) }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h3", { className: "text-sm font-bold text-slate-900", children: selectedEmp.full_name }),
            /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-500 font-mono", children: [
              selectedEmp.employee_id,
              " \xB7 ",
              selectedEmp.department,
              " \xB7 ",
              selectedEmp.plant_name
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => setSelectedEmp(null),
            className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100",
            children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" })
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-2", children: [
          /* @__PURE__ */ jsxs("h4", { className: "text-xs font-bold text-slate-900 flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsx(KeyRound, { className: "w-3.5 h-3.5 text-indigo-600" }),
            "Assigned Software Licenses (",
            empLicenses.length,
            ")"
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => {
                setSelectedEmp(null);
                onNavigate("/licenses/assignments");
              },
              className: "text-[11px] font-semibold text-indigo-600 hover:text-indigo-800",
              children: "Manage Assignments \u2192"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "border border-slate-200 rounded-xl overflow-hidden max-h-60 overflow-y-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-[11px]", children: [
          /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 border-b border-slate-200 font-semibold text-slate-600", children: /* @__PURE__ */ jsxs("tr", { children: [
            /* @__PURE__ */ jsx("th", { className: "p-2.5", children: "Software Name" }),
            /* @__PURE__ */ jsx("th", { className: "p-2.5", children: "License Code" }),
            /* @__PURE__ */ jsx("th", { className: "p-2.5", children: "Category" }),
            /* @__PURE__ */ jsx("th", { className: "p-2.5", children: "Assigned Date" }),
            /* @__PURE__ */ jsx("th", { className: "p-2.5", children: "Device" }),
            /* @__PURE__ */ jsx("th", { className: "p-2.5", children: "Status" })
          ] }) }),
          /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: loadingLicenses ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 6, className: "p-4 text-center text-slate-400", children: "Loading licenses..." }) }) : empLicenses.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 6, className: "p-4 text-center text-slate-400", children: "No software licenses currently assigned to this personnel." }) }) : empLicenses.map((lic) => /* @__PURE__ */ jsxs("tr", { children: [
            /* @__PURE__ */ jsxs("td", { className: "p-2.5", children: [
              /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 block", children: lic.software_name }),
              /* @__PURE__ */ jsxs("span", { className: "text-[10px] text-slate-500 font-mono", children: [
                "v",
                lic.version
              ] })
            ] }),
            /* @__PURE__ */ jsx("td", { className: "p-2.5 font-mono font-bold text-indigo-700", children: lic.license_code }),
            /* @__PURE__ */ jsx("td", { className: "p-2.5 text-slate-600", children: lic.category_name }),
            /* @__PURE__ */ jsx("td", { className: "p-2.5 font-mono text-slate-600", children: lic.assignment_date }),
            /* @__PURE__ */ jsx("td", { className: "p-2.5 font-mono text-slate-800", children: lic.asset_number || "BYOD / Cloud" }),
            /* @__PURE__ */ jsx("td", { className: "p-2.5", children: /* @__PURE__ */ jsx("span", { className: `px-1.5 py-0.5 rounded text-[10px] font-bold ${lic.assignment_status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`, children: lic.assignment_status }) })
          ] }, lic.assignment_id)) })
        ] }) })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "pt-2 flex justify-end", children: /* @__PURE__ */ jsx(
        "button",
        {
          onClick: () => setSelectedEmp(null),
          className: "px-3.5 py-1.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium",
          children: "Close"
        }
      ) })
    ] }) })
  ] });
};
export {
  Employees
};
