import { useState } from "react";
import { createPortal } from "react-dom";
import { api } from "../services/api.js";

const inputClass = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900";

export default function TechnicalSpecificationQuickAddModal({
  categoryId,
  categoryName,
  displayOrder,
  onCancel,
  onCreated
}) {
  const [label, setLabel] = useState("");
  const [fieldType, setFieldType] = useState("Text");
  const [optionsText, setOptionsText] = useState("");
  const [isRequired, setIsRequired] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    setSaving(true);
    setError("");
    try {
      const field = await api.createTechnicalSpecificationField({
        category_id: categoryId,
        label: label.trim(),
        field_type: fieldType,
        options: fieldType === "Dropdown"
          ? optionsText.split(/\r?\n/).map((option) => option.trim()).filter(Boolean)
          : [],
        is_required: isRequired,
        display_order: displayOrder,
        is_enabled: true
      });
      onCreated(field);
    } catch (saveError) {
      setError(saveError.message || "Could not add this field.");
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-add-specification-title"
        onSubmit={handleSubmit}
        className="w-full max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-2xl"
      >
        <div>
          <h3 id="quick-add-specification-title" className="text-base font-bold text-slate-900">Add a category field</h3>
          <p className="mt-1 text-xs text-slate-500">
            This field will be saved for {categoryName || "this category"} and appear on future {categoryName || "this category"} assets too.
          </p>
        </div>

        {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

        <label className="block text-xs font-semibold text-slate-600">
          Field label
          <input
            className={inputClass}
            required
            maxLength={200}
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            autoFocus
          />
        </label>

        <label className="block text-xs font-semibold text-slate-600">
          Field type
          <select className={inputClass} value={fieldType} onChange={(event) => setFieldType(event.target.value)}>
            {["Text", "Number", "Dropdown", "Date", "Checkbox"].map((type) =>
              <option key={type} value={type}>{type}</option>)}
          </select>
        </label>

        {fieldType === "Dropdown" && (
          <label className="block text-xs font-semibold text-slate-600">
            Dropdown options (one per line)
            <textarea
              className={inputClass}
              required
              rows={4}
              value={optionsText}
              onChange={(event) => setOptionsText(event.target.value)}
            />
          </label>
        )}

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={isRequired} onChange={(event) => setIsRequired(event.target.checked)} />
          Required for this category
        </label>

        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
          <button type="button" onClick={onCancel} disabled={saving}
            className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-50">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {saving ? "Saving..." : "Save field"}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}
