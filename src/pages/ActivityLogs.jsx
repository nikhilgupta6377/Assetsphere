import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { api } from "../services/api.js";
const ActivityLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");
  const loadLogs = async () => {
    setLoading(true);
    try {
      const params = { limit: "100" };
      if (entityFilter !== "all") {
        params.entity_type = entityFilter;
      }
      const res = await api.getActivityLogs(params);
      setLogs(res.logs || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadLogs();
  }, [entityFilter]);
  const filtered = logs.filter((l) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return l.action.toLowerCase().includes(q) || l.user_name.toLowerCase().includes(q) || l.entity_reference?.toLowerCase().includes(q) || l.remarks?.toLowerCase().includes(q);
  });
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsx("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Immutable Enterprise Activity Log & Audit Trail" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Cryptographically sealed and tamper-evident system logs capturing every asset movement, approval, and lifecycle change." })
    ] }) }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5", children: [
          /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-700", children: "Entity:" }),
          /* @__PURE__ */ jsxs(
            "select",
            {
              value: entityFilter,
              onChange: (e) => setEntityFilter(e.target.value),
              className: "px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-slate-700",
              children: [
                /* @__PURE__ */ jsx("option", { value: "all", children: "All Entities" }),
                /* @__PURE__ */ jsx("option", { value: "Asset", children: "Assets" }),
                /* @__PURE__ */ jsx("option", { value: "Assignment", children: "Assignments" }),
                /* @__PURE__ */ jsx("option", { value: "Request", children: "Requests" }),
                /* @__PURE__ */ jsx("option", { value: "Maintenance", children: "Maintenance" }),
                /* @__PURE__ */ jsx("option", { value: "Audit", children: "Audits" }),
                /* @__PURE__ */ jsx("option", { value: "Procurement", children: "Procurement" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "relative w-72", children: [
          /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" }),
          /* @__PURE__ */ jsx(
            "input",
            {
              type: "text",
              value: search,
              onChange: (e) => setSearch(e.target.value),
              placeholder: "Filter by action, user, or asset...",
              className: "w-full pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsxs("span", { className: "text-slate-500", children: [
        "Showing ",
        /* @__PURE__ */ jsx("strong", { className: "text-slate-900 font-mono", children: filtered.length }),
        " immutable audit records"
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs border-collapse", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold", children: [
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Timestamp (UTC)" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Actor" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Action" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Entity Type" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Reference" }),
        /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Activity Remarks" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: loading ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 6, className: "py-12 text-center text-slate-400", children: "Loading audit trail..." }) }) : filtered.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: 6, className: "py-12 text-center text-slate-400", children: "No logs found." }) }) : filtered.map((log) => /* @__PURE__ */ jsxs("tr", { className: "hover:bg-slate-50/80 transition-colors", children: [
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono text-slate-500 whitespace-nowrap", children: log.timestamp }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-semibold text-slate-900", children: log.user_name }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono font-bold text-indigo-700", children: log.action }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4", children: /* @__PURE__ */ jsx("span", { className: "px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700", children: log.entity_type }) }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 font-mono font-bold text-slate-900", children: log.entity_reference || "N/A" }),
        /* @__PURE__ */ jsx("td", { className: "py-3 px-4 text-slate-600 max-w-sm truncate", children: log.remarks || "None" })
      ] }, log.id)) })
    ] }) })
  ] });
};
export {
  ActivityLogs
};
