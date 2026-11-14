import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import {
  Package,
  Search,
  Download,
  Plus,
  Printer,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Check,
  X,
  FileSpreadsheet,
  AlertCircle
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
import { StatusBadge, ConditionBadge } from "../components/StatusBadge.jsx";
import { PrintLabelModal } from "../components/PrintLabelModal.jsx";
const Inventory = ({ onNavigate }) => {
  const { user, selectedPlant } = useAuth();
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [totalPages, setTotalPages] = useState(1);
  const [totalAssets, setTotalAssets] = useState(0);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [conditionFilter, setConditionFilter] = useState("all");
  const [warrantyFilter, setWarrantyFilter] = useState("all");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("DESC");
  const [plants, setPlants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [printAsset, setPrintAsset] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    category_id: "",
    brand: "",
    model: "",
    serial_number: "",
    barcode: "",
    plant_id: "",
    location_id: "",
    condition: "New",
    purchase_date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
    purchase_cost: 0,
    vendor_id: "",
    po_number: "",
    warranty_start: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
    warranty_expiry: "",
    description: "",
    // Dynamic specifications
    processor: "",
    ram: "",
    storage: "",
    os: "",
    ip_address: "",
    mac_address: "",
    hostname: "",
    port_count: ""
  });
  const loadMetadata = async () => {
    try {
      const [pRes, cRes, lRes, vRes] = await Promise.all([
        api.getPlants(),
        api.getCategories(),
        api.getLocations(),
        api.getVendors()
      ]);
      setPlants(pRes.plants || []);
      setCategories(cRes.categories || []);
      setLocations(lRes.locations || []);
      setVendors(vRes.vendors || []);
      if (cRes.categories?.length > 0) {
        setFormData((prev) => ({ ...prev, category_id: cRes.categories[0].id }));
      }
      if (pRes.plants?.length > 0) {
        const defaultPlant = user?.plant_id || pRes.plants[0].id;
        setFormData((prev) => ({ ...prev, plant_id: defaultPlant }));
      }
    } catch (err) {
      console.error(err);
    }
  };
  const loadAssets = async () => {
    setLoading(true);
    try {
      const params = {
        page: String(page),
        limit: String(limit),
        sort_by: sortBy,
        sort_order: sortOrder
      };
      if (selectedPlant !== "all") params.plant_id = selectedPlant;
      if (categoryFilter !== "all") params.category_id = categoryFilter;
      if (statusFilter !== "all") params.status = statusFilter;
      if (conditionFilter !== "all") params.condition = conditionFilter;
      if (warrantyFilter !== "all") params.warranty_status = warrantyFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.getAssets(params);
      setAssets(res.assets || []);
      setTotalPages(res.pagination?.totalPages || 1);
      setTotalAssets(res.pagination?.total || 0);
    } catch (err) {
      console.error("Failed to load assets", err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadMetadata();
  }, []);
  useEffect(() => {
    loadAssets();
  }, [page, limit, categoryFilter, statusFilter, conditionFilter, warrantyFilter, selectedPlant, sortBy, sortOrder]);
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      loadAssets();
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateLoading(true);
    setCreateError(null);
    try {
      const res = await api.createAsset(formData);
      setShowCreateModal(false);
      setFormData({
        name: "",
        category_id: categories[0]?.id || "",
        brand: "",
        model: "",
        serial_number: "",
        barcode: "",
        plant_id: user?.plant_id || plants[0]?.id || "",
        location_id: "",
        condition: "New",
        purchase_date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
        purchase_cost: 0,
        vendor_id: "",
        po_number: "",
        warranty_start: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
        warranty_expiry: "",
        description: "",
        processor: "",
        ram: "",
        storage: "",
        os: "",
        ip_address: "",
        mac_address: "",
        hostname: "",
        port_count: ""
      });
      loadAssets();
      if (res.asset) {
        onNavigate(`/inventory/${res.asset.id}`);
      }
    } catch (err) {
      setCreateError(err.message || "Failed to create asset");
    } finally {
      setCreateLoading(false);
    }
  };
  const handleExport = (format) => {
    const params = new URLSearchParams({
      format,
      ...selectedPlant !== "all" ? { plant_id: selectedPlant } : {},
      ...categoryFilter !== "all" ? { category_id: categoryFilter } : {},
      ...statusFilter !== "all" ? { status: statusFilter } : {}
    });
    window.open(`/api/assets/export?${params.toString()}`, "_blank");
  };
  const selectedCategoryObj = categories.find((c) => c.id === formData.category_id);
  const isNetworkEquipment = selectedCategoryObj?.type === "Network";
  const isComputing = selectedCategoryObj?.name === "Laptop" || selectedCategoryObj?.name === "Desktop" || selectedCategoryObj?.name === "Workstation" || selectedCategoryObj?.name === "Server";
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Master Asset Inventory" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Physical hardware repository with verified serial numbers, locations, and real-time status." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsx("div", { className: "relative group", children: /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => handleExport("xlsx"),
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-xs transition-colors",
            children: [
              /* @__PURE__ */ jsx(FileSpreadsheet, { className: "w-3.5 h-3.5 text-emerald-600" }),
              /* @__PURE__ */ jsx("span", { children: "Export Excel" })
            ]
          }
        ) }),
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => handleExport("csv"),
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-xs transition-colors",
            children: [
              /* @__PURE__ */ jsx(Download, { className: "w-3.5 h-3.5 text-slate-500" }),
              /* @__PURE__ */ jsx("span", { children: "CSV" })
            ]
          }
        ),
        (user?.role === "Super Admin" || user?.role === "IT Administrator" || user?.role === "IT Engineer" || user?.role === "Store Manager") && /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => setShowCreateModal(true),
            className: "inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors cursor-pointer",
            children: [
              /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
              /* @__PURE__ */ jsx("span", { children: "Register Asset" })
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 md:grid-cols-12 gap-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "md:col-span-4 relative", children: [
          /* @__PURE__ */ jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-2.5" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: search,
              onChange: (e) => setSearch(e.target.value),
              placeholder: "Search Asset No (DX-IT-...), Serial, Model, Custodian...",
              className: "w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "md:col-span-2", children: /* @__PURE__ */ jsxs(
          "select",
          {
            value: categoryFilter,
            onChange: (e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            },
            className: "w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500",
            children: [
              /* @__PURE__ */ jsx("option", { value: "all", children: "All Categories" }),
              categories.map((c) => /* @__PURE__ */ jsx("option", { value: c.id, children: c.name }, c.id))
            ]
          }
        ) }),
        /* @__PURE__ */ jsx("div", { className: "md:col-span-2", children: /* @__PURE__ */ jsxs(
          "select",
          {
            value: statusFilter,
            onChange: (e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            },
            className: "w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500",
            children: [
              /* @__PURE__ */ jsx("option", { value: "all", children: "All Statuses" }),
              /* @__PURE__ */ jsx("option", { value: "Available", children: "Available" }),
              /* @__PURE__ */ jsx("option", { value: "Assigned", children: "Assigned" }),
              /* @__PURE__ */ jsx("option", { value: "Reserved", children: "Reserved" }),
              /* @__PURE__ */ jsx("option", { value: "Under Maintenance", children: "Under Maintenance" }),
              /* @__PURE__ */ jsx("option", { value: "Damaged", children: "Damaged" }),
              /* @__PURE__ */ jsx("option", { value: "Retired", children: "Retired" })
            ]
          }
        ) }),
        /* @__PURE__ */ jsx("div", { className: "md:col-span-2", children: /* @__PURE__ */ jsxs(
          "select",
          {
            value: conditionFilter,
            onChange: (e) => {
              setConditionFilter(e.target.value);
              setPage(1);
            },
            className: "w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500",
            children: [
              /* @__PURE__ */ jsx("option", { value: "all", children: "All Conditions" }),
              /* @__PURE__ */ jsx("option", { value: "New", children: "New" }),
              /* @__PURE__ */ jsx("option", { value: "Good", children: "Good" }),
              /* @__PURE__ */ jsx("option", { value: "Fair", children: "Fair" }),
              /* @__PURE__ */ jsx("option", { value: "Poor", children: "Poor" }),
              /* @__PURE__ */ jsx("option", { value: "Damaged", children: "Damaged" })
            ]
          }
        ) }),
        /* @__PURE__ */ jsx("div", { className: "md:col-span-2", children: /* @__PURE__ */ jsxs(
          "select",
          {
            value: warrantyFilter,
            onChange: (e) => {
              setWarrantyFilter(e.target.value);
              setPage(1);
            },
            className: "w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500",
            children: [
              /* @__PURE__ */ jsx("option", { value: "all", children: "Warranty: All" }),
              /* @__PURE__ */ jsx("option", { value: "active", children: "Active Warranty" }),
              /* @__PURE__ */ jsx("option", { value: "expiring_soon", children: "Expiring in 60 Days" }),
              /* @__PURE__ */ jsx("option", { value: "expired", children: "Expired Warranty" })
            ]
          }
        ) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxs("span", { children: [
            "Showing ",
            /* @__PURE__ */ jsx("strong", { className: "text-slate-900 font-mono", children: assets.length }),
            " of ",
            /* @__PURE__ */ jsx("strong", { className: "text-slate-900 font-mono", children: totalAssets }),
            " total registered assets"
          ] }),
          (categoryFilter !== "all" || statusFilter !== "all" || conditionFilter !== "all" || warrantyFilter !== "all" || search) && /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => {
                setCategoryFilter("all");
                setStatusFilter("all");
                setConditionFilter("all");
                setWarrantyFilter("all");
                setSearch("");
                setPage(1);
              },
              className: "text-xs text-indigo-600 hover:text-indigo-800 font-medium underline",
              children: "Reset filters"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] text-slate-400", children: "Rows per page:" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: limit,
              onChange: (e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              },
              className: "px-2 py-0.5 text-xs border border-slate-200 rounded bg-white text-slate-700",
              children: [
                /* @__PURE__ */ jsx("option", { value: "25", children: "25" }),
                /* @__PURE__ */ jsx("option", { value: "50", children: "50" }),
                /* @__PURE__ */ jsx("option", { value: "100", children: "100" })
              ]
            }
          )
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: [
      /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
        /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold select-none", children: [
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4 font-bold", children: "Asset Number" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Asset Details" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Category" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Plant & Location" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Current Custodian" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Status" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Condition" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Warranty" }),
          /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Actions" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: loading ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 9, className: "py-12 text-center text-slate-400", children: /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center justify-center gap-2", children: [
          /* @__PURE__ */ jsx("div", { className: "w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" }),
          /* @__PURE__ */ jsx("span", { children: "Loading physical asset inventory..." })
        ] }) }) }) : assets.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsxs("td", { colSpan: 9, className: "py-12 text-center text-slate-400", children: [
          /* @__PURE__ */ jsx(Package, { className: "w-8 h-8 text-slate-300 mx-auto mb-2" }),
          /* @__PURE__ */ jsx("p", { className: "font-semibold text-slate-700", children: "No assets match your search parameters" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-400 mt-1", children: "Try adjusting the plant or status filters above." })
        ] }) }) : assets.map((asset) => {
          const isExpiringSoon = asset.warranty_expiry && new Date(asset.warranty_expiry) <= new Date(Date.now() + 60 * 864e5) && new Date(asset.warranty_expiry) >= /* @__PURE__ */ new Date();
          const isExpired = asset.warranty_expiry && new Date(asset.warranty_expiry) < /* @__PURE__ */ new Date();
          return /* @__PURE__ */ jsxs(
            "tr",
            {
              onClick: () => onNavigate(`/inventory/${asset.id}`),
              className: "hover:bg-slate-50/80 transition-colors cursor-pointer group",
              children: [
                /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
                  /* @__PURE__ */ jsx("div", { className: "flex items-center gap-2", children: /* @__PURE__ */ jsx("span", { className: "font-mono font-bold text-indigo-600 group-hover:underline", children: asset.asset_number }) }),
                  /* @__PURE__ */ jsxs("span", { className: "text-[10px] text-slate-400 block font-mono", children: [
                    "SN: ",
                    asset.serial_number || "N/A"
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 min-w-[180px]", children: [
                  /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 block truncate", children: asset.name }),
                  /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-500 block truncate", children: [
                    asset.brand,
                    " ",
                    asset.model
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 text-slate-700 whitespace-nowrap", children: [
                  /* @__PURE__ */ jsx("span", { className: "font-medium", children: asset.category_name }),
                  /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 block", children: asset.category_type })
                ] }),
                /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 text-slate-600 min-w-[160px]", children: [
                  /* @__PURE__ */ jsx("span", { className: "font-medium text-slate-800 block truncate", children: asset.plant_name }),
                  /* @__PURE__ */ jsx("span", { className: "text-[11px] text-slate-400 block truncate", children: asset.location_room ? `${asset.location_room} ${asset.location_rack ? `(${asset.location_rack})` : ""}` : "Location unassigned" })
                ] }),
                /* @__PURE__ */ jsx("td", { className: "py-3 px-4 min-w-[150px]", children: asset.assigned_employee_name ? /* @__PURE__ */ jsxs("div", { children: [
                  /* @__PURE__ */ jsx("span", { className: "font-medium text-slate-900 block truncate", children: asset.assigned_employee_name }),
                  /* @__PURE__ */ jsx("span", { className: "text-[10px] font-mono text-slate-400 block", children: asset.assigned_employee_code || asset.assigned_employee_dept })
                ] }) : /* @__PURE__ */ jsx("span", { className: "text-slate-400 italic", children: "Unallocated" }) }),
                /* @__PURE__ */ jsx("td", { className: "py-3 px-4 whitespace-nowrap", children: /* @__PURE__ */ jsx(StatusBadge, { status: asset.status, size: "sm" }) }),
                /* @__PURE__ */ jsx("td", { className: "py-3 px-4 whitespace-nowrap", children: /* @__PURE__ */ jsx(ConditionBadge, { condition: asset.condition }) }),
                /* @__PURE__ */ jsx("td", { className: "py-3 px-4 whitespace-nowrap text-[11px]", children: asset.warranty_expiry ? /* @__PURE__ */ jsxs("div", { children: [
                  /* @__PURE__ */ jsx("span", { className: `font-mono ${isExpired ? "text-rose-600 font-semibold" : isExpiringSoon ? "text-amber-600 font-semibold" : "text-slate-600"}`, children: asset.warranty_expiry }),
                  isExpiringSoon && /* @__PURE__ */ jsx("span", { className: "block text-[9px] text-amber-600 font-bold", children: "EXPIRING SOON" }),
                  isExpired && /* @__PURE__ */ jsx("span", { className: "block text-[9px] text-rose-600 font-bold", children: "EXPIRED" })
                ] }) : /* @__PURE__ */ jsx("span", { className: "text-slate-400", children: "N/A" }) }),
                /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-right whitespace-nowrap", onClick: (e) => e.stopPropagation(), children: /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-end gap-1.5", children: [
                  /* @__PURE__ */ jsx(
                    "button",
                    {
                      onClick: () => setPrintAsset(asset),
                      title: "Print Industrial Label",
                      className: "p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-md transition-colors",
                      children: /* @__PURE__ */ jsx(Printer, { className: "w-3.5 h-3.5" })
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    "button",
                    {
                      onClick: () => onNavigate(`/inventory/${asset.id}`),
                      title: "Open Detail View",
                      className: "p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors",
                      children: /* @__PURE__ */ jsx(ExternalLink, { className: "w-3.5 h-3.5" })
                    }
                  )
                ] }) })
              ]
            },
            asset.id
          );
        }) })
      ] }) }),
      /* @__PURE__ */ jsxs("div", { className: "p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500", children: [
        /* @__PURE__ */ jsxs("span", { children: [
          "Page ",
          /* @__PURE__ */ jsx("strong", { className: "text-slate-800 font-mono", children: page }),
          " of ",
          /* @__PURE__ */ jsx("strong", { className: "text-slate-800 font-mono", children: totalPages })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => setPage((p) => Math.max(1, p - 1)),
              disabled: page <= 1,
              className: "p-1 rounded border border-slate-200 text-slate-600 hover:bg-white disabled:opacity-40 transition-colors",
              children: /* @__PURE__ */ jsx(ChevronLeft, { className: "w-4 h-4" })
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => setPage((p) => Math.min(totalPages, p + 1)),
              disabled: page >= totalPages,
              className: "p-1 rounded border border-slate-200 text-slate-600 hover:bg-white disabled:opacity-40 transition-colors",
              children: /* @__PURE__ */ jsx(ChevronRight, { className: "w-4 h-4" })
            }
          )
        ] })
      ] })
    ] }),
    printAsset && /* @__PURE__ */ jsx(PrintLabelModal, { asset: printAsset, onClose: () => setPrintAsset(null) }),
    showCreateModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-2xl my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-150", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Register Physical Asset" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Backend will auto-generate an immutable unique asset number (DX-IT-XXXXXX)." })
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => setShowCreateModal(false),
            className: "p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/50",
            children: /* @__PURE__ */ jsx(X, { className: "w-5 h-5" })
          }
        )
      ] }),
      createError && /* @__PURE__ */ jsxs("div", { className: "mx-6 mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2", children: [
        /* @__PURE__ */ jsx(AlertCircle, { className: "w-4 h-4 text-rose-600 shrink-0" }),
        /* @__PURE__ */ jsx("span", { children: createError })
      ] }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleCreateSubmit, className: "p-6 space-y-4 max-h-[75vh] overflow-y-auto", children: [
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4", children: [
          /* @__PURE__ */ jsxs("div", { className: "md:col-span-2", children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Asset Name *" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                required: true,
                value: formData.name,
                onChange: (e) => setFormData({ ...formData, name: e.target.value }),
                placeholder: "e.g. ThinkPad T14 Enterprise Work Laptop",
                className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Asset Category *" }),
            /* @__PURE__ */ jsx(
              "select",
              {
                required: true,
                value: formData.category_id,
                onChange: (e) => setFormData({ ...formData, category_id: e.target.value }),
                className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
                children: categories.map((c) => /* @__PURE__ */ jsxs("option", { value: c.id, children: [
                  c.name,
                  " (",
                  c.type,
                  ")"
                ] }, c.id))
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Plant Location *" }),
            /* @__PURE__ */ jsx(
              "select",
              {
                required: true,
                value: formData.plant_id,
                onChange: (e) => setFormData({ ...formData, plant_id: e.target.value }),
                className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
                children: plants.map((p) => /* @__PURE__ */ jsx("option", { value: p.id, children: p.name }, p.id))
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Brand *" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                required: true,
                value: formData.brand,
                onChange: (e) => setFormData({ ...formData, brand: e.target.value }),
                placeholder: "e.g. Lenovo, Dell, Cisco, Apple",
                className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Model *" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                required: true,
                value: formData.model,
                onChange: (e) => setFormData({ ...formData, model: e.target.value }),
                placeholder: "e.g. ThinkPad T14 Gen 4 / Catalyst 9300",
                className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Manufacturer Serial Number" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: formData.serial_number,
                onChange: (e) => setFormData({ ...formData, serial_number: e.target.value }),
                placeholder: "e.g. SN-LEN-2026-90412",
                className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Manufacturer Barcode" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: formData.barcode,
                onChange: (e) => setFormData({ ...formData, barcode: e.target.value }),
                placeholder: "e.g. 890123456789",
                className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Physical Room / Rack" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: formData.location_id,
                onChange: (e) => setFormData({ ...formData, location_id: e.target.value }),
                className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "", children: "Select location..." }),
                  locations.filter((l) => !formData.plant_id || l.plant_id === formData.plant_id).map((l) => /* @__PURE__ */ jsxs("option", { value: l.id, children: [
                    l.building,
                    " - ",
                    l.room,
                    " ",
                    l.rack ? `(${l.rack})` : ""
                  ] }, l.id))
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Physical Condition" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: formData.condition,
                onChange: (e) => setFormData({ ...formData, condition: e.target.value }),
                className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "New", children: "New" }),
                  /* @__PURE__ */ jsx("option", { value: "Good", children: "Good" }),
                  /* @__PURE__ */ jsx("option", { value: "Fair", children: "Fair" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Purchase Cost (INR)" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "number",
                value: formData.purchase_cost,
                onChange: (e) => setFormData({ ...formData, purchase_cost: Number(e.target.value) }),
                className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Vendor / Supplier" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: formData.vendor_id,
                onChange: (e) => setFormData({ ...formData, vendor_id: e.target.value }),
                className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "", children: "Select vendor..." }),
                  vendors.map((v) => /* @__PURE__ */ jsx("option", { value: v.id, children: v.name }, v.id))
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Purchase Date" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "date",
                value: formData.purchase_date,
                onChange: (e) => setFormData({ ...formData, purchase_date: e.target.value }),
                className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Warranty Expiry Date" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "date",
                value: formData.warranty_expiry,
                onChange: (e) => setFormData({ ...formData, warranty_expiry: e.target.value }),
                className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-4 border-t border-slate-200", children: [
          /* @__PURE__ */ jsxs("h4", { className: "text-xs font-bold uppercase tracking-wider text-slate-700 mb-3", children: [
            "Technical Specifications (",
            selectedCategoryObj?.name || "Device",
            ")"
          ] }),
          isComputing && /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-slate-600 mb-0.5", children: "Processor (CPU)" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: formData.processor,
                  onChange: (e) => setFormData({ ...formData, processor: e.target.value }),
                  placeholder: "e.g. Intel Core i7-1365U / M3 Pro",
                  className: "w-full px-2.5 py-1 text-xs border border-slate-300 rounded text-slate-900"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-slate-600 mb-0.5", children: "System Memory (RAM)" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: formData.ram,
                  onChange: (e) => setFormData({ ...formData, ram: e.target.value }),
                  placeholder: "e.g. 32GB DDR5",
                  className: "w-full px-2.5 py-1 text-xs border border-slate-300 rounded text-slate-900"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-slate-600 mb-0.5", children: "Primary Storage" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: formData.storage,
                  onChange: (e) => setFormData({ ...formData, storage: e.target.value }),
                  placeholder: "e.g. 1TB NVMe SSD",
                  className: "w-full px-2.5 py-1 text-xs border border-slate-300 rounded text-slate-900"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-slate-600 mb-0.5", children: "Operating System" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: formData.os,
                  onChange: (e) => setFormData({ ...formData, os: e.target.value }),
                  placeholder: "e.g. Windows 11 Pro 64-bit",
                  className: "w-full px-2.5 py-1 text-xs border border-slate-300 rounded text-slate-900"
                }
              )
            ] })
          ] }),
          isNetworkEquipment && /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-slate-600 mb-0.5", children: "Port Count" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "number",
                  value: formData.port_count,
                  onChange: (e) => setFormData({ ...formData, port_count: e.target.value }),
                  placeholder: "e.g. 24 or 48",
                  className: "w-full px-2.5 py-1 text-xs border border-slate-300 rounded text-slate-900 font-mono"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-slate-600 mb-0.5", children: "IP Address" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: formData.ip_address,
                  onChange: (e) => setFormData({ ...formData, ip_address: e.target.value }),
                  placeholder: "e.g. 10.10.1.254",
                  className: "w-full px-2.5 py-1 text-xs border border-slate-300 rounded text-slate-900 font-mono"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-slate-600 mb-0.5", children: "MAC Address" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: formData.mac_address,
                  onChange: (e) => setFormData({ ...formData, mac_address: e.target.value }),
                  placeholder: "e.g. 00:1A:2B:3C:4D:5E",
                  className: "w-full px-2.5 py-1 text-xs border border-slate-300 rounded text-slate-900 font-mono"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-[11px] font-semibold text-slate-600 mb-0.5", children: "Hostname" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "text",
                  value: formData.hostname,
                  onChange: (e) => setFormData({ ...formData, hostname: e.target.value }),
                  placeholder: "e.g. DXN-SW-CORE-01",
                  className: "w-full px-2.5 py-1 text-xs border border-slate-300 rounded text-slate-900 font-mono"
                }
              )
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-4 border-t border-slate-200 flex items-center justify-end gap-3", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowCreateModal(false),
              className: "px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: createLoading,
              className: "inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm disabled:opacity-50",
              children: createLoading ? /* @__PURE__ */ jsxs(Fragment, { children: [
                /* @__PURE__ */ jsx("div", { className: "w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" }),
                /* @__PURE__ */ jsx("span", { children: "Registering..." })
              ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
                /* @__PURE__ */ jsx(Check, { className: "w-4 h-4" }),
                /* @__PURE__ */ jsx("span", { children: "Confirm & Register Asset" })
              ] })
            }
          )
        ] })
      ] })
    ] }) })
  ] });
};
export {
  Inventory
};
