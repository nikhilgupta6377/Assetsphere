import { jsx, jsxs } from "react/jsx-runtime";
import { useState, useEffect, useRef } from "react";
import {
  Camera,
  Search,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Wrench,
  Printer,
  History,
  ScanLine,
  StopCircle
} from "lucide-react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { api } from "../services/api.js";
import { StatusBadge } from "../components/StatusBadge.jsx";
import { PrintLabelModal } from "../components/PrintLabelModal.jsx";
import { getAssetNumberFromQr } from "../utils/assetQr.js";
const QRScanner = ({ onNavigate }) => {
  const [manualCode, setManualCode] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [activeAsset, setActiveAsset] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState(null);
  const [printAsset, setPrintAsset] = useState(null);
  const [scanHistory, setScanHistory] = useState([]);
  const qrReaderRef = useRef(null);
  const scannerContainerId = "html5qr-code-full-region";
  const lookupAssetByCode = async (code) => {
    if (!code || !code.trim()) return;
    setLookupLoading(true);
    setLookupError(null);
    try {
      const res = await api.lookupAsset(getAssetNumberFromQr(code));
      if (res.asset) {
        setActiveAsset(res.asset);
        setScanHistory((prev) => [
          {
            code: res.asset.asset_number,
            assetName: `${res.asset.brand} ${res.asset.model}`,
            time: (/* @__PURE__ */ new Date()).toLocaleTimeString(),
            status: res.asset.status
          },
          ...prev.slice(0, 9)
        ]);
      }
    } catch (err) {
      setLookupError(err.message || `No asset found with code "${code}".`);
      setActiveAsset(null);
    } finally {
      setLookupLoading(false);
    }
  };
  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!qrReaderRef.current) {
        qrReaderRef.current = new Html5Qrcode(scannerContainerId, {
          formatsToSupport: [
            Html5QrcodeSupportedFormats.QR_CODE,
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.CODE_39
          ],
          verbose: false
        });
      }
      await qrReaderRef.current.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 }
        },
        (decodedText) => {
          try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            osc.type = "sine";
            osc.frequency.setValueAtTime(880, ctx.currentTime);
            osc.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.1);
          } catch {
          }
          lookupAssetByCode(decodedText);
        },
        () => {
        }
      );
      setIsScanning(true);
    } catch (err) {
      console.warn("Camera failed:", err);
      setCameraError(
        "Unable to access camera. Please allow camera permissions in browser settings or use manual code lookup below."
      );
      setIsScanning(false);
    }
  };
  const stopCamera = async () => {
    if (qrReaderRef.current && isScanning) {
      try {
        await qrReaderRef.current.stop();
      } catch (err) {
        console.error("Error stopping camera:", err);
      }
      setIsScanning(false);
    }
  };
  useEffect(() => {
    return () => {
      if (qrReaderRef.current && qrReaderRef.current.isScanning) {
        qrReaderRef.current.stop().catch(() => {
        });
      }
    };
  }, []);
  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualCode.trim()) {
      lookupAssetByCode(manualCode.trim());
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "p-6 max-w-5xl mx-auto space-y-6", children: [
    /* @__PURE__ */ jsxs("div", { className: "pb-2 border-b border-slate-200", children: [
      /* @__PURE__ */ jsx("h1", { className: "text-xl font-bold tracking-tight text-slate-900", children: "Enterprise QR & Barcode Scanner" }),
      /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500 mt-0.5", children: "Scan asset labels using live camera, wireless barcode gun, or manual code entry to access real-time specifications and operational workflows." })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-6 items-start", children: [
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-7 space-y-4", children: [
        /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden", children: [
          /* @__PURE__ */ jsxs("div", { className: "p-4 border-b border-slate-200 flex items-center justify-between", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsx(Camera, { className: "w-4 h-4 text-indigo-600" }),
              /* @__PURE__ */ jsx("h3", { className: "text-xs font-bold text-slate-900 uppercase tracking-wider", children: "Live Camera Feed" })
            ] }),
            /* @__PURE__ */ jsx("div", { className: "flex items-center gap-2", children: isScanning ? /* @__PURE__ */ jsxs(
              "button",
              {
                onClick: stopCamera,
                className: "inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors",
                children: [
                  /* @__PURE__ */ jsx(StopCircle, { className: "w-3.5 h-3.5" }),
                  /* @__PURE__ */ jsx("span", { children: "Stop Camera" })
                ]
              }
            ) : /* @__PURE__ */ jsxs(
              "button",
              {
                onClick: startCamera,
                className: "inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors",
                children: [
                  /* @__PURE__ */ jsx(Camera, { className: "w-3.5 h-3.5" }),
                  /* @__PURE__ */ jsx("span", { children: "Start Scanner" })
                ]
              }
            ) })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "relative min-h-[300px] bg-slate-950 flex flex-col items-center justify-center p-4", children: [
            /* @__PURE__ */ jsx("div", { id: scannerContainerId, className: "w-full max-w-md rounded-lg overflow-hidden" }),
            !isScanning && !cameraError && /* @__PURE__ */ jsxs("div", { className: "text-center p-6 space-y-3", children: [
              /* @__PURE__ */ jsx("div", { className: "w-14 h-14 rounded-2xl bg-slate-900 border border-slate-800 text-indigo-400 mx-auto flex items-center justify-center", children: /* @__PURE__ */ jsx(ScanLine, { className: "w-7 h-7 animate-pulse" }) }),
              /* @__PURE__ */ jsxs("div", { children: [
                /* @__PURE__ */ jsx("h4", { className: "text-sm font-semibold text-white", children: "Camera Standby" }),
                /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-400 mt-1 max-w-xs mx-auto", children: `Click "Start Scanner" to activate your device's camera or use a USB barcode scanner.` })
              ] }),
              /* @__PURE__ */ jsxs(
                "button",
                {
                  onClick: startCamera,
                  className: "inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-md cursor-pointer",
                  children: [
                    /* @__PURE__ */ jsx(Camera, { className: "w-4 h-4" }),
                    /* @__PURE__ */ jsx("span", { children: "Enable Camera" })
                  ]
                }
              )
            ] }),
            cameraError && /* @__PURE__ */ jsxs("div", { className: "p-4 bg-rose-950/80 border border-rose-800 rounded-xl text-center max-w-sm space-y-2", children: [
              /* @__PURE__ */ jsx(AlertCircle, { className: "w-6 h-6 text-rose-400 mx-auto" }),
              /* @__PURE__ */ jsx("p", { className: "text-xs text-rose-200 leading-relaxed", children: cameraError })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "p-3 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-between", children: [
            /* @__PURE__ */ jsx("span", { children: "Supports QR Codes, Code 128, and EAN-13 barcodes." }),
            /* @__PURE__ */ jsx("span", { className: "font-mono text-slate-400", children: "FPS: 10" })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "bg-white p-4 rounded-xl border border-slate-200 shadow-xs", children: [
          /* @__PURE__ */ jsxs("h4", { className: "text-xs font-bold text-slate-900 mb-1 flex items-center gap-2", children: [
            /* @__PURE__ */ jsx(Search, { className: "w-3.5 h-3.5 text-slate-500" }),
            /* @__PURE__ */ jsx("span", { children: "Manual Asset Lookup / Barcode Gun Input" })
          ] }),
          /* @__PURE__ */ jsxs("p", { className: "text-[11px] text-slate-500 mb-3", children: [
            "Scan barcode directly or type asset number (e.g. ",
            /* @__PURE__ */ jsx("strong", { children: "DX-IT-000001" }),
            "), serial number, or paste QR code link."
          ] }),
          /* @__PURE__ */ jsxs("form", { onSubmit: handleManualSubmit, className: "flex gap-2", children: [
            /* @__PURE__ */ jsx(
              "input",
              {
                type: "text",
                value: manualCode,
                onChange: (e) => setManualCode(e.target.value),
                placeholder: "DX-IT-000001 or SN-LEN-2026-...",
                className: "flex-1 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              }
            ),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "submit",
                disabled: lookupLoading,
                className: "px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors disabled:opacity-50",
                children: lookupLoading ? "Locating..." : "Lookup"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "mt-3 flex items-center gap-1.5 flex-wrap text-[10px]", children: [
            /* @__PURE__ */ jsx("span", { className: "text-slate-400 font-medium", children: "Quick Test:" }),
            ["DX-IT-000001", "DX-IT-000002", "DX-NET-000001", "DX-INF-000001"].map((code) => /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => {
                  setManualCode(code);
                  lookupAssetByCode(code);
                },
                className: "px-2 py-0.5 bg-slate-100 hover:bg-slate-200 font-mono text-slate-700 rounded transition-colors",
                children: code
              },
              code
            ))
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "lg:col-span-5 space-y-4", children: [
        lookupLoading && /* @__PURE__ */ jsxs("div", { className: "bg-white p-8 rounded-xl border border-slate-200 shadow-xs text-center space-y-2", children: [
          /* @__PURE__ */ jsx("div", { className: "w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-slate-500", children: "Searching SQL Server asset registry..." })
        ] }),
        lookupError && /* @__PURE__ */ jsxs("div", { className: "bg-white p-6 rounded-xl border border-rose-200 shadow-xs text-center space-y-2", children: [
          /* @__PURE__ */ jsx(AlertCircle, { className: "w-8 h-8 text-rose-500 mx-auto" }),
          /* @__PURE__ */ jsx("h4", { className: "text-xs font-bold text-rose-900", children: "Asset Record Not Found" }),
          /* @__PURE__ */ jsx("p", { className: "text-xs text-rose-600", children: lookupError })
        ] }),
        activeAsset && /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl border-2 border-indigo-500 shadow-lg p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between pb-3 border-b border-slate-100", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsx(CheckCircle2, { className: "w-5 h-5 text-emerald-600" }),
              /* @__PURE__ */ jsx("span", { className: "text-xs font-bold text-slate-900 uppercase tracking-wider", children: "Asset Identified" })
            ] }),
            /* @__PURE__ */ jsx(StatusBadge, { status: activeAsset.status })
          ] }),
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("span", { className: "font-mono text-lg font-bold text-indigo-600 block", children: activeAsset.asset_number }),
            /* @__PURE__ */ jsx("h3", { className: "text-sm font-bold text-slate-900 mt-0.5", children: activeAsset.name }),
            /* @__PURE__ */ jsxs("span", { className: "text-xs text-slate-500 block", children: [
              activeAsset.brand,
              " ",
              activeAsset.model
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200/80", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 block", children: "Category" }),
              /* @__PURE__ */ jsx("span", { className: "font-medium text-slate-800", children: activeAsset.category_name })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 block", children: "Serial Number" }),
              /* @__PURE__ */ jsx("span", { className: "font-mono font-medium text-slate-800 truncate block", children: activeAsset.serial_number || "N/A" })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 block", children: "Plant Location" }),
              /* @__PURE__ */ jsx("span", { className: "font-medium text-slate-800", children: activeAsset.plant_name })
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 block", children: "Current Custodian" }),
              /* @__PURE__ */ jsx("span", { className: "font-medium text-slate-800 truncate block", children: activeAsset.assigned_employee_name || "Unallocated" })
            ] })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "pt-2 grid grid-cols-2 gap-2", children: [
            /* @__PURE__ */ jsxs(
              "button",
              {
                onClick: () => onNavigate(`/inventory/${activeAsset.id}`),
                className: "col-span-2 py-2 px-3 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs flex items-center justify-center gap-1.5 transition-colors",
                children: [
                  /* @__PURE__ */ jsx(ExternalLink, { className: "w-3.5 h-3.5" }),
                  /* @__PURE__ */ jsx("span", { children: "Open Full Asset File" })
                ]
              }
            ),
            /* @__PURE__ */ jsxs(
              "button",
              {
                onClick: () => setPrintAsset(activeAsset),
                className: "py-1.5 px-3 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center gap-1.5 transition-colors",
                children: [
                  /* @__PURE__ */ jsx(Printer, { className: "w-3.5 h-3.5 text-slate-600" }),
                  /* @__PURE__ */ jsx("span", { children: "Print Label" })
                ]
              }
            ),
            /* @__PURE__ */ jsxs(
              "button",
              {
                onClick: () => onNavigate("/maintenance"),
                className: "py-1.5 px-3 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg flex items-center justify-center gap-1.5 transition-colors",
                children: [
                  /* @__PURE__ */ jsx(Wrench, { className: "w-3.5 h-3.5 text-amber-600" }),
                  /* @__PURE__ */ jsx("span", { children: "Log Ticket" })
                ]
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-xl border border-slate-200 shadow-xs p-4", children: [
          /* @__PURE__ */ jsxs("h4", { className: "text-xs font-bold text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-2", children: [
            /* @__PURE__ */ jsx(History, { className: "w-3.5 h-3.5 text-slate-400" }),
            /* @__PURE__ */ jsxs("span", { children: [
              "Session Scan History (",
              scanHistory.length,
              ")"
            ] })
          ] }),
          scanHistory.length === 0 ? /* @__PURE__ */ jsx("div", { className: "py-6 text-center text-xs text-slate-400", children: "Scanned items will appear here for rapid verification." }) : /* @__PURE__ */ jsx("div", { className: "space-y-2", children: scanHistory.map((h, i) => /* @__PURE__ */ jsxs(
            "div",
            {
              onClick: () => lookupAssetByCode(h.code),
              className: "p-2 rounded-lg bg-slate-50 hover:bg-indigo-50/50 border border-slate-100 flex items-center justify-between cursor-pointer transition-colors",
              children: [
                /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
                  /* @__PURE__ */ jsx("span", { className: "font-mono text-xs font-bold text-indigo-600 block", children: h.code }),
                  /* @__PURE__ */ jsx("span", { className: "text-[11px] text-slate-600 block truncate", children: h.assetName })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "text-right shrink-0", children: [
                  /* @__PURE__ */ jsx("span", { className: "text-[10px] font-mono text-slate-400 block", children: h.time }),
                  h.status && /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-600 font-medium", children: h.status })
                ] })
              ]
            },
            i
          )) })
        ] })
      ] })
    ] }),
    printAsset && /* @__PURE__ */ jsx(PrintLabelModal, { asset: printAsset, onClose: () => setPrintAsset(null) })
  ] });
};
export {
  QRScanner
};
