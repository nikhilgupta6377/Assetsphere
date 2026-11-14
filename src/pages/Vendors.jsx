import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import { Plus, Search, Star } from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
const Vendors = () => {
  const { user } = useAuth();
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [categoriesSupplied, setCategoriesSupplied] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const loadVendors = async () => {
    setLoading(true);
    try {
      const res = await api.getVendors();
      setVendors(res.vendors || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadVendors();
  }, []);
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name || !code) return;
    setActionLoading(true);
    try {
      await api.createVendor({
        name,
        code,
        contact_person: contact,
        email,
        phone,
        address,
        categories_supplied: categoriesSupplied
      });
      setShowModal(false);
      setName("");
      setCode("");
      setContact("");
      loadVendors();
    } catch (err) {
      alert(err.message || "Failed to register vendor");
    } finally {
      setActionLoading(false);
    }
  };
  const filtered = vendors.filter((v) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return v.name.toLowerCase().includes(q) || v.code.toLowerCase().includes(q) || v.categories_supplied?.toLowerCase().includes(q);
  });
  const canManage = user?.role === "Super Admin" || user?.role === "IT Administrator" || user?.role === "Store Manager";
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Approved Vendor Registry" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Authorized OEM suppliers, hardware distributors, and annual maintenance contract (AMC) service partners." })
      ] }),
      canManage && /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: () => setShowModal(true),
          className: "inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs cursor-pointer",
          children: [
            /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
            /* @__PURE__ */ jsx("span", { children: "Register Vendor" })
          ]
        }
      )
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
            placeholder: "Search vendor or equipment category...",
            className: "w-full pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("span", { className: "text-slate-500", children: [
        "Showing ",
        /* @__PURE__ */ jsx("strong", { className: "text-slate-900 font-mono", children: filtered.length }),
        " OEM vendors"
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4", children: filtered.map((v) => /* @__PURE__ */ jsxs("div", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-300 transition-colors", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("span", { className: "text-xs font-bold text-slate-900 block", children: v.name }),
          /* @__PURE__ */ jsx("span", { className: "font-mono text-[10px] text-indigo-600 font-semibold", children: v.code })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200", children: [
          /* @__PURE__ */ jsx(Star, { className: "w-3 h-3 fill-amber-500 text-amber-500" }),
          /* @__PURE__ */ jsx("span", { children: v.rating })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "mt-3 space-y-1.5 text-xs text-slate-600", children: [
        v.contact_person && /* @__PURE__ */ jsxs("div", { children: [
          "Contact: ",
          /* @__PURE__ */ jsx("span", { className: "font-medium text-slate-900", children: v.contact_person })
        ] }),
        v.email && /* @__PURE__ */ jsxs("div", { children: [
          "Email: ",
          /* @__PURE__ */ jsx("span", { className: "text-slate-500", children: v.email })
        ] }),
        v.phone && /* @__PURE__ */ jsxs("div", { children: [
          "Phone: ",
          /* @__PURE__ */ jsx("span", { className: "font-mono text-slate-700", children: v.phone })
        ] }),
        v.categories_supplied && /* @__PURE__ */ jsxs("div", { className: "pt-2 border-t border-slate-100 text-[11px] text-slate-500", children: [
          /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-700 block mb-0.5", children: "Supplies:" }),
          /* @__PURE__ */ jsx("span", { children: v.categories_supplied })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-mono", children: [
        /* @__PURE__ */ jsxs("span", { children: [
          v.supplied_assets_count || 0,
          " Assets In Inventory"
        ] }),
        /* @__PURE__ */ jsxs("span", { children: [
          v.total_purchase_orders || 0,
          " POs"
        ] })
      ] })
    ] }, v.id)) }),
    showModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-md border border-slate-200", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Register Approved Vendor" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Supplier of IT hardware, equipment, or AMC maintenance." }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleCreate, className: "mt-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Company Name *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              value: name,
              onChange: (e) => setName(e.target.value),
              placeholder: "e.g. Cisco Systems India",
              className: "w-full p-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Vendor Code *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              value: code,
              onChange: (e) => setCode(e.target.value),
              placeholder: "e.g. V-CSCO",
              className: "w-full p-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Contact Person" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: contact,
                onChange: (e) => setContact(e.target.value),
                placeholder: "e.g. Kunal Mathur",
                className: "w-full p-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Phone" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: phone,
                onChange: (e) => setPhone(e.target.value),
                placeholder: "+91 80 4426 0000",
                className: "w-full p-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Corporate Email" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "email",
              value: email,
              onChange: (e) => setEmail(e.target.value),
              placeholder: "enterprise@vendor.demo",
              className: "w-full p-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Categories Supplied" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: categoriesSupplied,
              onChange: (e) => setCategoriesSupplied(e.target.value),
              placeholder: "e.g. Network Switch, Router, Firewall",
              className: "w-full p-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "pt-3 flex items-center justify-end gap-2 border-t border-slate-100", children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => setShowModal(false),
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
              children: "Register Vendor"
            }
          )
        ] })
      ] })
    ] }) })
  ] });
};
export {
  Vendors
};
