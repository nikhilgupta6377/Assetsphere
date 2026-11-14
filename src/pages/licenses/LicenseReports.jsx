import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect } from "react";
import {
  FileSpreadsheet,
  FileText,
  Download,
  RefreshCw
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext.jsx";
import { api } from "../../services/api.js";
const LicenseReports = () => {
  const { selectedPlant } = useAuth();
  const [catalog, setCatalog] = useState([]);
  const [selectedReportId, setSelectedReportId] = useState("license-inventory");
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.getLicenseReportCatalog().then((res) => {
      setCatalog(res.reports || []);
    }).catch(console.error);
  }, []);
  const loadReport = async (reportId) => {
    setLoading(true);
    try {
      const res = await api.getLicenseReportData(reportId, selectedPlant !== "all" ? selectedPlant : void 0);
      setReportData(res);
    } catch (err) {
      console.error("Failed to load report data:", err);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (selectedReportId) {
      loadReport(selectedReportId);
    }
  }, [selectedReportId, selectedPlant]);
  const handleDownloadExcel = () => {
    const url = `/api/licenses/reports/export/excel?report_id=${selectedReportId}${selectedPlant !== "all" ? `&plant_id=${selectedPlant}` : ""}`;
    window.open(url, "_blank");
  };
  const handleDownloadCSV = () => {
    const url = `/api/licenses/reports/data?report_id=${selectedReportId}&format=csv${selectedPlant !== "all" ? `&plant_id=${selectedPlant}` : ""}`;
    window.open(url, "_blank");
  };
  const activeReport = catalog.find((r) => r.id === selectedReportId) || {
    name: "Software License Report",
    desc: "Enterprise software usage and allocation records."
  };
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-7xl mx-auto space-y-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Software License Reports & Data Exports" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Audit-ready spreadsheets, allocation registers, department usage, and contract renewal valuation summaries." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: handleDownloadCSV,
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 shadow-xs transition-colors",
            children: [
              /* @__PURE__ */ jsx(Download, { className: "w-3.5 h-3.5 text-slate-500" }),
              "Download CSV"
            ]
          }
        ),
        /* @__PURE__ */ jsxs(
          "button",
          {
            onClick: handleDownloadExcel,
            className: "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm transition-colors",
            children: [
              /* @__PURE__ */ jsx(FileSpreadsheet, { className: "w-3.5 h-3.5" }),
              "Download Excel (.xlsx)"
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3", children: catalog.map((rep) => {
      const isSelected = rep.id === selectedReportId;
      return /* @__PURE__ */ jsxs(
        "div",
        {
          onClick: () => setSelectedReportId(rep.id),
          className: `p-3 rounded-xl border cursor-pointer transition-all text-xs flex flex-col justify-between ${isSelected ? "bg-indigo-50/70 border-indigo-400 shadow-xs" : "bg-white border-slate-200 hover:border-slate-300 shadow-xs"}`,
          children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: `font-bold block truncate ${isSelected ? "text-indigo-900" : "text-slate-900"}`, children: rep.name }),
              /* @__PURE__ */ jsx("p", { className: "text-[11px] text-slate-500 mt-1 line-clamp-2 leading-tight", children: rep.desc })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]", children: [
              /* @__PURE__ */ jsx("span", { className: isSelected ? "text-indigo-700 font-bold" : "text-slate-400", children: isSelected ? "ACTIVE VIEW" : "CLICK TO VIEW" }),
              /* @__PURE__ */ jsx(FileText, { className: `w-3.5 h-3.5 ${isSelected ? "text-indigo-600" : "text-slate-400"}` })
            ] })
          ]
        },
        rep.id
      );
    }) }),
    /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: [
      /* @__PURE__ */ jsxs("div", { className: "p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsx("h2", { className: "text-sm font-bold text-slate-900", children: activeReport.name }),
            /* @__PURE__ */ jsxs("span", { className: "text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-semibold", children: [
              reportData?.record_count || 0,
              " records"
            ] })
          ] }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: activeReport.desc })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 text-xs", children: [
          /* @__PURE__ */ jsxs("span", { className: "text-slate-400 text-[11px] font-mono", children: [
            "Generated: ",
            (/* @__PURE__ */ new Date()).toLocaleTimeString()
          ] }),
          /* @__PURE__ */ jsx(
            "button",
            {
              onClick: () => loadReport(selectedReportId),
              title: "Refresh Report Data",
              className: "p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-200",
              children: /* @__PURE__ */ jsx(RefreshCw, { className: "w-3.5 h-3.5" })
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "overflow-x-auto max-h-[500px] overflow-y-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
        /* @__PURE__ */ jsx("thead", { className: "sticky top-0 bg-slate-100/95 backdrop-blur-xs border-b border-slate-200 z-10 text-[11px] font-semibold text-slate-700", children: /* @__PURE__ */ jsx("tr", { children: reportData?.columns?.map((col) => /* @__PURE__ */ jsx("th", { className: "py-2.5 px-3 whitespace-nowrap", children: col.replace(/_/g, " ").toUpperCase() }, col)) }) }),
        /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: loading ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: reportData?.columns?.length || 5, className: "py-12 text-center text-slate-400", children: "Querying enterprise database..." }) }) : !reportData?.data?.length ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", { colSpan: reportData?.columns?.length || 5, className: "py-12 text-center text-slate-400", children: "No records found for this report query." }) }) : reportData.data.map((row, i) => /* @__PURE__ */ jsx("tr", { className: "hover:bg-slate-50/70 transition-colors", children: reportData.columns.map((col) => /* @__PURE__ */ jsx("td", { className: "py-2 px-3 whitespace-nowrap text-slate-800 font-medium", children: col.includes("cost") || col.includes("spend") ? /* @__PURE__ */ jsxs("span", { className: "font-mono tabular-nums font-semibold", children: [
          "\u20B9",
          Number(row[col] || 0).toLocaleString()
        ] }) : col.includes("date") || col.includes("code") || col.includes("number") ? /* @__PURE__ */ jsx("span", { className: "font-mono text-[11px]", children: row[col] || "\u2014" }) : row[col] !== null && row[col] !== void 0 ? String(row[col]) : "\u2014" }, col)) }, i)) })
      ] }) })
    ] })
  ] });
};
export {
  LicenseReports
};
