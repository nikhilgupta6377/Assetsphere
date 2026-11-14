import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import {
  FileSpreadsheet,
  Download,
  Printer
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";
import { api } from "../services/api.js";
const Reports = () => {
  const { selectedPlant } = useAuth();
  const [catalog, setCatalog] = useState([]);
  const [selectedReportId, setSelectedReportId] = useState("asset-register");
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    api.getReportCatalog().then((res) => {
      setCatalog(res.reports || []);
    });
  }, []);
  const loadReportData = async () => {
    setLoading(true);
    try {
      const res = await api.getReportData(selectedReportId, selectedPlant !== "all" ? selectedPlant : void 0);
      setReportData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadReportData();
  }, [selectedReportId, selectedPlant]);
  const handleExport = (format) => {
    const params = new URLSearchParams({
      format,
      ...selectedPlant !== "all" ? { plant_id: selectedPlant } : {}
    });
    window.open(`/api/assets/export?${params.toString()}`, "_blank");
  };
  const currentReportMeta = catalog.find((r) => r.id === selectedReportId);
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-6", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Enterprise Reports & Analytics" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Audit-ready registers, capital expenditure analysis, warranty risk tracking, and physical discrepancy logs." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => handleExport("xlsx"),
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-xs transition-colors",
            children: [
              /* @__PURE__ */ jsx(FileSpreadsheet, { className: "w-4 h-4 text-emerald-600" }),
              /* @__PURE__ */ jsx("span", { children: "Export Excel" })
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => handleExport("csv"),
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-xs transition-colors",
            children: [
              /* @__PURE__ */ jsx(Download, { className: "w-4 h-4 text-slate-500" }),
              /* @__PURE__ */ jsx("span", { children: "CSV" })
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: () => window.print(),
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-xs transition-colors no-print",
            children: [
              /* @__PURE__ */ jsx(Printer, { className: "w-4 h-4 text-slate-600" }),
              /* @__PURE__ */ jsx("span", { children: "Print View" })
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 no-print", children: catalog.map((rep) => {
      const isSelected = selectedReportId === rep.id;
      return /* @__PURE__ */ jsxs(
        "div",
        {
          onClick: () => setSelectedReportId(rep.id),
          className: `p-3.5 rounded-xl border cursor-pointer transition-all ${isSelected ? "bg-indigo-600 text-white border-indigo-600 shadow-sm" : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700"}`,
          children: [
            /* @__PURE__ */ jsx("span", { className: `text-xs font-bold block ${isSelected ? "text-white" : "text-slate-900"}`, children: rep.name }),
            /* @__PURE__ */ jsx("p", { className: `text-[11px] mt-1 line-clamp-2 ${isSelected ? "text-indigo-100" : "text-slate-500"}`, children: rep.desc })
          ]
        },
        rep.id
      );
    }) }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: [
      /* @__PURE__ */ jsxs("div", { className: "p-4 border-b border-slate-200 flex items-center justify-between", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h2", { className: "text-sm font-bold text-slate-900", children: currentReportMeta?.name || "Report Ledger" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: currentReportMeta?.desc })
        ] }),
        /* @__PURE__ */ jsxs("span", { className: "text-xs font-mono font-medium text-slate-600", children: [
          reportData?.count || 0,
          " Records Found"
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: loading ? /* @__PURE__ */ jsxs("div", { className: "p-12 text-center text-xs text-slate-400 flex flex-col items-center gap-2", children: [
        /* @__PURE__ */ jsx("div", { className: "w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" }),
        /* @__PURE__ */ jsx("span", { children: "Querying database engine..." })
      ] }) : !reportData || reportData.rows?.length === 0 ? /* @__PURE__ */ jsx("div", { className: "p-12 text-center text-xs text-slate-400", children: "No records returned for this report scope." }) : /* @__PURE__ */ jsxs("table", { className: "w-full text-left text-xs border-collapse", children: [
        /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsx("tr", { className: "bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold", children: Object.keys(reportData.rows[0]).map((key) => /* @__PURE__ */ jsx("th", { className: "py-2.5 px-4 uppercase tracking-wider text-[10px]", children: key.replace(/_/g, " ") }, key)) }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: reportData.rows.map((row, i) => /* @__PURE__ */ jsx("tr", { className: "hover:bg-slate-50/80", children: Object.entries(row).map(([k, val], j) => /* @__PURE__ */ jsx("td", { className: "py-2.5 px-4 text-slate-700 whitespace-nowrap", children: k.includes("cost") || k.includes("amount") || k.includes("value") ? /* @__PURE__ */ jsxs("span", { className: "font-mono font-semibold", children: [
          "\u20B9",
          Number(val || 0).toLocaleString("en-IN")
        ] }) : k.includes("number") || k.includes("date") || k.includes("code") ? /* @__PURE__ */ jsx("span", { className: "font-mono text-slate-800 font-medium", children: String(val || "N/A") }) : String(val ?? "N/A") }, j)) }, i)) })
      ] }) })
    ] })
  ] });
};
export {
  Reports
};
