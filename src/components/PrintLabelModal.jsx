import { jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { X, Printer, CheckCircle } from "lucide-react";
import { createAssetQrPayload } from "../utils/assetQr.js";
const PrintLabelModal = ({ asset, onClose }) => {
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrError, setQrError] = useState("");
  useEffect(() => {
    if (!asset) return;
    let active = true;
    setQrDataUrl("");
    setQrError("");
    QRCode.toDataURL(createAssetQrPayload(asset), {
      width: 200,
      margin: 1,
      errorCorrectionLevel: "L",
      color: {
        dark: "#0f172a",
        light: "#ffffff"
      }
    }).then((dataUrl) => {
      if (active) setQrDataUrl(dataUrl);
    }).catch((error) => {
      console.error("Failed to generate full asset QR:", error);
      if (active) setQrError("Could not encode all asset details in a QR code.");
    });
    return () => { active = false; };
  }, [asset]);
  if (!asset) return null;
  const handlePrint = () => {
    window.print();
  };
  return /* @__PURE__ */ jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto", children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between px-5 py-4 border-b border-slate-200", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h3", { className: "text-base font-semibold text-slate-900", children: "Print Industrial Asset Label" }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Adhesive thermal / barcode sticker format" })
      ] }),
      /* @__PURE__ */ jsx(
        "button",
        {
          onClick: onClose,
          className: "p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors",
          children: /* @__PURE__ */ jsx(X, { className: "w-5 h-5" })
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "p-6 flex flex-col items-center", children: [
      /* @__PURE__ */ jsxs(
        "div",
        {
          id: "printable-label",
          className: "w-full bg-white border-2 border-dashed border-slate-300 rounded-lg p-5 shadow-xs flex flex-col items-center print:border-solid print:border-black print:m-0 print:p-4",
          children: [
            /* @__PURE__ */ jsxs("div", { className: "w-full flex items-center justify-between border-b border-slate-900/10 pb-2 mb-3", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5", children: [
                /* @__PURE__ */ jsx("div", { className: "w-3.5 h-3.5 bg-slate-900 rounded-xs flex items-center justify-center text-[9px] font-bold text-white", children: "D" }),
                /* @__PURE__ */ jsx("span", { className: "text-xs font-bold tracking-tight text-slate-900 uppercase", children: "Dixon Technologies" })
              ] }),
              /* @__PURE__ */ jsx("span", { className: "text-[10px] font-medium text-slate-500 tracking-wide", children: asset.plant_name || "Enterprise" })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-4 w-full", children: [
              /* @__PURE__ */ jsx("div", { className: "w-28 h-28 shrink-0 bg-white p-1 border border-slate-200 rounded-md flex items-center justify-center", children: qrDataUrl ? /* @__PURE__ */ jsx("img", { src: qrDataUrl, alt: `QR for ${asset.asset_number}`, className: "w-full h-full object-contain" }) : qrError ? /* @__PURE__ */ jsx("span", { role: "alert", className: "text-center text-[10px] text-rose-700", children: qrError }) : /* @__PURE__ */ jsx("div", { className: "w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" }) }),
              /* @__PURE__ */ jsxs("div", { className: "flex-1 flex flex-col justify-center min-w-0", children: [
                /* @__PURE__ */ jsx("span", { className: "text-[11px] font-bold text-slate-400 uppercase tracking-wider", children: "Asset Number" }),
                /* @__PURE__ */ jsx("span", { className: "text-base font-bold font-mono tracking-tight text-slate-950 truncate", children: asset.asset_number }),
                /* @__PURE__ */ jsxs("div", { className: "mt-1", children: [
                  /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-slate-500 line-clamp-1 font-medium", children: [
                    asset.brand,
                    " ",
                    asset.model
                  ] }),
                  /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 block truncate", children: asset.category_name })
                ] }),
                /* @__PURE__ */ jsx("div", { className: "mt-1.5 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500", children: /* @__PURE__ */ jsxs("span", { className: "font-mono", children: [
                  "SN: ",
                  asset.serial_number?.substring(0, 14) || "N/A"
                ] }) })
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "w-full mt-3 pt-2 border-t border-slate-900/10 flex items-center justify-between text-[9px] text-slate-400", children: [
              /* @__PURE__ */ jsx("span", { children: "SCAN WITH ASSETSPHERE APP" }),
              /* @__PURE__ */ jsx("span", { children: "DO NOT REMOVE" })
            ] })
          ]
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "mt-5 w-full bg-slate-50 rounded-lg p-3 border border-slate-200/80 text-xs text-slate-600 flex items-start gap-2", children: [
        /* @__PURE__ */ jsx(CheckCircle, { className: "w-4 h-4 text-emerald-600 shrink-0 mt-0.5" }),
        /* @__PURE__ */ jsx("span", { children: 'Labels adhere to 2" x 1" and 3" x 2" standard industrial thermal label printers (Zebra / TSC).' })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 no-print", children: [
      /* @__PURE__ */ jsx(
        "button",
        {
          onClick: onClose,
          className: "px-4 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg transition-colors",
          children: "Cancel"
        }
      ),
      /* @__PURE__ */ jsxs(
        "button",
        {
          onClick: handlePrint,
          className: "inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors",
          children: [
            /* @__PURE__ */ jsx(Printer, { className: "w-4 h-4" }),
            /* @__PURE__ */ jsx("span", { children: "Print Label" })
          ]
        }
      )
    ] })
  ] }) });
};
export {
  PrintLabelModal
};
