import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect, useRef } from "react";
import { Search, X, Package, User, Wrench, MapPin, ArrowRight, KeyRound } from "lucide-react";
import { api } from "../services/api.js";
const GlobalSearchModal = ({ isOpen, onClose, onNavigate }) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState({ assets: [], employees: [], requests: [], tickets: [], locations: [], licenses: [] });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
      setResults({ assets: [], employees: [], requests: [], tickets: [], locations: [] });
    }
  }, [isOpen]);
  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setResults({ assets: [], employees: [], requests: [], tickets: [], locations: [] });
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.globalSearch(query);
        setResults(res.results);
      } catch (err) {
        console.error("Search failed", err);
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        if (isOpen) onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);
  if (!isOpen) return null;
  const totalResults = results.assets.length + results.employees.length + results.requests.length + results.tickets.length + results.locations.length;
  const handleSelect = (path) => {
    onNavigate(path);
    onClose();
  };
  return /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-start justify-center pt-20 bg-slate-900/60 backdrop-blur-xs p-4", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150", children: [
    /* @__PURE__ */ jsxs("div", { className: "relative flex items-center px-4 py-3 border-b border-slate-200", children: [
      /* @__PURE__ */ jsx(Search, { className: "w-5 h-5 text-slate-400 shrink-0" }),
      /* @__PURE__ */ jsx(
        "input",
        {
          ref: inputRef,
          type: "text",
          value: query,
          onChange: (e) => setQuery(e.target.value),
          placeholder: "Search assets (DX-IT-000001), software licenses, serials, employees, tickets, locations...",
          className: "w-full pl-3 pr-8 py-1 text-sm text-slate-900 placeholder-slate-400 bg-transparent focus:outline-hidden"
        }
      ),
      query && /* @__PURE__ */ jsx(
        "button",
        {
          onClick: () => setQuery(""),
          className: "p-1 text-slate-400 hover:text-slate-600 rounded-md",
          children: /* @__PURE__ */ jsx(X, { className: "w-4 h-4" })
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "max-h-[60vh] overflow-y-auto p-4 space-y-4", children: [
      loading && /* @__PURE__ */ jsxs("div", { className: "py-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2", children: [
        /* @__PURE__ */ jsx("div", { className: "w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" }),
        /* @__PURE__ */ jsx("span", { children: "Searching enterprise registry..." })
      ] }),
      !loading && query.length >= 2 && totalResults === 0 && /* @__PURE__ */ jsxs("div", { className: "py-8 text-center", children: [
        /* @__PURE__ */ jsxs("p", { className: "text-sm font-medium text-slate-700", children: [
          'No records found matching "',
          query,
          '"'
        ] }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-400 mt-1", children: "Try searching by Asset Number (DX-IT-XXXXXX), serial number, or employee name." })
      ] }),
      !loading && query.length < 2 && /* @__PURE__ */ jsx("div", { className: "py-6 px-2 text-center text-xs text-slate-400", children: "Type at least 2 characters to search across assets, hardware tickets, employees, and locations." }),
      results.assets.length > 0 && /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 px-2 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400", children: [
          /* @__PURE__ */ jsx(Package, { className: "w-3.5 h-3.5" }),
          /* @__PURE__ */ jsxs("span", { children: [
            "Assets (",
            results.assets.length,
            ")"
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "space-y-1", children: results.assets.map((ast) => /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => handleSelect(`/inventory/${ast.id}`),
            className: "w-full flex items-center justify-between p-2.5 rounded-lg text-left hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors group",
            children: [
              /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-bold font-mono text-indigo-600", children: ast.asset_number }),
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-medium text-slate-800 truncate", children: ast.name })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-[11px] text-slate-500 mt-0.5", children: [
                  /* @__PURE__ */ jsxs("span", { children: [
                    ast.brand,
                    " ",
                    ast.model
                  ] }),
                  /* @__PURE__ */ jsx("span", { children: "\xB7" }),
                  /* @__PURE__ */ jsx("span", { children: ast.plant_name }),
                  /* @__PURE__ */ jsx("span", { children: "\xB7" }),
                  /* @__PURE__ */ jsx("span", { className: "font-mono text-[10px]", children: ast.serial_number })
                ] })
              ] }),
              /* @__PURE__ */ jsxs("span", { className: "text-xs font-medium text-slate-400 group-hover:text-indigo-600 flex items-center gap-1", children: [
                /* @__PURE__ */ jsx("span", { children: "View" }),
                /* @__PURE__ */ jsx(ArrowRight, { className: "w-3.5 h-3.5" })
              ] })
            ]
          },
          ast.id
        )) })
      ] }),
      results.employees.length > 0 && /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 px-2 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400", children: [
          /* @__PURE__ */ jsx(User, { className: "w-3.5 h-3.5" }),
          /* @__PURE__ */ jsxs("span", { children: [
            "Employees (",
            results.employees.length,
            ")"
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "space-y-1", children: results.employees.map((emp) => /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => handleSelect(`/employees`),
            className: "w-full flex items-center justify-between p-2.5 rounded-lg text-left hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors group",
            children: [
              /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-semibold text-slate-900", children: emp.full_name }),
                  /* @__PURE__ */ jsx("span", { className: "text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded", children: emp.employee_id })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "text-[11px] text-slate-500 mt-0.5", children: [
                  emp.department,
                  " \xB7 ",
                  emp.plant_name,
                  " \xB7 ",
                  emp.email
                ] })
              ] }),
              /* @__PURE__ */ jsx(ArrowRight, { className: "w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600" })
            ]
          },
          emp.id
        )) })
      ] }),
      results.tickets.length > 0 && /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 px-2 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400", children: [
          /* @__PURE__ */ jsx(Wrench, { className: "w-3.5 h-3.5" }),
          /* @__PURE__ */ jsxs("span", { children: [
            "Maintenance Tickets (",
            results.tickets.length,
            ")"
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "space-y-1", children: results.tickets.map((tkt) => /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => handleSelect(`/maintenance`),
            className: "w-full flex items-center justify-between p-2.5 rounded-lg text-left hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors group",
            children: [
              /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-mono font-bold text-rose-600", children: tkt.ticket_number }),
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-medium text-slate-800 truncate", children: tkt.problem_description })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "text-[11px] text-slate-500 mt-0.5", children: [
                  "Asset: ",
                  tkt.asset_number,
                  " \xB7 Priority: ",
                  tkt.priority,
                  " \xB7 Status: ",
                  tkt.status
                ] })
              ] }),
              /* @__PURE__ */ jsx(ArrowRight, { className: "w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600" })
            ]
          },
          tkt.id
        )) })
      ] }),
      results.locations.length > 0 && /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 px-2 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400", children: [
          /* @__PURE__ */ jsx(MapPin, { className: "w-3.5 h-3.5" }),
          /* @__PURE__ */ jsxs("span", { children: [
            "Locations (",
            results.locations.length,
            ")"
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "space-y-1", children: results.locations.map((loc) => /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => handleSelect(`/locations`),
            className: "w-full flex items-center justify-between p-2.5 rounded-lg text-left hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors group",
            children: [
              /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxs("span", { className: "text-xs font-medium text-slate-900", children: [
                  loc.room,
                  " ",
                  loc.rack ? `(${loc.rack})` : ""
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "text-[11px] text-slate-500 mt-0.5", children: [
                  loc.building,
                  ", ",
                  loc.floor,
                  " \xB7 ",
                  loc.plant_name
                ] })
              ] }),
              /* @__PURE__ */ jsx(ArrowRight, { className: "w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600" })
            ]
          },
          loc.id
        )) })
      ] }),
      results.licenses && results.licenses.length > 0 && /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 px-2 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400", children: [
          /* @__PURE__ */ jsx(KeyRound, { className: "w-3.5 h-3.5" }),
          /* @__PURE__ */ jsxs("span", { children: [
            "Software Licenses (",
            results.licenses.length,
            ")"
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "space-y-1", children: results.licenses.map((lic) => /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => handleSelect(`/licenses/inventory`),
            className: "w-full flex items-center justify-between p-2.5 rounded-lg text-left hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors group",
            children: [
              /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-bold font-mono text-indigo-600", children: lic.license_code }),
                  /* @__PURE__ */ jsx("span", { className: "text-xs font-medium text-slate-900 truncate", children: lic.software_name }),
                  /* @__PURE__ */ jsxs("span", { className: "text-[10px] text-slate-500 font-mono", children: [
                    "v",
                    lic.version
                  ] })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "text-[11px] text-slate-500 mt-0.5", children: [
                  lic.publisher,
                  " \xB7 ",
                  lic.plant_name
                ] })
              ] }),
              /* @__PURE__ */ jsx(ArrowRight, { className: "w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600" })
            ]
          },
          lic.id
        )) })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-400", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1", children: [
          /* @__PURE__ */ jsx("kbd", { className: "px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] font-mono", children: "ESC" }),
          " to close"
        ] }),
        /* @__PURE__ */ jsxs("span", { className: "flex items-center gap-1", children: [
          /* @__PURE__ */ jsx("kbd", { className: "px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] font-mono", children: "\u2318K" }),
          " toggle search"
        ] })
      ] }),
      /* @__PURE__ */ jsx("span", { className: "text-slate-500", children: "AssetSphere Global Navigation" })
    ] })
  ] }) });
};
export {
  GlobalSearchModal
};
