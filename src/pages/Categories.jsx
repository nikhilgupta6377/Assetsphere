import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import { Plus, Laptop, Network, Zap } from "lucide-react";
import { api } from "../services/api.js";
const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [type, setType] = useState("IT");
  const [prefix, setPrefix] = useState("DX-IT");
  const [desc, setDesc] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const loadCategories = async () => {
    setLoading(true);
    try {
      const res = await api.getCategories();
      setCategories(res.categories || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadCategories();
  }, []);
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name || !code || !prefix) return;
    setActionLoading(true);
    try {
      await api.createCategory({
        name,
        code,
        type,
        prefix,
        description: desc
      });
      setShowModal(false);
      setName("");
      setCode("");
      setDesc("");
      loadCategories();
    } catch (err) {
      alert(err.message || "Failed to create category");
    } finally {
      setActionLoading(false);
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Equipment Categories & Asset Codes" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Configure dynamic equipment taxonomies, prefix generators (DX-IT, DX-NET, DX-INF), and hardware classifications." })
      ] }),
      /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: () => setShowModal(true),
          className: "inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs cursor-pointer",
          children: [
            /* @__PURE__ */ jsx(Plus, { className: "w-3.5 h-3.5" }),
            /* @__PURE__ */ jsx("span", { children: "New Category" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4", children: categories.map((c) => {
      let typeColor = "bg-blue-50 text-blue-700 border-blue-200";
      let TypeIcon = Laptop;
      if (c.type === "Network") {
        typeColor = "bg-cyan-50 text-cyan-700 border-cyan-200";
        TypeIcon = Network;
      } else if (c.type === "Infrastructure") {
        typeColor = "bg-amber-50 text-amber-700 border-amber-200";
        TypeIcon = Zap;
      }
      return /* @__PURE__ */ jsxs("div", { className: "bg-white p-5 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-300 transition-colors", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
            /* @__PURE__ */ jsx("div", { className: "w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700", children: /* @__PURE__ */ jsx(TypeIcon, { className: "w-5 h-5 text-indigo-600" }) }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold text-slate-900", children: c.name }),
              /* @__PURE__ */ jsxs("span", { className: "font-mono text-[10px] text-slate-400", children: [
                "Code: ",
                c.code
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsx("span", { className: `px-2 py-0.5 rounded text-[10px] font-bold border ${typeColor}`, children: c.type })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs", children: [
          /* @__PURE__ */ jsxs("span", { className: "text-slate-500", children: [
            "Asset Prefix: ",
            /* @__PURE__ */ jsxs("strong", { className: "font-mono text-indigo-700", children: [
              c.prefix,
              "-XXXXXX"
            ] })
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "font-mono text-slate-700 font-semibold", children: [
            c.total_assets || 0,
            " Assets"
          ] })
        ] }),
        c.description && /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-400 mt-2 line-clamp-1", children: c.description })
      ] }, c.id);
    }) }),
    showModal && /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl p-6 w-full max-w-md border border-slate-200", children: [
      /* @__PURE__ */ jsx("h3", { className: "text-base font-bold text-slate-900", children: "Add Equipment Category" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Defines the hardware type and automatic asset number prefix." }),
      /* @__PURE__ */ jsxs("form", { onSubmit: handleCreate, className: "mt-4 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Category Name *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              value: name,
              onChange: (e) => setName(e.target.value),
              placeholder: "e.g. Wireless Barcode Scanner",
              className: "w-full p-1.5 text-xs border border-slate-300 rounded-lg text-slate-900"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Taxonomy Type *" }),
            /* @__PURE__ */ jsxs(
              "select",
              {
                value: type,
                onChange: (e) => {
                  const t = e.target.value;
                  setType(t);
                  if (t === "Network") setPrefix("DX-NET");
                  else if (t === "Infrastructure") setPrefix("DX-INF");
                  else setPrefix("DX-IT");
                },
                className: "w-full p-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-900",
                children: [
                  /* @__PURE__ */ jsx("option", { value: "IT", children: "IT Hardware" }),
                  /* @__PURE__ */ jsx("option", { value: "Network", children: "Network Gear" }),
                  /* @__PURE__ */ jsx("option", { value: "Infrastructure", children: "Infrastructure" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Category Code *" }),
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                required: true,
                value: code,
                onChange: (e) => setCode(e.target.value.toUpperCase()),
                placeholder: "e.g. SCANNER",
                className: "w-full p-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Asset Number Prefix *" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              required: true,
              value: prefix,
              onChange: (e) => setPrefix(e.target.value.toUpperCase()),
              placeholder: "e.g. DX-IT",
              className: "w-full p-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 font-mono"
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "block text-xs font-semibold text-slate-700 mb-1", children: "Description" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: desc,
              onChange: (e) => setDesc(e.target.value),
              placeholder: "e.g. Rugged handheld shop-floor barcode devices",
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
              children: "Save Category"
            }
          )
        ] })
      ] })
    ] }) })
  ] });
};
export {
  Categories
};
