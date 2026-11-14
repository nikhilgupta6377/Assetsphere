import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import {
  ShoppingBag,
  Plus,
  CheckCircle2,
  PackageCheck
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
import { StatusBadge } from "../components/StatusBadge.jsx";
const Procurement = ({ onNavigate }) => {
  const { user, selectedPlant } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [vendors, setVendors] = useState([]);
  const [plants, setPlants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(null);
  const [receiveDetails, setReceiveDetails] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [poVendorId, setPoVendorId] = useState("");
  const [poPlantId, setPoPlantId] = useState("");
  const [poDeliveryDate, setPoDeliveryDate] = useState(
    new Date(Date.now() + 14 * 864e5).toISOString().split("T")[0]
  );
  const [poNotes, setPoNotes] = useState("");
  const [poItems, setPoItems] = useState([
    { category_id: "", model_name: "", quantity: 5, unit_price: 8e4 }
  ]);
  const [receiveInvoice, setReceiveInvoice] = useState("");
  const [receiveWarrantyMonths, setReceiveWarrantyMonths] = useState(36);
  const [receiveQuantities, setReceiveQuantities] = useState({});
  const loadOrders = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedPlant !== "all") params.plant_id = selectedPlant;
      if (statusFilter !== "all") params.status = statusFilter;
      const res = await api.getPurchaseOrders(params);
      setOrders(res.orders || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  const loadMetadata = async () => {
    try {
      const [vRes, pRes, cRes] = await Promise.all([
        api.getVendors(),
        api.getPlants(),
        api.getCategories()
      ]);
      setVendors(vRes.vendors || []);
      setPlants(pRes.plants || []);
      setCategories(cRes.categories || []);
      if (vRes.vendors?.length > 0) setPoVendorId(vRes.vendors[0].id);
      if (pRes.plants?.length > 0) setPoPlantId(user?.plant_id || pRes.plants[0].id);
      if (cRes.categories?.length > 0) {
        setPoItems([{ category_id: cRes.categories[0].id, model_name: "Latitude 7440", quantity: 5, unit_price: 82e3 }]);
      }
    } catch (err) {
      console.error(err);
    }
  };
  useEffect(() => {
    loadOrders();
    loadMetadata();
  }, [statusFilter, selectedPlant]);
  const handleCreatePO = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setActionError(null);
    try {
      await api.createPurchaseOrder({
        vendor_id: poVendorId,
        plant_id: poPlantId,
        expected_delivery_date: poDeliveryDate,
        notes: poNotes,
        items: poItems
      });
      setShowCreateModal(false);
      loadOrders();
    } catch (err) {
      setActionError(err.message || "Failed to generate purchase order");
    } finally {
      setActionLoading(false);
    }
  };
  const openReceiveModal = async (po) => {
    setShowReceiveModal(po);
    try {
      const res = await api.getPurchaseOrder(po.id);
      setReceiveDetails(res);
      const initQties = {};
      (res.items || []).forEach((item) => {
        initQties[item.id] = Math.max(0, item.quantity - item.received_quantity);
      });
      setReceiveQuantities(initQties);
      setReceiveInvoice(`INV-${po.po_number}`);
    } catch (err) {
      console.error(err);
    }
  };
  const handleReceiveSubmit = async (e) => {
    e.preventDefault();
    if (!showReceiveModal || !receiveDetails) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const itemsPayload = receiveDetails.items.map((item) => ({
        poi_id: item.id,
        quantity: receiveQuantities[item.id] || 0,
        brand: "Dixon Enterprise OEM"
      }));
      const res = await api.receivePurchaseOrder(showReceiveModal.id, {
        received_items: itemsPayload,
        invoice_number: receiveInvoice,
        warranty_months: receiveWarrantyMonths
      });
      setShowReceiveModal(null);
      loadOrders();
      alert(`Success! ${res.count} new physical assets registered into available inventory.`);
    } catch (err) {
      setActionError(err.message || "Failed to receive shipment");
    } finally {
      setActionLoading(false);
    }
  };
  const addItemRow = () => {
    setPoItems([
      ...poItems,
      { category_id: categories[0]?.id || "", model_name: "", quantity: 1, unit_price: 5e4 }
    ]);
  };
  const removeItemRow = (idx) => {
    if (poItems.length > 1) {
      setPoItems(poItems.filter((_, i) => i !== idx));
    }
  };
  const canManageProcurement = user?.role === "Super Admin" || user?.role === "IT Administrator" || user?.role === "Store Manager";
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Procurement & Capex Receiving" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Purchase order generation, vendor supply orders, delivery tracking, and automated bulk asset registration." })
      ] }),
      canManageProcurement && /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: () => setShowCreateModal(true),
          className: "inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors cursor-pointer",
          children: [
            /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
            /* @__PURE__ */ jsx("span", { children: "Generate Purchase Order" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsx("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs border-collapse", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "PO Number" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Vendor Supplier" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Plant" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Order Date" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Total Value" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Received / Ordered" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Status" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Actions" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: loading ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsxs("td", { colSpan: 8, className: "py-12 text-center text-slate-400", children: [
        /* @__PURE__ */ jsx("div", { className: "w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" }),
        /* @__PURE__ */ jsx("span", { children: "Loading procurement orders..." })
      ] }) }) : orders.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsxs("td", { colSpan: 8, className: "py-12 text-center text-slate-400", children: [
        /* @__PURE__ */ jsx(ShoppingBag, { className: "w-8 h-8 text-slate-300 mx-auto mb-2" }),
        /* @__PURE__ */ jsx("p", { className: "font-semibold text-slate-700", children: "No purchase orders found" })
      ] }) }) : orders.map((po) => {
        const isFullyReceived = po.status === "Received";
        return /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/80 transition-colors", children: [
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono font-bold text-indigo-600", children: po.po_number }),
          /* @__PURE__ */ jsxs("td", { className: "py-3 px-4", children: [
            /* @__PURE__ */ jsx("span", { className: "font-bold text-slate-900 block", children: po.vendor_name }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] font-mono text-slate-400", children: po.vendor_code })
          ] }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-700", children: po.plant_name }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono text-slate-600", children: po.order_date }),
          /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 font-mono font-bold text-slate-900", children: [
            "\u20B9",
            Number(po.total_amount || 0).toLocaleString("en-IN")
          ] }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsx("div", { className: "w-20 bg-slate-200 rounded-full h-1.5 overflow-hidden", children: /* @__PURE__ */ jsx(
              "div",
              {
                className: "bg-emerald-600 h-1.5",
                style: {
                  width: `${po.total_items_ordered ? Math.round((po.total_items_received || 0) / po.total_items_ordered * 100) : 0}%`
                }
              }
            ) }),
            /* @__PURE__ */ jsxs("span", { className: "text-[11px] font-mono text-slate-600", children: [
              po.total_items_received || 0,
              " / ",
              po.total_items_ordered || 0
            ] })
          ] }) }),
          /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx(StatusBadge, { status: po.status, size: "sm" }) }),
          /* @__PURE__ */ jsxs("td", { className: "py-3 px-4 text-right", children: [
            !isFullyReceived && canManageProcurement && /* @__PURE__ */ jsx(
              "button",
              {
                onClick: () => openReceiveModal(po),
                className: "px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100/80 rounded-md transition-colors",
                children: "Receive Stock"
              }
            ),
            isFullyReceived && /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-emerald-700 font-semibold flex items-center justify-end gap-1", children: [
              /* @__PURE__ */ jsx(CheckCircle2, { className: "w-3.5 h-3.5" }),
              /* @__PURE__ */ jsx("span", { children: "Stocked" })
            ] })
          ] })
        ] }, po.id);
      }) })
    ] }) }),
    showCreateModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-2xl my-8 border border-slate-200", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Generate Purchase Order" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Authorizes hardware acquisition from approved corporate vendors." }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleCreatePO, className: "mt-4 space-y-4", children: [
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Vendor *" }),
            /* @__PURE__ */ jsx(
              "select",
              {
                required: true,
                value: poVendorId,
                onChange: (e) => setPoVendorId(e.target.value),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
                children: vendors.map((v) => /* @__PURE__ */ jsxs("option", { value: v.id, children: [
                  v.name,
                  " (",
                  v.code,
                  ")"
                ] }, v.id))
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Receiving Plant *" }),
            /* @__PURE__ */ jsx(
              "select",
              {
                required: true,
                value: poPlantId,
                onChange: (e) => setPoPlantId(e.target.value),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
                children: plants.map((p) => /* @__PURE__ */ jsx("option", { value: p.id, children: p.name }, p.id))
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Expected Delivery Date" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "date",
              value: poDeliveryDate,
              onChange: (e) => setPoDeliveryDate(e.target.value),
              className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-2 border-t border-slate-200", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between mb-2", children: [
            /* @__PURE__ */ jsx("span", { className: "text-xs font-bold text-slate-900", children: "Line Items" }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: addItemRow,
                className: "text-xs text-indigo-600 hover:text-indigo-800 font-semibold",
                children: "+ Add Line Item"
              }
            )
          ] }),
          /* @__PURE__ */ jsx("div", { className: "space-y-2 max-h-48 overflow-y-auto", children: poItems.map((item, idx) => /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-12 gap-2 items-center bg-slate-50 p-2 rounded-lg border border-slate-200", children: [
            /* @__PURE__ */ jsx("div", { className: "col-span-4", children: /* @__PURE__ */ jsx(
              "select",
              {
                value: item.category_id,
                onChange: (e) => {
                  const next = [...poItems];
                  next[idx].category_id = e.target.value;
                  setPoItems(next);
                },
                className: "w-full p-1 text-xs border border-slate-300 rounded bg-white text-slate-900",
                children: categories.map((c) => /* @__PURE__ */ jsx("option", { value: c.id, children: c.name }, c.id))
              }
            ) }),
            /* @__PURE__ */ jsx("div", { className: "col-span-4", children: /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                required: true,
                value: item.model_name,
                onChange: (e) => {
                  const next = [...poItems];
                  next[idx].model_name = e.target.value;
                  setPoItems(next);
                },
                placeholder: "Model description",
                className: "w-full p-1 text-xs border border-slate-300 rounded text-slate-900"
              }
            ) }),
            /* @__PURE__ */ jsx("div", { className: "col-span-2", children: /* @__PURE__ */ jsx(
              "input",
              {
                type: "number",
                min: "1",
                value: item.quantity,
                onChange: (e) => {
                  const next = [...poItems];
                  next[idx].quantity = Math.max(1, parseInt(e.target.value, 10) || 1);
                  setPoItems(next);
                },
                className: "w-full p-1 text-xs border border-slate-300 rounded text-slate-900 font-mono"
              }
            ) }),
            /* @__PURE__ */ jsxs("div", { className: "col-span-2 flex items-center justify-between", children: [
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "number",
                  value: item.unit_price,
                  onChange: (e) => {
                    const next = [...poItems];
                    next[idx].unit_price = Number(e.target.value) || 0;
                    setPoItems(next);
                  },
                  className: "w-20 p-1 text-xs border border-slate-300 rounded text-slate-900 font-mono"
                }
              ),
              poItems.length > 1 && /* @__PURE__ */ jsx(
                "button",
                {
                  type: "button",
                  onClick: () => removeItemRow(idx),
                  className: "text-slate-400 hover:text-rose-600 p-1",
                  children: "\xD7"
                }
              )
            ] })
          ] }, idx)) })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Procurement Notes" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: poNotes,
              onChange: (e) => setPoNotes(e.target.value),
              placeholder: "e.g. Q4 IT infrastructure equipment expansion",
              className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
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
              children: actionLoading ? "Creating..." : "Submit Purchase Order"
            }
          )
        ] })
      ] })
    ] }) }),
    showReceiveModal && receiveDetails && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg border border-slate-200", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Receive Shipment & Register Stock" }),
      /* @__PURE__ */ jsxs("p", { className: "text-xs text-slate-500 mt-0.5", children: [
        "PO ",
        showReceiveModal.po_number,
        " from ",
        showReceiveModal.vendor_name,
        ". Receiving creates live assets in inventory."
      ] }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleReceiveSubmit, className: "mt-4 space-y-4", children: [
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Invoice Number *" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                required: true,
                value: receiveInvoice,
                onChange: (e) => setReceiveInvoice(e.target.value),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "OEM Warranty (Months)" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "number",
                value: receiveWarrantyMonths,
                onChange: (e) => setReceiveWarrantyMonths(Number(e.target.value)),
                className: "w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-2", children: "Quantities Received Today" }),
          /* @__PURE__ */ jsx("div", { className: "space-y-2 border border-slate-200 rounded-lg p-2.5 bg-slate-50", children: receiveDetails.items.map((item) => {
            const remaining = item.quantity - item.received_quantity;
            return /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between text-xs", children: [
              /* @__PURE__ */ jsxs("div", { children: [
                /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-900 block", children: item.model_name }),
                /* @__PURE__ */ jsxs("span", { className: "text-[10px] text-slate-500", children: [
                  "Remaining to receive: ",
                  remaining,
                  " units"
                ] })
              ] }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "number",
                  min: "0",
                  max: remaining,
                  value: receiveQuantities[item.id] || 0,
                  onChange: (e) => setReceiveQuantities({
                    ...receiveQuantities,
                    [item.id]: Math.min(remaining, Math.max(0, parseInt(e.target.value, 10) || 0))
                  }),
                  className: "w-20 px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono text-center"
                }
              )
            ] }, item.id);
          }) })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "p-3 bg-indigo-50 border border-indigo-200 rounded-lg text-xs text-indigo-900 flex items-start gap-2", children: [
          /* @__PURE__ */ jsx(PackageCheck, { className: "w-4 h-4 text-indigo-600 shrink-0 mt-0.5" }),
          /* @__PURE__ */ jsx("span", { children: "Backend will automatically assign unique sequential numbers (DX-IT-XXXXXX), generate QR codes, and register units into Available stock." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 flex items-center justify-end gap-2 border-t border-slate-100", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowReceiveModal(null),
              className: "px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "submit",
              disabled: actionLoading,
              className: "px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs",
              children: actionLoading ? "Registering Assets..." : "Confirm Shipment & Stock Assets"
            }
          )
        ] })
      ] })
    ] }) })
  ] });
};
export {
  Procurement
};
