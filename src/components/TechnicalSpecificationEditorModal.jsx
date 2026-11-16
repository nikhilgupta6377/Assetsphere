import { useState } from "react";
import { api } from "../services/api.js";
import { TechnicalSpecificationInputFields } from "./TechnicalSpecificationFields.jsx";

function readValues(json) {
  if (!json)
    return {};
  const value = JSON.parse(json);
  if (!value || Array.isArray(value) || typeof value !== "object")
    throw new Error("Saved technical specifications are not a JSON object.");
  return value;
}

export function TechnicalSpecificationEditorModal({ asset, fields, onClose, onSaved }) {
  const [initialState] = useState(() => {
    try {
      return { values: readValues(asset.custom_specs_json), error: null };
    } catch (error) {
      return { values: {}, error: error.message || "Saved technical specifications could not be read." };
    }
  });
  const [values, setValues] = useState(initialState.values);
  const [loadError] = useState(initialState.error);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loadError)
      return;
    setSaving(true);
    setError(null);
    try {
      await api.updateAsset(asset.id, { custom_specs_json: JSON.stringify(values) });
      await onSaved();
      onClose();
    } catch (saveError) {
      setError(saveError.message || "Failed to save technical specifications.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Edit Technical Specifications</h2>
            <p className="text-xs text-slate-500">{asset.asset_number}</p>
          </div>
          <button type="button" onClick={onClose} className="text-sm text-slate-500 hover:text-slate-900">Close</button>
        </div>
        {(loadError || error) && <p role="alert" className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{loadError || error}</p>}
        <TechnicalSpecificationInputFields
          fields={fields}
          values={values}
          onChange={(key, value) => setValues((current) => ({ ...current, [key]: value }))}
        />
        <div className="mt-6 flex justify-end gap-2 border-t border-slate-200 pt-4">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
          <button type="submit" disabled={saving || Boolean(loadError)} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {saving ? "Saving..." : "Save specifications"}
          </button>
        </div>
      </form>
    </div>
  );
}
