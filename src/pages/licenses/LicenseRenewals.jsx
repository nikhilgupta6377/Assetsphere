import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import {
  RefreshCw,
  X,
  AlertCircle
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext.jsx";
import { api } from "../../services/api.js";
const LicenseRenewals = ({ onNavigate }) => {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("30days");
  const [vendors, setVendors] = useState([]);
  const [showRenewModal, setShowRenewModal] = useState(false);
  const [selectedLicense, setSelectedLicense] = useState(null);
  const [renewalForm, setRenewalForm] = useState({
    new_expiry_date: "",
    cost: 0,
    vendor_id: "",
    po_number: "",
    invoice_number: "",
    remarks: "Annual renewal agreement signed"
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [res, vendorRes] = await Promise.all([
        api.getLicenseRenewals({
          filter
        }),
        api.getVendors()
      ]);
      setItems(res.items || []);
      setVendors(vendorRes.vendors || []);
    } catch (err) {
      console.error("Failed to load renewals:", err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [filter]);
  const handleOpenRenew = (lic) => {
    setSelectedLicense(lic);
    const currentExp = lic.expiry_date ? new Date(lic.expiry_date) : /* @__PURE__ */ new Date();
    const nextYear = new Date(currentExp);
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    setRenewalForm({
      new_expiry_date: nextYear.toISOString().split("T")[0],
      cost: lic.cost || 0,
      vendor_id: lic.vendor_id || vendors[0]?.id || "",
      po_number: `PO-RNW-${Date.now().toString().slice(-4)}`,
      invoice_number: `INV-RNW-${Date.now().toString().slice(-4)}`,
      remarks: "Authorized license renewal agreement"
    });
    setFormError(null);
    setShowRenewModal(true);
  };
  const handleRenewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedLicense) return;
    setSubmitting(true);
    setFormError(null);
    try {
      await api.renewLicense(selectedLicense.id, renewalForm);
      setShowRenewModal(false);
      loadData();
    } catch (err) {
      setFormError(err.message || "Failed to renew license");
    } finally {
      setSubmitting(false);
    }
  };
  const handleReviewApproval = async (id, decision) => {
    try {
      await api.reviewLicenseRenewalApproval(id, { decision, remarks: "" });
      await loadData();
    } catch (err) {
      alert(err.message || "Failed to review renewal approval");
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsx("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "License Expiry & Renewal Management" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Automated expiry timeline tracking, procurement renewal workflow, cost logging, and extension approvals." })
    ] }) }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-1.5 text-xs", children: [
      /* @__PURE__ */ jsx(
        "button",
        {
          onClick: () => setFilter("expired"),
          className: `px-3 py-1.5 rounded-lg font-medium transition-colors ${filter === "expired" ? "bg-rose-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"}`,
          children: "Expired"
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          onClick: () => setFilter("7days"),
          className: `px-3 py-1.5 rounded-lg font-medium transition-colors ${filter === "7days" ? "bg-amber-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"}`,
          children: "Expiring in 7 Days"
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          onClick: () => setFilter("15days"),
          className: `px-3 py-1.5 rounded-lg font-medium transition-colors ${filter === "15days" ? "bg-amber-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"}`,
          children: "Expiring in 15 Days"
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          onClick: () => setFilter("30days"),
          className: `px-3 py-1.5 rounded-lg font-medium transition-colors ${filter === "30days" ? "bg-indigo-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"}`,
          children: "Expiring in 30 Days"
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          onClick: () => setFilter("60days"),
          className: `px-3 py-1.5 rounded-lg font-medium transition-colors ${filter === "60days" ? "bg-indigo-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"}`,
          children: "Expiring in 60 Days"
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          onClick: () => setFilter("pending"),
          className: `px-3 py-1.5 rounded-lg font-medium transition-colors ${filter === "pending" ? "bg-orange-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"}`,
          children: "Renewal Pending"
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          onClick: () => setFilter("active"),
          className: `px-3 py-1.5 rounded-lg font-medium transition-colors ${filter === "active" ? "bg-emerald-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"}`,
          children: "Healthy (>60 Days)"
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          onClick: () => setFilter("all"),
          className: `px-3 py-1.5 rounded-lg font-medium transition-colors ${filter === "all" ? "bg-slate-800 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"}`,
          children: "All Scheduled Expiries"
        }
      )
    ] }),
    /* @__PURE__ */ jsx("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-600", children: [
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "License Code" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Software & Version" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "PO No" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Category" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Plant" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Expiry Date" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Days Remaining" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Used / Total Seats" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3", children: "Status" }),
        /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3 text-right", children: "Renewal Action" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: loading ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 10, className: "py-8 text-center text-slate-400", children: "Loading renewal schedule..." }) }) : items.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 10, className: "py-8 text-center text-slate-400", children: "No software licenses found matching this filter window." }) }) : items.map((lic) => {
        const days = lic.days_remaining;
        const isExpired = days < 0;
        const requiresApproval = days >= 0 && days <= 30;
        const isRenewalApproved = lic.renewal_approval?.status === "Approved";
        return /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/60 transition-colors", children: [
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 font-mono font-bold text-indigo-700 whitespace-nowrap", children: lic.license_code }),
          /* @__PURE__ */ jsxs("td", { className: "py-2.5 px-3", children: [
            /* @__PURE__ */ jsx("div", { className: "font-semibold text-slate-900", children: lic.software_name }),
            /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-500 font-mono", children: [
              "v",
              lic.version,
              " \xB7 ",
              lic.publisher
            ] })
          ] }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap", children: lic.po_number || "—" }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 text-slate-600 whitespace-nowrap", children: lic.category_name }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 text-slate-600 whitespace-nowrap", children: lic.plant_name }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 font-mono text-[11px] font-bold text-slate-900 whitespace-nowrap", children: lic.expiry_date }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 whitespace-nowrap", children: /* @__PURE__ */ jsx("span", { className: `px-2 py-0.5 rounded text-[10px] font-bold ${isExpired ? "bg-rose-100 text-rose-800" : days <= 15 ? "bg-amber-100 text-amber-800" : days <= 30 ? "bg-blue-100 text-blue-800" : "bg-emerald-100 text-emerald-800"}`, children: isExpired ? `Expired ${Math.abs(days)}d ago` : `${days} days left` }) }),
          /* @__PURE__ */ jsxs("td", { className: "py-2.5 px-3 font-mono tabular-nums whitespace-nowrap", children: [
            /* @__PURE__ */ jsx("strong", { className: "text-slate-900", children: lic.assigned_count }),
            " / ",
            lic.total_purchased
          ] }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 whitespace-nowrap", children: /* @__PURE__ */ jsx("span", { className: `px-2 py-0.5 rounded text-[10px] font-bold ${lic.status === "Active" ? "bg-emerald-50 text-emerald-700" : lic.status === "Expiring Soon" ? "bg-amber-50 text-amber-700" : lic.status === "Expired" ? "bg-rose-50 text-rose-700" : "bg-orange-50 text-orange-700"}`, children: lic.status }) }),
          /* @__PURE__ */ jsx("td", { className: "py-2.5 px-3 text-right whitespace-nowrap", children: user?.role === "Admin" && /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-end gap-1.5", children: [
            requiresApproval && !isRenewalApproved && /* @__PURE__ */ jsx("span", { className: "text-[10px] font-semibold text-amber-700", children: lic.renewal_approval?.status || "Approval Required" }),
            lic.renewal_approval?.status === "Pending" && user?.role === "Admin" && /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1", children: [
              /* @__PURE__ */ jsx("button", { onClick: () => handleReviewApproval(lic.renewal_approval.id, "Approved"), className: "px-2 py-1 text-[11px] rounded font-medium bg-emerald-600 text-white hover:bg-emerald-700", children: "Approve" }),
              /* @__PURE__ */ jsx("button", { onClick: () => handleReviewApproval(lic.renewal_approval.id, "Rejected"), className: "px-2 py-1 text-[11px] rounded font-medium border border-rose-300 text-rose-700 hover:bg-rose-50", children: "Reject" })
            ] }),
            /* @__PURE__ */ jsxs(
              "button",
              {
                onClick: () => handleOpenRenew(lic),
                disabled: requiresApproval && !isRenewalApproved,
                className: "px-2.5 py-1 text-[11px] rounded font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-2xs flex items-center gap-1",
                children: [
                  /* @__PURE__ */ jsx(RefreshCw, { className: "w-3 h-3" }),
                  "Renew License"
                ]
              }
            )
          ] }) })
        ] }, lic.id);
      }) })
    ] }) }) }),
    showRenewModal && selectedLicense && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 text-xs", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-3 border-b border-slate-100", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Execute License Renewal" }),
          /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500", children: [
            selectedLicense.software_name,
            " (",
            selectedLicense.license_code,
            ")"
          ] })
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => setShowRenewModal(false),
            className: "p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100",
            children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" })
          }
        )
      ] }),
      formError && /* @__PURE__ */ jsxs("div", { className: "mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2", children: [
        /* @__PURE__ */ jsx(AlertCircle, { className: "w-4 h-4 shrink-0" }),
        /* @__PURE__ */ jsx("span", { children: formError })
      ] }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleRenewSubmit, className: "mt-4 space-y-3.5", children: [
        /* @__PURE__ */ jsxs("div", { className: "bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("span", { className: "text-slate-500 text-[11px] block", children: "Current Expiry" }),
            /* @__PURE__ */ jsx("span", { className: "font-mono font-bold text-slate-900", children: selectedLicense.expiry_date })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "text-right", children: [
            /* @__PURE__ */ jsx("span", { className: "text-slate-500 text-[11px] block", children: "Assigned Active Seats" }),
            /* @__PURE__ */ jsxs("span", { className: "font-mono font-bold text-indigo-700", children: [
              selectedLicense.assigned_count,
              " seats"
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "New Extended Expiry Date *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "date",
              required: true,
              value: renewalForm.new_expiry_date,
              onChange: (e) => setRenewalForm({ ...renewalForm, new_expiry_date: e.target.value }),
              className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 font-mono"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Renewal Cost (\u20B9 INR)" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "number",
                min: "0",
                value: renewalForm.cost,
                onChange: (e) => setRenewalForm({ ...renewalForm, cost: parseFloat(e.target.value) || 0 }),
                className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 font-mono"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Vendor / Partner" }),
            /* @__PURE__ */ jsx(
              "select",
              {
                value: renewalForm.vendor_id,
                onChange: (e) => setRenewalForm({ ...renewalForm, vendor_id: e.target.value }),
                className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900 bg-white",
                children: vendors.map((v) => /* @__PURE__ */ jsx("option", { value: v.id, children: v.name }, v.id))
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Renewal PO Number" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: renewalForm.po_number,
                onChange: (e) => setRenewalForm({ ...renewalForm, po_number: e.target.value }),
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
                value: renewalForm.invoice_number,
                onChange: (e) => setRenewalForm({ ...renewalForm, invoice_number: e.target.value }),
                className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-slate-700 font-medium mb-1", children: "Remarks & Procurement Notes" }),
          /* @__PURE__ */ jsx(
            "textarea",
            {
              rows: 2,
              value: renewalForm.remarks,
              onChange: (e) => setRenewalForm({ ...renewalForm, remarks: e.target.value }),
              className: "w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-2 flex items-center justify-end gap-2", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowRenewModal(false),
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
              children: submitting ? "Executing Renewal..." : "Authorize Renewal"
            }
          )
        ] })
      ] })
    ] }) })
  ] });
};
export {
  LicenseRenewals
};
