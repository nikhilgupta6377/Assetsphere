import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect, useRef } from "react";
import {
  KeyRound,
  Search,
  Plus,
  Upload,
  Eye,
  EyeOff,
  Edit,
  Trash2,
  FileSpreadsheet,
  X,
  AlertCircle
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext.jsx";
import { api } from "../../services/api.js";
const LicenseInventory = ({ onNavigate }) => {
  const { user } = useAuth();
  const [licenses, setLicenses] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modelFilter, setModelFilter] = useState("all");
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState("");
  const [importError, setImportError] = useState("");
  const importFileRef = useRef(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedLicense, setSelectedLicense] = useState(null);
  const [editingLicense, setEditingLicense] = useState(null);
  const [revealedKeys, setRevealedKeys] = useState({});
  const [revealingKeyId, setRevealingKeyId] = useState(null);
  const [formData, setFormData] = useState({
    software_name: "",
    category_id: "",
    publisher: "",
    version: "",
    license_type: "Commercial",
    license_model: "Per User",
    license_key: "",
    description: "",
    total_purchased: 1,
    used_seats: 0,
    purchase_date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
    activation_date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
    expiry_date: "",
    renewal_date: "",
    cost: 0,
    vendor_id: "",
    vendor_name: "",
    invoice_number: "",
    po_number: "",
    department_id: "",
    cost_center: "",
    status: "Active"
  });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (categoryFilter !== "all") params.category_id = categoryFilter;
      if (statusFilter !== "all") params.status = statusFilter;
      if (modelFilter !== "all") params.license_model = modelFilter;
      if (search.trim()) params.search = search.trim();
      const [licRes, catRes, deptRes, vendorRes] = await Promise.all([
        api.getLicenses(params),
        api.getSoftwareCategories(),
        api.getDepartments(),
        api.getVendors()
      ]);
      setLicenses(licRes.licenses || []);
      setTotal(licRes.total || 0);
      setCategories(catRes.categories || []);
      setDepartments(deptRes.departments || []);
      setVendors(vendorRes.vendors || []);
      return true;
    } catch (err) {
      console.error("Failed to load license inventory:", err);
      return false;
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [categoryFilter, statusFilter, modelFilter, search]);
  const handleOpenAdd = () => {
    setEditingLicense(null);
    setFormData({
      software_name: "",
      category_id: categories[0]?.id || "",
      publisher: "",
      version: "",
      license_type: "Commercial",
      license_model: "Per User",
      license_key: "",
      description: "",
      total_purchased: 1,
      used_seats: 0,
      purchase_date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
      activation_date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
      expiry_date: "",
      renewal_date: "",
      cost: 0,
      vendor_id: vendors[0]?.id || "",
      vendor_name: vendors[0]?.name || "",
      invoice_number: "",
      po_number: "",
      department_id: departments[0]?.id || "",
      cost_center: "CC-IT-CORP-01",
      status: "Active"
    });
    setFormError(null);
    setShowAddModal(true);
  };
  const handleOpenEdit = (lic) => {
    setEditingLicense(lic);
    setFormData({
      software_name: lic.software_name,
      category_id: lic.category_id,
      publisher: lic.publisher,
      version: lic.version,
      license_type: lic.license_type,
      license_model: lic.license_model,
      license_key: "",
      // leave blank to preserve existing key
      description: lic.description || "",
      total_purchased: lic.total_purchased,
      used_seats: lic.assigned_count,
      purchase_date: lic.purchase_date,
      activation_date: lic.activation_date || "",
      expiry_date: lic.expiry_date || "",
      renewal_date: lic.renewal_date || "",
      cost: lic.cost,
      vendor_id: lic.vendor_id || "",
      vendor_name: lic.vendor_name || "",
      invoice_number: lic.invoice_number || "",
      po_number: lic.po_number || "",
      department_id: lic.department_id || "",
      cost_center: lic.cost_center || "",
      status: lic.status
    });
    setFormError(null);
    setShowAddModal(true);
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    if (formData.used_seats < 0 || formData.used_seats > formData.total_purchased) {
      setFormError("Used Seats must be between 0 and Total Seats.");
      return;
    }
    setSubmitting(true);
    try {
      const licenseData = {
        ...formData,
        license_key: formData.license_key.trim() || null,
        activation_date: formData.activation_date || null,
        expiry_date: formData.expiry_date || null,
        renewal_date: formData.renewal_date || null
      };
      if (editingLicense) {
        await api.updateLicense(editingLicense.id, licenseData);
      } else {
        await api.createLicense(licenseData);
      }
      setShowAddModal(false);
      loadData();
    } catch (err) {
      setFormError(err.message || "Operation failed");
    } finally {
      setSubmitting(false);
    }
  };
  const handleViewDetail = async (id) => {
    try {
      const res = await api.getLicense(id);
      setSelectedLicense(res);
      setShowDetailModal(true);
    } catch (err) {
      console.error(err);
    }
  };
  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to archive license "${name}"? Active allocations will remain preserved in audit logs.`)) {
      return;
    }
    try {
      await api.deleteLicense(id);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };
  const handleRevealKey = async (id) => {
    if (revealedKeys[id]) {
      const next = { ...revealedKeys };
      delete next[id];
      setRevealedKeys(next);
      return;
    }
    setRevealingKeyId(id);
    try {
      const res = await api.revealLicenseKey(id);
      setRevealedKeys((prev) => ({ ...prev, [id]: res.license_key }));
    } catch (err) {
      alert(err.message || "Permission denied: Cannot reveal product key.");
    } finally {
      setRevealingKeyId(null);
    }
  };
  const exportExcel = () => {
    window.open("/api/licenses/reports/export/excel", "_blank");
  };
  const handleImportSpreadsheet = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportError("");
    setImportMessage("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await api.importLicenseSpreadsheet(formData);
      const refreshed = await loadData();
      if (refreshed) {
        setImportMessage(`${result.imported} rows imported (${result.created} new, ${result.updated} updated).`);
      } else {
        setImportError("Spreadsheet import succeeded, but the inventory could not refresh. Reload the page to view the changes.");
      }
    } catch (err) {
      setImportError(err.message || "Failed to import spreadsheet.");
    } finally {
      input.value = "";
      setImporting(false);
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Software License Inventory" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Enterprise software repository with version tracking, seat capacity, vendor contracts, and key security." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        user?.role === "Admin" && /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx("input", {
            ref: importFileRef,
            type: "file",
            accept: ".xlsx",
            className: "hidden",
            onChange: handleImportSpreadsheet
          }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              onClick: () => importFileRef.current?.click(),
              disabled: importing,
              className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 shadow-xs transition-colors disabled:opacity-50",
              children: [
                /* @__PURE__ */ jsx(Upload, { className: "w-3.5 h-3.5 text-indigo-600" }),
                importing ? "Importing..." : "Import .xlsx"
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: exportExcel,
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 shadow-xs transition-colors",
            children: [
              /* @__PURE__ */ jsx(FileSpreadsheet, { className: "w-3.5 h-3.5 text-emerald-600" }),
              "Export Excel"
            ]
          }
        ),
        user?.role === "Admin" && /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: handleOpenAdd,
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition-colors",
            children: [
              /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
              "Register License"
            ]
          }
        )
      ] })
    ] }),
    importError && /* @__PURE__ */ jsx("p", { role: "alert", className: "rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700", children: importError }),
    importMessage && /* @__PURE__ */ jsx("p", { role: "status", className: "rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700", children: importMessage }),
    user?.role === "Admin" && /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500", children: "Import an .xlsx sheet with Software Name, License Key, PO No, Total Seats, Used Seats, and Expiry Date columns. Matching Software Name + PO No rows are updated; other records are kept." }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs", children: [
      /* @__PURE__ */ jsx("div", { className: "flex items-center gap-2 flex-1 min-w-[240px] max-w-sm", children: /* @__PURE__ */ jsxs("div", { className: "relative w-full", children: [
        /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            value: search,
            onChange: (e) => setSearch(e.target.value),
            placeholder: "Search software, publisher, code, PO...",
            className: "w-full pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          }
        )
      ] }) }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: categoryFilter,
            onChange: (e) => setCategoryFilter(e.target.value),
            className: "px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500",
            children: [
              /* @__PURE__ */ jsx("option", { value: "all", children: "All Categories" }),
              categories.map((c) => /* @__PURE__ */ jsx("option", { value: c.id, children: c.name }, c.id))
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: modelFilter,
            onChange: (e) => setModelFilter(e.target.value),
            className: "px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500",
            children: [
              /* @__PURE__ */ jsx("option", { value: "all", children: "All Models" }),
              /* @__PURE__ */ jsx("option", { value: "Per User", children: "Per User" }),
              /* @__PURE__ */ jsx("option", { value: "Per Device", children: "Per Device" }),
              /* @__PURE__ */ jsx("option", { value: "Per Seat", children: "Per Seat" }),
              /* @__PURE__ */ jsx("option", { value: "Volume", children: "Volume" }),
              /* @__PURE__ */ jsx("option", { value: "Subscription", children: "Subscription" }),
              /* @__PURE__ */ jsx("option", { value: "Perpetual", children: "Perpetual" })
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "select",
          {
            value: statusFilter,
            onChange: (e) => setStatusFilter(e.target.value),
            className: "px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500",
            children: [
              /* @__PURE__ */ jsx("option", { value: "all", children: "All Statuses" }),
              /* @__PURE__ */ jsx("option", { value: "Active", children: "Active" }),
              /* @__PURE__ */ jsx("option", { value: "Expiring Soon", children: "Expiring Soon" }),
              /* @__PURE__ */ jsx("option", { value: "Expired", children: "Expired" }),
              /* @__PURE__ */ jsx("option", { value: "Renewal Pending", children: "Renewal Pending" }),
              /* @__PURE__ */ jsx("option", { value: "Archived", children: "Archived" })
            ]
          }
        ),
        /* @__PURE__ */ jsxs("span", { className: "text-slate-500 text-[11px] ml-1", children: [
          "Showing ",
          /* @__PURE__ */ jsx("strong", { className: "text-slate-900 font-mono", children: licenses.length }),
          " of ",
          total,
          " records"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-600", children: [
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "License Code" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Software & Version" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "License Key" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "PO No" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Category" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Publisher" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "License Model" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3 text-center", children: "Used / Total Seats" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Plant" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Expiry Date" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Status" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3 text-right", children: "Actions" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: loading ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 12, className: "py-8 text-center text-slate-400", children: "Loading licenses..." }) }) : licenses.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 12, className: "py-8 text-center text-slate-400", children: "No software licenses found matching criteria." }) }) : licenses.map((lic) => {
        const pct = lic.total_purchased ? Math.round(lic.assigned_count / lic.total_purchased * 100) : 0;
        const isRevealed = !!revealedKeys[lic.id];
        return /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/60 transition-colors", children: [
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 font-mono font-bold text-indigo-700 whitespace-nowrap", children: lic.license_code }),
          /* @__PURE__ */ jsxs("td", { className: "py-2.5 px-3", children: [
            /* @__PURE__ */ jsx("div", { className: "font-semibold text-slate-900", children: lic.software_name }),
            /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-500 font-mono", children: [
              "v",
              lic.version
            ] })
          ] }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap", children: revealedKeys[lic.id] || lic.license_key }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap", children: lic.po_number || "—" }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 text-slate-600 whitespace-nowrap", children: lic.category_name }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 text-slate-600 whitespace-nowrap", children: lic.publisher }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3", children: /* @__PURE__ */ jsx("span", { className: "px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700", children: lic.license_model }) }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 text-center", children: /* @__PURE__ */ jsxs("div", { className: "inline-block text-center", children: [
            /* @__PURE__ */ jsxs("span", { className: "font-mono font-bold text-slate-900 tabular-nums", children: [
              lic.assigned_count,
              " / ",
              lic.total_purchased
            ] }),
            /* @__PURE__ */ jsxs("span", { className: "text-[10px] text-emerald-600 block", children: [
              "(",
              lic.available_count,
              " free)"
            ] }),
            /* @__PURE__ */ jsx("div", { className: "w-16 bg-slate-100 rounded-full h-1 mt-0.5 mx-auto overflow-hidden", children: /* @__PURE__ */ jsx(
              "div",
              {
                className: `h-1 rounded-full ${pct >= 95 ? "bg-rose-500" : pct >= 80 ? "bg-amber-500" : "bg-indigo-600"}`,
                style: { width: `${Math.min(100, pct)}%` }
              }
            ) })
          ] }) }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 text-slate-600 whitespace-nowrap", children: lic.plant_name }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 font-mono text-[11px] whitespace-nowrap", children: lic.expiry_date || /* @__PURE__ */ jsx("span", { className: "text-slate-400 font-sans", children: "Perpetual" }) }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 whitespace-nowrap", children: /* @__PURE__ */ jsx("span", { className: `px-2 py-0.5 rounded text-[10px] font-bold ${lic.status === "Active" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : lic.status === "Expiring Soon" ? "bg-amber-50 text-amber-700 border border-amber-200" : lic.status === "Expired" ? "bg-rose-50 text-rose-700 border border-rose-200" : lic.status === "Renewal Pending" ? "bg-orange-50 text-orange-700 border border-orange-200" : "bg-slate-100 text-slate-600"}`, children: lic.status }) }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 text-right whitespace-nowrap", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-end gap-1", children: [
            /* @__PURE__ */ jsx(
              "button",
              {
                onClick: () => handleViewDetail(lic.id),
                title: "View Full Dossier",
                className: "p-1 text-slate-500 hover:text-indigo-600 rounded hover:bg-slate-100",
                children: /* @__PURE__ */ jsx(Eye, { className: "w-3.5 h-3.5" })
              }
            ),
            user?.role === "Admin" && /* @__PURE__ */ jsx(
              "button",
              {
                onClick: () => handleRevealKey(lic.id),
                title: isRevealed ? "Hide Product Key" : "Reveal Product Key (Sensitive)",
                className: `p-1 rounded ${isRevealed ? "text-amber-600 bg-amber-50" : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"}`,
                children: isRevealed ? /* @__PURE__ */ jsx(EyeOff, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ jsx(KeyRound, { className: "w-3.5 h-3.5" })
              }
            ),
            user?.role === "Admin" && /* @__PURE__ */ jsxs(Fragment, { children: [
              /* @__PURE__ */ jsx(
                "button",
                {
                  onClick: () => handleOpenEdit(lic),
                  title: "Edit License",
                  className: "p-1 text-slate-500 hover:text-blue-600 rounded hover:bg-slate-100",
                  children: /* @__PURE__ */ jsx(Edit, { className: "w-3.5 h-3.5" })
                }
              ),
              /* @__PURE__ */ jsx(
                "button",
                {
                  onClick: () => handleDelete(lic.id, lic.software_name),
                  title: "Archive License",
                  className: "p-1 text-slate-500 hover:text-rose-600 rounded hover:bg-slate-100",
                  children: /* @__PURE__ */ jsx(Trash2, { className: "w-3.5 h-3.5" })
                }
              )
            ] })
          ] }) })
        ] }, lic.id);
      }) })
    ] }) }) }),
    showAddModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 my-8", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-3 border-b border-slate-100", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: editingLicense ? "Edit Software License" : "Register New Software License" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Define software metadata, license model, capacity, and cost center." })
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => setShowAddModal(false),
            className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100",
            children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" })
          }
        )
      ] }),
      formError && /* @__PURE__ */ jsxs("div", { className: "mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2", children: [
        /* @__PURE__ */ jsx(AlertCircle, { className: "w-4 h-4 shrink-0" }),
        /* @__PURE__ */ jsx("span", { children: formError })
      ] }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleSubmit, className: "mt-4 space-y-4 text-xs", children: [
        /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-bold uppercase tracking-wider text-indigo-700 block", children: "1. Software Identity" }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Software Name *" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  required: true,
                  value: formData.software_name,
                  onChange: (e) => setFormData({ ...formData, software_name: e.target.value }),
                  placeholder: "e.g. Autodesk AutoCAD 2024",
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Software Category *" }),
              /* @__PURE__ */ jsx(
                "select",
                {
                  value: formData.category_id,
                  onChange: (e) => setFormData({ ...formData, category_id: e.target.value }),
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white",
                  children: categories.map((c) => /* @__PURE__ */ jsx("option", { value: c.id, children: c.name }, c.id))
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Publisher / Vendor *" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  required: true,
                  value: formData.publisher,
                  onChange: (e) => setFormData({ ...formData, publisher: e.target.value }),
                  placeholder: "e.g. Autodesk Inc",
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Version / Release *" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  required: true,
                  value: formData.version,
                  onChange: (e) => setFormData({ ...formData, version: e.target.value }),
                  placeholder: "e.g. 2024.1 Enterprise",
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
                }
              )
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-3 pt-2 border-t border-slate-100", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-bold uppercase tracking-wider text-indigo-700 block", children: "2. Licensing Model & Key" }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "License Model" }),
              /* @__PURE__ */ jsxs(
                "select",
                {
                  value: formData.license_model,
                  onChange: (e) => setFormData({ ...formData, license_model: e.target.value }),
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white",
                  children: [
                    /* @__PURE__ */ jsx("option", { value: "Per User", children: "Per User" }),
                    /* @__PURE__ */ jsx("option", { value: "Per Device", children: "Per Device" }),
                    /* @__PURE__ */ jsx("option", { value: "Per Seat", children: "Per Seat" }),
                    /* @__PURE__ */ jsx("option", { value: "Volume", children: "Volume" }),
                    /* @__PURE__ */ jsx("option", { value: "Subscription", children: "Subscription" }),
                    /* @__PURE__ */ jsx("option", { value: "Perpetual", children: "Perpetual" })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "License Type" }),
              /* @__PURE__ */ jsxs(
                "select",
                {
                  value: formData.license_type,
                  onChange: (e) => setFormData({ ...formData, license_type: e.target.value }),
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white",
                  children: [
                    /* @__PURE__ */ jsx("option", { value: "Commercial", children: "Commercial" }),
                    /* @__PURE__ */ jsx("option", { value: "Enterprise", children: "Enterprise" }),
                    /* @__PURE__ */ jsx("option", { value: "Subscription", children: "Subscription" }),
                    /* @__PURE__ */ jsx("option", { value: "OEM", children: "OEM" }),
                    /* @__PURE__ */ jsx("option", { value: "Volume", children: "Volume" }),
                    /* @__PURE__ */ jsx("option", { value: "Open Source", children: "Open Source" }),
                    /* @__PURE__ */ jsx("option", { value: "Perpetual", children: "Perpetual" })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Total Seats" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "number",
                  min: "1",
                  required: true,
                  value: formData.total_purchased,
                  onChange: (e) => setFormData({ ...formData, total_purchased: parseInt(e.target.value, 10) || 1 }),
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 font-mono"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Used Seats" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "number",
                  min: "0",
                  max: formData.total_purchased,
                  required: true,
                  value: formData.used_seats,
                  onChange: (e) => setFormData({ ...formData, used_seats: parseInt(e.target.value, 10) || 0 }),
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 font-mono"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "License Key (Stored securely & masked)" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: formData.license_key,
                onChange: (e) => setFormData({ ...formData, license_key: e.target.value }),
                placeholder: editingLicense ? "(Leave blank to keep existing key)" : "e.g. XXXXX-XXXXX-XXXXX-XXXXX",
                className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 font-mono"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-3", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Purchase Date *" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "date",
                  required: true,
                  value: formData.purchase_date,
                  onChange: (e) => setFormData({ ...formData, purchase_date: e.target.value }),
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Expiry Date (Leave empty if perpetual)" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "date",
                  value: formData.expiry_date,
                  onChange: (e) => setFormData({ ...formData, expiry_date: e.target.value }),
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Total Cost (\u20B9 INR)" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "number",
                  min: "0",
                  value: formData.cost,
                  onChange: (e) => setFormData({ ...formData, cost: parseFloat(e.target.value) || 0 }),
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 font-mono"
                }
              )
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-3 pt-2 border-t border-slate-100", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-bold uppercase tracking-wider text-indigo-700 block", children: "3. Organization & Procurement" }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Department" }),
              /* @__PURE__ */ jsxs(
                "select",
                {
                  value: formData.department_id,
                  onChange: (e) => setFormData({ ...formData, department_id: e.target.value }),
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white",
                  children: [
                    /* @__PURE__ */ jsx("option", { value: "", children: "Unassigned / Plant Pool" }),
                    departments.map((d) => /* @__PURE__ */ jsx("option", { value: d.id, children: d.name }, d.id))
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Cost Center" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: formData.cost_center,
                  onChange: (e) => setFormData({ ...formData, cost_center: e.target.value }),
                  placeholder: "e.g. CC-IT-INFRA-01",
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "PO No" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: formData.po_number,
                  onChange: (e) => setFormData({ ...formData, po_number: e.target.value }),
                  placeholder: "e.g. PO-2025-0012",
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Invoice Number" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: formData.invoice_number,
                  onChange: (e) => setFormData({ ...formData, invoice_number: e.target.value }),
                  placeholder: "e.g. INV-2025-991",
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Supplier / Vendor" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: formData.vendor_name,
                  onChange: (e) => setFormData({ ...formData, vendor_name: e.target.value }),
                  placeholder: "e.g. Microsoft Licensing India",
                  className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "License Description & Notes" }),
            /* @__PURE__ */ jsx(
              "textarea",
              {
                rows: 2,
                value: formData.description,
                onChange: (e) => setFormData({ ...formData, description: e.target.value }),
                placeholder: "Provide scope, authorized machines, or deployment instructions...",
                className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 border-t border-slate-100 flex items-center justify-end gap-2", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowAddModal(false),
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
              children: submitting ? "Saving..." : editingLicense ? "Update License" : "Register License"
            }
          )
        ] })
      ] })
    ] }) }),
    showDetailModal && selectedLicense && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl max-w-3xl w-full p-6 shadow-xl border border-slate-200 my-8 space-y-4 text-xs", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-3 border-b border-slate-100", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
          /* @__PURE__ */ jsx("div", { className: "w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold flex items-center justify-center text-sm", children: /* @__PURE__ */ jsx(KeyRound, { className: "w-5 h-5" }) }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("h3", { className: "text-sm font-bold text-slate-900", children: selectedLicense.license.software_name }),
            /* @__PURE__ */ jsxs("span", { className: "font-mono text-indigo-700 font-semibold text-xs", children: [
              selectedLicense.license.license_code,
              " \xB7 v",
              selectedLicense.license.version
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => setShowDetailModal(false),
            className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100",
            children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" })
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-500 uppercase font-medium", children: "Publisher" }),
          /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 block truncate", children: selectedLicense.license.publisher })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-500 uppercase font-medium", children: "Category" }),
          /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 block truncate", children: selectedLicense.license.category_name })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-500 uppercase font-medium", children: "Model / Type" }),
          /* @__PURE__ */ jsxs("span", { className: "font-semibold text-slate-900 block truncate", children: [
            selectedLicense.license.license_model,
            " \xB7 ",
            selectedLicense.license.license_type
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-500 uppercase font-medium", children: "Capacity" }),
          /* @__PURE__ */ jsxs("span", { className: "font-mono font-bold text-slate-900 block", children: [
            selectedLicense.license.assigned_count,
            " / ",
            selectedLicense.license.total_purchased,
            " (",
            selectedLicense.license.available_count,
            " Free)"
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-500 uppercase font-medium", children: "Purchase Date" }),
          /* @__PURE__ */ jsx("span", { className: "font-mono text-slate-900 block", children: selectedLicense.license.purchase_date })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-500 uppercase font-medium", children: "Expiry Date" }),
          /* @__PURE__ */ jsx("span", { className: "font-mono text-slate-900 block", children: selectedLicense.license.expiry_date || "Perpetual" })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-500 uppercase font-medium", children: "Total Cost" }),
          /* @__PURE__ */ jsxs("span", { className: "font-mono font-bold text-slate-900 block", children: [
            "\u20B9",
            selectedLicense.license.cost?.toLocaleString() || 0
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-500 uppercase font-medium", children: "Plant & Cost Center" }),
          /* @__PURE__ */ jsxs("span", { className: "font-medium text-slate-900 block truncate", children: [
            selectedLicense.license.plant_name,
            " \xB7 ",
            selectedLicense.license.cost_center || "General"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-1.5", children: [
          /* @__PURE__ */ jsxs("h4", { className: "text-xs font-bold text-slate-900", children: [
            "Active & Historical Seat Allocations (",
            selectedLicense.assignments?.length || 0,
            ")"
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => {
                setShowDetailModal(false);
                onNavigate("/licenses/assignments");
              },
              className: "text-[11px] font-semibold text-indigo-600 hover:text-indigo-800",
              children: "Manage Seats \u2192"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-[11px]", children: [
          /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 border-b border-slate-200 font-semibold text-slate-600", children: /* @__PURE__ */ jsxs("tr", { children: [
            /* @__PURE__ */ jsx("th", { className: "p-2", children: "Employee / User" }),
            /* @__PURE__ */ jsx("th", { className: "p-2", children: "Linked Device" }),
            /* @__PURE__ */ jsx("th", { className: "p-2", children: "Assigned Date" }),
            /* @__PURE__ */ jsx("th", { className: "p-2", children: "Status" })
          ] }) }),
          /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: selectedLicense.assignments?.length ? selectedLicense.assignments.map((asg) => /* @__PURE__ */ jsxs("tr", { children: [
            /* @__PURE__ */ jsxs("td", { className: "p-2", children: [
              /* @__PURE__ */ jsx("span", { className: "font-medium text-slate-900 block", children: asg.employee_name || "Device Only" }),
              /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 font-mono", children: asg.employee_code })
            ] }),
            /* @__PURE__ */ jsxs("td", { className: "p-2", children: [
              /* @__PURE__ */ jsx("span", { className: "font-mono font-semibold text-indigo-700 block", children: asg.asset_number || "Unlinked" }),
              /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-500", children: asg.asset_name })
            ] }),
            /* @__PURE__ */ jsx("td", { className: "p-2 font-mono text-slate-600", children: asg.assignment_date }),
            /* @__PURE__ */ jsx("td", { className: "p-2", children: /* @__PURE__ */ jsx("span", { className: `px-1.5 py-0.5 rounded text-[10px] font-bold ${asg.status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`, children: asg.status }) })
          ] }, asg.id)) : /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 4, className: "p-4 text-center text-slate-400", children: "No seats currently allocated." }) }) })
        ] }) })
      ] }),
      selectedLicense.renewals?.length > 0 && /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h4", { className: "text-xs font-bold text-slate-900 pb-1.5", children: "Renewal Purchase History" }),
        /* @__PURE__ */ jsx("div", { className: "border border-slate-200 rounded-xl overflow-hidden text-[11px]", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left", children: [
          /* @__PURE__ */ jsx("thead", { className: "bg-slate-50 border-b border-slate-200 font-semibold text-slate-600", children: /* @__PURE__ */ jsxs("tr", { children: [
            /* @__PURE__ */ jsx("th", { className: "p-2", children: "Renewal Date" }),
            /* @__PURE__ */ jsx("th", { className: "p-2", children: "New Expiry" }),
            /* @__PURE__ */ jsx("th", { className: "p-2", children: "Cost" }),
            /* @__PURE__ */ jsx("th", { className: "p-2", children: "PO & Invoice" }),
            /* @__PURE__ */ jsx("th", { className: "p-2", children: "Authorized By" })
          ] }) }),
          /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: selectedLicense.renewals.map((rnw) => /* @__PURE__ */ jsxs("tr", { children: [
            /* @__PURE__ */ jsx("td", { className: "p-2 font-mono", children: rnw.renewal_date }),
            /* @__PURE__ */ jsx("td", { className: "p-2 font-mono font-bold text-slate-900", children: rnw.new_expiry_date }),
            /* @__PURE__ */ jsxs("td", { className: "p-2 font-mono", children: [
              "\u20B9",
              rnw.cost?.toLocaleString() || 0
            ] }),
            /* @__PURE__ */ jsxs("td", { className: "p-2 text-slate-600", children: [
              rnw.po_number || "\u2014",
              " / ",
              rnw.invoice_number || "\u2014"
            ] }),
            /* @__PURE__ */ jsx("td", { className: "p-2 text-slate-600", children: rnw.renewed_by_name })
          ] }, rnw.id)) })
        ] }) })
      ] })
    ] }) })
  ] });
};
export {
  LicenseInventory
};
