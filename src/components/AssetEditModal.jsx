import { useState } from "react";
import { api } from "../services/api.js";

export function AssetEditModal({ asset, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: asset.name || "",
    condition: asset.condition || "New",
    purchase_date: asset.purchase_date || "",
    purchase_cost: asset.purchase_cost ?? "",
    serial_number: asset.serial_number || "",
    barcode: asset.barcode || "",
    description: asset.description || ""
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.updateAsset(asset.id, {
        ...form,
        name: form.name.trim(),
        purchase_date: form.purchase_date || null,
        purchase_cost: form.purchase_cost === "" ? 0 : Number(form.purchase_cost),
        serial_number: form.serial_number.trim(),
        barcode: form.barcode.trim(),
        description: form.description.trim()
      });
      await onSaved();
      onClose();
    } catch (saveError) {
      setError(saveError.message || "Unable to update asset.");
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4">
      <form
        role="dialog"
        aria-modal="true"
        onSubmit={handleSubmit}
        className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-xl bg-white p-6 shadow-2xl"
      >
        <div>
          <h2 className="text-base font-bold text-slate-900">Edit Asset</h2>
          <p className="mt-1 font-mono text-xs text-slate-500">{asset.asset_number}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
            Asset name *
            <input required maxLength={200} value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-slate-700">
            Condition
            <select value={form.condition} onChange={(event) => updateField("condition", event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              {["New", "Good", "Fair", "Poor"].map((condition) => <option key={condition}>{condition}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-700">
            Purchase date
            <input type="date" value={form.purchase_date}
              onChange={(event) => updateField("purchase_date", event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-slate-700">
            Purchase cost
            <input type="number" min="0" step="0.01" value={form.purchase_cost}
              onChange={(event) => updateField("purchase_cost", event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-slate-700">
            Serial number
            <input maxLength={100} value={form.serial_number}
              onChange={(event) => updateField("serial_number", event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-slate-700">
            Barcode
            <input maxLength={100} value={form.barcode}
              onChange={(event) => updateField("barcode", event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
            Description
            <textarea rows="3" maxLength={2000} value={form.description}
              onChange={(event) => updateField("description", event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
        </div>
        {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <button type="button" disabled={saving} onClick={onClose}
            className="rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-50">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
