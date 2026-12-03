import { useEffect, useState } from "react";
import { Printer, X } from "lucide-react";
import QRCode from "qrcode";
import { createAssetQrPayload } from "../utils/assetQr.js";

export function QrOnlyPrintModal({ asset, onClose }) {
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setQrDataUrl("");
    setError("");
    QRCode.toDataURL(createAssetQrPayload(asset), {
      width: 400,
      margin: 2,
      errorCorrectionLevel: "L",
      color: { dark: "#000000", light: "#ffffff" }
    }).then((dataUrl) => {
      if (active) setQrDataUrl(dataUrl);
    }).catch((qrError) => {
      console.error("Failed to generate full asset QR:", qrError);
      if (active) setError("The asset details are too large to encode in a QR code.");
    });
    return () => { active = false; };
  }, [asset]);

  const printQr = () => {
    const printWindow = window.open("", "_blank", "width=520,height=520");
    if (!printWindow) {
      setError("Allow pop-ups to print the QR code.");
      return;
    }
    printWindow.onafterprint = () => printWindow.close();
    printWindow.document.open();
    printWindow.document.write(`<!doctype html>
      <html><head><meta charset="utf-8"><title></title>
      <style>
        @page { margin: 0; }
        html, body { width: 100%; height: 100%; margin: 0; }
        body { display: grid; place-items: center; background: #fff; }
        img { width: 70mm; height: 70mm; object-fit: contain; }
      </style></head><body><img src="${qrDataUrl}" alt=""></body></html>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.setTimeout(() => printWindow.print(), 250);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4">
      <section role="dialog" aria-modal="true" aria-label="Print asset QR code"
        className="w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Asset QR Code</h2>
          <button type="button" onClick={onClose} aria-label="Close QR code"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        {qrDataUrl ? (
          <img src={qrDataUrl} alt={`Full details QR code for ${asset.asset_number}`} className="mx-auto h-56 w-56" />
        ) : error ? (
          <p role="alert" className="py-8 text-center text-xs text-rose-700">{error}</p>
        ) : (
          <p className="py-8 text-center text-xs text-slate-500">Generating QR code...</p>
        )}
        {error && qrDataUrl && <p role="alert" className="mt-3 text-xs text-rose-700">{error}</p>}
        <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose}
            className="rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-slate-100">
            Close
          </button>
          <button type="button" onClick={printQr} disabled={!qrDataUrl}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
            <Printer className="h-3.5 w-3.5" />
            Print QR
          </button>
        </div>
      </section>
    </div>
  );
}
