import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import {
  Printer,
  User,
  Wrench,
  CheckCircle2,
  Trash2,
  ArrowLeft,
  Pencil
} from "lucide-react";
import QRCode from "qrcode";
import { createAssetQrPayload } from "../utils/assetQr.js";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
import { StatusBadge, ConditionBadge } from "../components/StatusBadge.jsx";
import { PrintLabelModal } from "../components/PrintLabelModal.jsx";
import { TechnicalSpecificationEditorModal } from "../components/TechnicalSpecificationEditorModal.jsx";
import { TechnicalSpecificationValues } from "../components/TechnicalSpecificationFields.jsx";
import { AssetEditModal } from "../components/AssetEditModal.jsx";
const AssetDetail = ({ assetId, onNavigate, onBack }) => {
  const { user } = useAuth();
  const [asset, setAsset] = useState(null);
  const [assignmentHistory, setAssignmentHistory] = useState([]);
  const [maintenanceHistory, setMaintenanceHistory] = useState([]);
  const [auditHistory, setAuditHistory] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [disposalInfo, setDisposalInfo] = useState(null);
  const [assignedLicenses, setAssignedLicenses] = useState([]);
  const [technicalSpecificationFields, setTechnicalSpecificationFields] = useState([]);
  const [technicalSpecificationValues, setTechnicalSpecificationValues] = useState({});
  const [technicalSpecificationError, setTechnicalSpecificationError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [showRetireModal, setShowRetireModal] = useState(false);
  const [showSpecificationEditor, setShowSpecificationEditor] = useState(false);
  const [showAssetEditor, setShowAssetEditor] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [maintDesc, setMaintDesc] = useState("");
  const [maintPriority, setMaintPriority] = useState("Medium");
  const [maintParts, setMaintParts] = useState("");
  const [retireReason, setRetireReason] = useState("");
  const [disposalMethod, setDisposalMethod] = useState("Scrap / Recycling");
  const [scrapValue, setScrapValue] = useState(0);
  const [dataWipingConfirmed, setDataWipingConfirmed] = useState(false);
  const loadData = async () => {
    setLoading(true);
    try {
      const [res, licRes] = await Promise.all([
        api.getAsset(assetId),
        api.getLicensesByAsset(assetId).catch(() => ({ licenses: [] }))
      ]);
      const specificationResponse = res.asset?.category_id
        ? await api.getTechnicalSpecificationFields(res.asset.category_id)
          .then((fields) => ({ fields, error: null }))
          .catch((error) => ({ fields: [], error: error.message || "Could not load technical specification fields." }))
        : { fields: [], error: "Asset category is unavailable; technical specification fields could not be loaded." };
      setAsset(res.asset);
      setAssignmentHistory(res.assignmentHistory || []);
      setMaintenanceHistory(res.maintenanceHistory || []);
      setAuditHistory(res.auditHistory || []);
      setActivityLogs(res.activityLogs || []);
      setDisposalInfo(res.disposalInfo || null);
      setAssignedLicenses(licRes.licenses || []);
      setTechnicalSpecificationFields(specificationResponse.fields);
      setTechnicalSpecificationError(specificationResponse.error);
      try {
        const values = JSON.parse(res.asset?.custom_specs_json || "{}");
        if (!values || Array.isArray(values) || typeof values !== "object")
          throw new Error("Saved technical specifications are not a JSON object.");
        setTechnicalSpecificationValues(values);
      } catch {
        setTechnicalSpecificationValues({});
        setTechnicalSpecificationError("Saved technical specification data could not be read; it has been left unchanged.");
      }
      if (res.asset?.asset_number) {
        QRCode.toDataURL(createAssetQrPayload(res.asset), {
          width: 180,
          margin: 1,
          errorCorrectionLevel: "L",
          color: { dark: "#0f172a", light: "#ffffff" }
        }).then(setQrDataUrl).catch((qrError) => {
          console.error("Failed to generate full asset QR:", qrError);
          setActionError("Could not encode all asset details in a QR code.");
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [assetId]);
  const handleCreateMaintenance = async (e) => {
    e.preventDefault();
    if (!asset) return;
    setActionLoading(true);
    setActionError(null);
    try {
      await api.createMaintenanceTicket({
        asset_id: asset.id,
        problem_description: maintDesc,
        priority: maintPriority,
        spare_parts: maintParts || null
      });
      setShowMaintenanceModal(false);
      setMaintDesc("");
      loadData();
    } catch (err) {
      setActionError(err.message || "Failed to submit maintenance ticket");
    } finally {
      setActionLoading(false);
    }
  };
  const handleRetireAsset = async (e) => {
    e.preventDefault();
    if (!asset) return;
    setActionLoading(true);
    setActionError(null);
    try {
      await api.retireAsset(asset.id, {
        retirement_reason: retireReason,
        disposal_method: disposalMethod,
        scrap_value: scrapValue,
        data_wiping_confirmed: dataWipingConfirmed
      });
      setShowRetireModal(false);
      loadData();
    } catch (err) {
      setActionError(err.message || "Failed to retire asset");
    } finally {
      setActionLoading(false);
    }
  };
  const handleDeleteAsset = async () => {
    if (!asset || !window.confirm(`Delete asset ${asset.asset_number}? It will be removed from active inventory.`)) return;
    setActionLoading(true);
    setActionError(null);
    try {
      await api.deleteAsset(asset.id);
      onNavigate("/inventory");
    } catch (err) {
      setActionError(err.message || "Failed to delete asset.");
    } finally {
      setActionLoading(false);
    }
  };
  if (loading || !asset) {
    return /* @__PURE__ */ jsx("div", { className: "p-8 flex items-center justify-center min-h-[60vh]", children: /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center gap-3", children: [
      /* @__PURE__ */ jsx("div", { className: "w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" }),
      /* @__PURE__ */ jsx("span", { className: "text-xs text-slate-500", children: "Retrieving complete asset lifecycle records..." })
    ] }) });
  }
  const isRetired = asset.status === "Retired";
  const isAvailable = asset.status === "Available";
  const isAssigned = asset.status === "Assigned";
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-6", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: onBack,
            className: "p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors",
            children: /* @__PURE__ */ jsx(ArrowLeft, { className: "w-4 h-4" })
          }
        ),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2.5", children: [
            /* @__PURE__ */ jsx("span", { className: "text-lg font-bold font-mono tracking-tight text-indigo-600", children: asset.asset_number }),
            /* @__PURE__ */ jsx(StatusBadge, { status: asset.status }),
            /* @__PURE__ */ jsx(ConditionBadge, { condition: asset.condition })
          ] }),
          /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold text-slate-900 mt-0.5", children: asset.name })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        ["Admin", "IT Manager"].includes(user?.role || "") && /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            disabled: actionLoading,
            onClick: () => setShowAssetEditor(true),
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-xs transition-colors disabled:opacity-50",
            children: [
              /* @__PURE__ */ jsx(Pencil, { className: "w-3.5 h-3.5" }),
              /* @__PURE__ */ jsx("span", { children: "Edit Asset" })
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => setShowPrintModal(true),
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-xs transition-colors",
            children: [
              /* @__PURE__ */ jsx(Printer, { className: "w-3.5 h-3.5 text-slate-600" }),
              /* @__PURE__ */ jsx("span", { children: "Print QR Label" })
            ]
          }
        ),
        !isRetired && isAvailable && ["Admin", "IT Manager"].includes(user?.role || "") && /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => onNavigate("/assignments"),
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors",
            children: [
              /* @__PURE__ */ jsx(User, { className: "w-3.5 h-3.5" }),
              /* @__PURE__ */ jsx("span", { children: "Assign Asset" })
            ]
          }
        ),
        !isRetired && isAssigned && ["Admin", "IT Manager"].includes(user?.role || "") && /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => onNavigate("/assignments"),
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors",
            children: [
              /* @__PURE__ */ jsx(CheckCircle2, { className: "w-3.5 h-3.5" }),
              /* @__PURE__ */ jsx("span", { children: "Process Return" })
            ]
          }
        ),
        !isRetired && /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => setShowMaintenanceModal(true),
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors",
            children: [
              /* @__PURE__ */ jsx(Wrench, { className: "w-3.5 h-3.5" }),
              /* @__PURE__ */ jsx("span", { children: "Log Maintenance" })
            ]
          }
        ),
        !isRetired && (user?.role === "Admin" || user?.role === "IT Manager") && /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => setShowRetireModal(true),
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors",
            children: [
              /* @__PURE__ */ jsx(Trash2, { className: "w-3.5 h-3.5" }),
              /* @__PURE__ */ jsx("span", { children: "Decommission" })
            ]
          }
        ),
        user?.role === "Admin" && /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            disabled: actionLoading,
            onClick: handleDeleteAsset,
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors disabled:opacity-50",
            children: [
              /* @__PURE__ */ jsx(Trash2, { className: "w-3.5 h-3.5" }),
              /* @__PURE__ */ jsx("span", { children: "Delete Asset" })
            ]
          }
        )
      ] })
    ] }),
    actionError && /* @__PURE__ */ jsx("p", { role: "alert", className: "rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700", children: actionError }),
    /* @__PURE__ */ jsx("div", { className: "flex items-center gap-1 border-b border-slate-200 text-xs font-medium text-slate-600 overflow-x-auto", children: [
      { id: "overview", label: "Specifications & Ownership" },
      { id: "assignments", label: `Assignments (${assignmentHistory.length})` },
      { id: "licenses", label: `Software Licenses (${assignedLicenses.length})` },
      { id: "maintenance", label: `Maintenance (${maintenanceHistory.length})` },
      { id: "audits", label: `Audits (${auditHistory.length})` },
      { id: "activity", label: `Audit Trail (${activityLogs.length})` }
    ].map((tab) => /* @__PURE__ */ jsx(
      "button",
      {
        onClick: () => setActiveTab(tab.id),
        className: `px-4 py-2.5 border-b-2 font-semibold transition-colors whitespace-nowrap ${activeTab === tab.id ? "border-indigo-600 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-800"}`,
        children: tab.label
      },
      tab.id
    )) }),
    activeTab === "overview" && /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-6", children: [
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-8 space-y-6", children: [
        /* @__PURE__ */ jsxs("div", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs", children: [
          /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold uppercase tracking-wider text-slate-400 mb-4", children: "Hardware Identification" }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Manufacturer / Brand" }),
              /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 mt-0.5 block", children: asset.brand })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Model Name" }),
              /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 mt-0.5 block", children: asset.model })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Category" }),
              /* @__PURE__ */ jsxs("span", { className: "font-semibold text-slate-900 mt-0.5 block", children: [
                asset.category_name,
                " (",
                asset.category_type,
                ")"
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Serial Number" }),
              /* @__PURE__ */ jsx("span", { className: "font-mono font-semibold text-slate-900 mt-0.5 block", children: asset.serial_number || "N/A" })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Barcode" }),
              /* @__PURE__ */ jsx("span", { className: "font-mono font-semibold text-slate-900 mt-0.5 block", children: asset.barcode || "N/A" })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Registered On" }),
              /* @__PURE__ */ jsx("span", { className: "font-mono text-slate-600 mt-0.5 block", children: asset.created_at })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs", children: [
          /* @__PURE__ */ jsxs("div", { className: "mb-4 flex items-center justify-between", children: [
            /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold uppercase tracking-wider text-slate-400", children: "Technical Specifications" }),
            user?.role === "Admin" && /* @__PURE__ */ jsxs(
              "button",
              {
                type: "button",
                disabled: Boolean(technicalSpecificationError),
                onClick: () => setShowSpecificationEditor(true),
                className: "inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50",
                children: [
                  /* @__PURE__ */ jsx(Pencil, { className: "h-3.5 w-3.5" }),
                  "Edit specifications"
                ]
              }
            )
          ] }),
          technicalSpecificationError && /* @__PURE__ */ jsx("p", { role: "alert", className: "mb-3 text-xs text-rose-600", children: technicalSpecificationError }),
          /* @__PURE__ */ jsx(TechnicalSpecificationValues, {
            fields: technicalSpecificationFields,
            values: technicalSpecificationValues
          })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs", children: [
          /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold uppercase tracking-wider text-slate-400 mb-4", children: "Financial & Procurement Records" }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Purchase Cost" }),
              /* @__PURE__ */ jsxs("span", { className: "font-mono font-bold text-slate-900 mt-0.5 block", children: [
                "\u20B9",
                Number(asset.purchase_cost || 0).toLocaleString("en-IN")
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Purchase Date" }),
              /* @__PURE__ */ jsx("span", { className: "font-mono font-medium text-slate-700 mt-0.5 block", children: asset.purchase_date || "N/A" })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Vendor Supplier" }),
              /* @__PURE__ */ jsx("span", { className: "font-medium text-slate-900 mt-0.5 block", children: asset.vendor_name || "N/A" })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Purchase Order" }),
              /* @__PURE__ */ jsx("span", { className: "font-mono font-semibold text-indigo-600 mt-0.5 block", children: asset.po_number || "N/A" })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Invoice Number" }),
              /* @__PURE__ */ jsx("span", { className: "font-mono text-slate-700 mt-0.5 block", children: asset.invoice_number || "N/A" })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "AMC Coverage" }),
              /* @__PURE__ */ jsx("span", { className: "text-slate-700 mt-0.5 block", children: asset.amc_details || "Standard OEM" })
            ] })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-4 space-y-6", children: [
        /* @__PURE__ */ jsxs("div", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs text-center flex flex-col items-center", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3", children: "Scannable Asset Tag" }),
          /* @__PURE__ */ jsx("div", { className: "w-36 h-36 bg-white p-2 border-2 border-slate-200 rounded-xl shadow-xs flex items-center justify-center", children: qrDataUrl ? /* @__PURE__ */ jsx("img", { src: qrDataUrl, alt: `QR Code for ${asset.asset_number}`, className: "w-full h-full object-contain" }) : /* @__PURE__ */ jsx("div", { className: "w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" }) }),
          /* @__PURE__ */ jsx("span", { className: "font-mono font-bold text-sm text-slate-900 mt-2 block", children: asset.asset_number }),
          /* @__PURE__ */ jsxs(
            "button",
            {
              onClick: () => setShowPrintModal(true),
              className: "mt-3 text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1",
              children: [
                /* @__PURE__ */ jsx(Printer, { className: "w-3.5 h-3.5" }),
                /* @__PURE__ */ jsx("span", { children: "Print Physical Sticker" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs", children: [
          /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold uppercase tracking-wider text-slate-400 mb-3", children: "Current Custody" }),
          asset.assigned_employee_name ? /* @__PURE__ */ jsxs("div", { className: "space-y-2 text-xs", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsx("div", { className: "w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs", children: asset.assigned_employee_name.charAt(0) }),
              /* @__PURE__ */ jsxs("div", { children: [
                /* @__PURE__ */ jsx("span", { className: "font-bold text-slate-900 block", children: asset.assigned_employee_name }),
                /* @__PURE__ */ jsx("span", { className: "text-[11px] text-slate-500 block", children: asset.assigned_employee_dept })
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "pt-2 border-t border-slate-100 space-y-1 text-slate-600", children: [
              /* @__PURE__ */ jsxs("div", { children: [
                "Employee ID: ",
                /* @__PURE__ */ jsx("strong", { className: "font-mono text-slate-900", children: asset.assigned_employee_code })
              ] }),
              /* @__PURE__ */ jsxs("div", { children: [
                "Assigned Date: ",
                /* @__PURE__ */ jsx("span", { className: "font-mono", children: asset.assigned_date })
              ] }),
              asset.assigned_employee_email && /* @__PURE__ */ jsxs("div", { children: [
                "Email: ",
                asset.assigned_employee_email
              ] })
            ] })
          ] }) : /* @__PURE__ */ jsx("div", { className: "text-xs text-slate-400 italic", children: "Not currently allocated to any employee. Available in store for deployment." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs", children: [
          /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold uppercase tracking-wider text-slate-400 mb-3", children: "Physical Location" }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-2 text-xs", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Manufacturing Plant" }),
              /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 mt-0.5 block", children: asset.plant_name })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Building & Floor" }),
              /* @__PURE__ */ jsxs("span", { className: "text-slate-800 mt-0.5 block", children: [
                asset.location_building,
                ", ",
                asset.location_floor
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-slate-400 block", children: "Room / Rack" }),
              /* @__PURE__ */ jsxs("span", { className: "text-slate-800 mt-0.5 block", children: [
                asset.location_room,
                " ",
                asset.location_rack ? `(${asset.location_rack})` : ""
              ] })
            ] })
          ] })
        ] }),
        disposalInfo && /* @__PURE__ */ jsxs("div", { className: "bg-rose-50/50 p-5 rounded-xl border border-rose-200 shadow-xs", children: [
          /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold uppercase tracking-wider text-rose-700 mb-2", children: "Decommissioning & Scrap Log" }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-1.5 text-xs text-slate-700", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              "Reason: ",
              /* @__PURE__ */ jsx("strong", { className: "text-slate-900", children: disposalInfo.retirement_reason })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              "Disposal Method: ",
              /* @__PURE__ */ jsx("span", { children: disposalInfo.disposal_method })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              "Scrap Value: ",
              /* @__PURE__ */ jsxs("strong", { className: "font-mono", children: [
                "\u20B9",
                disposalInfo.scrap_value
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              "Approved By: ",
              /* @__PURE__ */ jsx("span", { children: disposalInfo.approved_by_name })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              "Data Wiping: ",
              /* @__PURE__ */ jsx("span", { className: "font-semibold text-emerald-700", children: disposalInfo.data_wiping_confirmed ? "Certified Wiped" : "N/A" })
            ] })
          ] })
        ] })
      ] })
    ] }),
    activeTab === "assignments" && /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: [
      /* @__PURE__ */ jsxs("div", { className: "px-5 py-4 border-b border-slate-200", children: [
        /* @__PURE__ */ jsx("h3", { className: "text-sm font-bold text-slate-900", children: "Historical Assignment Ledger" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Permanent record of all employees who have held custody of this asset." })
      ] }),
      /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs border-collapse", children: [
        /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold", children: [
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Employee" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Department" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Assignment Date" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Return Date" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Type" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Return Condition" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Assigned By" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Status" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: assignmentHistory.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 8, className: "py-8 text-center text-slate-400", children: "No historical assignments recorded." }) }) : assignmentHistory.map((asgn) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50", children: [
          /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
            /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 block", children: asgn.employee_name }),
            /* @__PURE__ */ jsx("span", { className: "font-mono text-[10px] text-slate-400", children: asgn.employee_code })
          ] }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600", children: asgn.employee_dept }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono text-slate-700", children: asgn.assignment_date }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono text-slate-700", children: asgn.actual_return_date || "Active Custody" }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600", children: asgn.assignment_type }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: asgn.return_condition ? /* @__PURE__ */ jsx(ConditionBadge, { condition: asgn.return_condition }) : /* @__PURE__ */ jsx("span", { className: "text-slate-400", children: "In Use" }) }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600", children: asgn.assigned_by_name }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx("span", { className: `px-2 py-0.5 rounded text-[10px] font-semibold ${asgn.status === "Active" ? "bg-blue-50 text-blue-700 border border-blue-200" : "bg-slate-100 text-slate-600"}`, children: asgn.status }) })
        ] }, asgn.id)) })
      ] })
    ] }),
    activeTab === "licenses" && /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: [
      /* @__PURE__ */ jsxs("div", { className: "px-5 py-4 border-b border-slate-200 flex items-center justify-between", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h3", { className: "text-sm font-bold text-slate-900", children: "Installed & Bound Software Licenses" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Operating systems, enterprise productivity, CAD, and security agent licenses allocated to this device." })
        ] }),
        user?.role === "Admin" && /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => onNavigate("/licenses/assignments"),
            className: "px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-2xs",
            children: "Allocate License Seat"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
        /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600", children: [
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Software Name" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "License Code" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Category" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Publisher" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Product Key" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Assigned Date" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Status" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: assignedLicenses.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 7, className: "py-8 text-center text-slate-400", children: "No software licenses currently assigned to this hardware asset." }) }) : assignedLicenses.map((lic) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50", children: [
          /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
            /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 block", children: lic.software_name }),
            /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-500 font-mono", children: [
              "v",
              lic.version
            ] })
          ] }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono font-bold text-indigo-700", children: lic.license_code }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600", children: lic.category_name }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600", children: lic.publisher }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono text-[11px] text-slate-500", children: lic.license_key }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono text-slate-700", children: lic.assignment_date }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx("span", { className: `px-2 py-0.5 rounded text-[10px] font-semibold ${lic.assignment_status === "Active" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-100 text-slate-600"}`, children: lic.assignment_status }) })
        ] }, lic.assignment_id)) })
      ] })
    ] }),
    activeTab === "maintenance" && /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: [
      /* @__PURE__ */ jsxs("div", { className: "px-5 py-4 border-b border-slate-200 flex items-center justify-between", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h3", { className: "text-sm font-bold text-slate-900", children: "Maintenance & Repair Tickets" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Service records, replaced components, and expenditure audits." })
        ] }),
        !isRetired && /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => setShowMaintenanceModal(true),
            className: "px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs",
            children: "Log Ticket"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs border-collapse", children: [
        /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold", children: [
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Ticket Number" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Problem Description" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Priority" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Reported Date" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Repair Cost" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Technician / Vendor" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Status" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: maintenanceHistory.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 7, className: "py-8 text-center text-slate-400", children: "No maintenance tickets logged for this asset." }) }) : maintenanceHistory.map((m) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50", children: [
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono font-bold text-rose-600", children: m.ticket_number }),
          /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 max-w-xs", children: [
            /* @__PURE__ */ jsx("span", { className: "font-medium text-slate-900 block truncate", children: m.problem_description }),
            m.resolution_notes && /* @__PURE__ */ jsxs("span", { className: "text-[10px] text-slate-500 block line-clamp-1 mt-0.5", children: [
              "Note: ",
              m.resolution_notes
            ] })
          ] }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx("span", { className: `px-2 py-0.5 rounded text-[10px] font-bold ${m.priority === "Critical" ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-700"}`, children: m.priority }) }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono text-slate-600", children: m.reported_date }),
          /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 font-mono font-semibold text-slate-900", children: [
            "\u20B9",
            Number(m.repair_cost || 0).toLocaleString("en-IN")
          ] }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600", children: m.assigned_technician_name || m.vendor_name || "In-House" }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx(StatusBadge, { status: m.status, size: "sm" }) })
        ] }, m.id)) })
      ] })
    ] }),
    activeTab === "audits" && /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: [
      /* @__PURE__ */ jsxs("div", { className: "px-5 py-4 border-b border-slate-200", children: [
        /* @__PURE__ */ jsx("h3", { className: "text-sm font-bold text-slate-900", children: "Physical Audit Verifications" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Historical physical verification scans performed by external and internal auditors." })
      ] }),
      /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs border-collapse", children: [
        /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold", children: [
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Audit Session" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Verification Status" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Scanned Date" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Condition" }),
          /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4", children: "Approver Notes" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: auditHistory.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 5, className: "py-8 text-center text-slate-400", children: "No physical audit verifications logged for this asset." }) }) : auditHistory.map((ai) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50", children: [
          /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 font-medium text-slate-900", children: [
            ai.audit_number,
            " \xB7 ",
            ai.audit_title
          ] }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx(StatusBadge, { status: ai.verification_status, size: "sm" }) }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono text-slate-600", children: ai.scanned_at || "Pending verification" }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: ai.condition ? /* @__PURE__ */ jsx(ConditionBadge, { condition: ai.condition }) : "N/A" }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600 max-w-sm truncate", children: ai.discrepancy_notes || "Physical inspection nominal" })
        ] }, ai.id)) })
      ] })
    ] }),
    activeTab === "activity" && /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs p-5", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-sm font-bold text-slate-900 mb-4", children: "Immutable Enterprise Audit Log" }),
      /* @__PURE__ */ jsx("div", { className: "space-y-4", children: activityLogs.length === 0 ? /* @__PURE__ */ jsx("div", { className: "text-center py-6 text-xs text-slate-400", children: "No activity logged." }) : activityLogs.map((log) => /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-3 pb-3 border-b border-slate-100 last:border-0 text-xs", children: [
        /* @__PURE__ */ jsx("div", { className: "w-2 h-2 rounded-full bg-indigo-600 mt-1.5 shrink-0" }),
        /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsx("span", { className: "font-bold text-slate-900", children: log.action }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] font-mono text-slate-400", children: log.timestamp })
          ] }),
          /* @__PURE__ */ jsx("p", { className: "text-slate-600 mt-0.5", children: log.remarks }),
          /* @__PURE__ */ jsxs("span", { className: "text-[10px] text-slate-400 block mt-0.5", children: [
            "Performed by: ",
            log.user_name
          ] })
        ] })
      ] }, log.id)) })
    ] }),
    showAssetEditor && /* @__PURE__ */ jsx(AssetEditModal, {
      asset,
      onClose: () => setShowAssetEditor(false),
      onSaved: loadData
    }),
    showSpecificationEditor && /* @__PURE__ */ jsx(TechnicalSpecificationEditorModal, {
      asset,
      fields: technicalSpecificationFields,
      onClose: () => setShowSpecificationEditor(false),
      onSaved: loadData
    }),
    showPrintModal && /* @__PURE__ */ jsx(PrintLabelModal, { asset, onClose: () => setShowPrintModal(false) }),
    showMaintenanceModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-md border border-slate-200", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Create Maintenance Ticket" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: 'Asset status will automatically switch to "Under Maintenance".' }),
      actionError && /* @__PURE__ */ jsx("div", { className: "mt-3 p-2.5 rounded bg-rose-50 border border-rose-200 text-xs text-rose-700", children: actionError }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleCreateMaintenance, className: "mt-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Problem Description *" }),
          /* @__PURE__ */ jsx(
            "textarea",
            {
              required: true,
              rows: 3,
              value: maintDesc,
              onChange: (e) => setMaintDesc(e.target.value),
              placeholder: "e.g. Broken screen backlight, intermittent thermal shutdown...",
              className: "w-full p-2 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Priority" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: maintPriority,
              onChange: (e) => setMaintPriority(e.target.value),
              className: "w-full p-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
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
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Spare Parts Needed" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: maintParts,
              onChange: (e) => setMaintParts(e.target.value),
              placeholder: "e.g. LCD assembly, replacement cooling fan",
              className: "w-full p-2 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 flex items-center justify-end gap-2 border-t border-slate-100", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowMaintenanceModal(false),
              className: "px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: actionLoading,
              className: "px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg",
              children: actionLoading ? "Creating Ticket..." : "Confirm Ticket"
            }
          )
        ] })
      ] })
    ] }) }),
    showRetireModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-md border border-slate-200", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-rose-600", children: "Decommission Asset" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Permanent retirement. The asset will remain in historical audit logs." }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleRetireAsset, className: "mt-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Retirement Reason *" }),
          /* @__PURE__ */ jsx(
            "textarea",
            {
              required: true,
              rows: 2,
              value: retireReason,
              onChange: (e) => setRetireReason(e.target.value),
              placeholder: "e.g. End of 4-year lifecycle, mother-board catastrophic failure...",
              className: "w-full p-2 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Disposal Method" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: disposalMethod,
              onChange: (e) => setDisposalMethod(e.target.value),
              className: "w-full p-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
              children: [
                /* @__PURE__ */ jsx("option", { value: "Certified E-Waste Recycling", children: "Certified E-Waste Recycling" }),
                /* @__PURE__ */ jsx("option", { value: "Sold for Scrap", children: "Sold for Scrap" }),
                /* @__PURE__ */ jsx("option", { value: "Returned to OEM Lease", children: "Returned to OEM Lease" }),
                /* @__PURE__ */ jsx("option", { value: "Employee Buyback", children: "Employee Buyback" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Salvage / Scrap Value (INR)" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "number",
              value: scrapValue,
              onChange: (e) => setScrapValue(Number(e.target.value)),
              className: "w-full p-2 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
            }
          )
        ] }),
        /* @__PURE__ */ jsx("div", { className: "pt-2", children: /* @__PURE__ */ jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "checkbox",
              checked: dataWipingConfirmed,
              onChange: (e) => setDataWipingConfirmed(e.target.checked),
              className: "w-4 h-4 text-indigo-600 rounded"
            }
          ),
          /* @__PURE__ */ jsx("span", { className: "text-xs font-medium text-slate-800", children: "NIST 800-88 Data Sanitization / Storage Wiping Confirmed" })
        ] }) }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 flex items-center justify-end gap-2 border-t border-slate-100", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowRetireModal(false),
              className: "px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: actionLoading,
              className: "px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg",
              children: actionLoading ? "Decommissioning..." : "Confirm Decommission"
            }
          )
        ] })
      ] })
    ] }) })
  ] });
};
export {
  AssetDetail
};
