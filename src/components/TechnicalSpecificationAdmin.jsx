import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../services/api.js";

const emptyForm = (order = 0) => ({
  label: "",
  field_type: "Text",
  optionsText: "",
  is_required: false,
  display_order: order,
  is_enabled: true,
  min: "",
  max: "",
  min_length: "",
  max_length: "",
  pattern: "",
  min_date: "",
  max_date: ""
});

const optionalNumber = (value) => value === "" ? undefined : Number(value);

function formFromField(field) {
  const rules = field.validation_rules || {};
  return {
    ...emptyForm(field.display_order),
    label: field.label,
    field_type: field.field_type,
    optionsText: (field.options || []).join("\n"),
    is_required: field.is_required,
    is_enabled: field.is_enabled,
    min: rules.min ?? "",
    max: rules.max ?? "",
    min_length: rules.min_length ?? "",
    max_length: rules.max_length ?? "",
    pattern: rules.pattern ?? "",
    min_date: rules.min_date ?? "",
    max_date: rules.max_date ?? ""
  };
}

function toPayload(form) {
  let validationRules;
  if (form.field_type === "Number") {
    validationRules = { min: optionalNumber(form.min), max: optionalNumber(form.max) };
  } else if (form.field_type === "Text") {
    validationRules = {
      min_length: optionalNumber(form.min_length),
      max_length: optionalNumber(form.max_length),
      pattern: form.pattern || undefined
    };
  } else if (form.field_type === "Date") {
    validationRules = { min_date: form.min_date || undefined, max_date: form.max_date || undefined };
  }
  return {
    label: form.label.trim(),
    field_type: form.field_type,
    options: form.field_type === "Dropdown"
      ? form.optionsText.split(/\r?\n/).map((option) => option.trim()).filter(Boolean)
      : [],
    is_required: form.is_required,
    validation_rules: validationRules,
    display_order: Number(form.display_order),
    is_enabled: form.is_enabled
  };
}

const inputClass = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900";

export default function TechnicalSpecificationAdmin() {
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [fields, setFields] = useState([]);
  const [form, setForm] = useState(() => emptyForm());
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const fieldLoadVersion = useRef(0);

  const loadFields = useCallback(async () => {
    const requestVersion = ++fieldLoadVersion.current;
    if (!selectedCategoryId) {
      setFields([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const loadedFields = await api.getTechnicalSpecificationFields(selectedCategoryId);
      if (requestVersion === fieldLoadVersion.current) {
        setFields(loadedFields);
        setError("");
      }
    } catch (loadError) {
      if (requestVersion === fieldLoadVersion.current)
        setError(loadError.message || "Could not load technical specification fields.");
    } finally {
      if (requestVersion === fieldLoadVersion.current)
        setLoading(false);
    }
  }, [selectedCategoryId]);

  useEffect(() => {
    let active = true;
    api.getCategories().then((result) => {
      if (!active)
        return;
      const loadedCategories = result.categories || [];
      setCategories(loadedCategories);
      setSelectedCategoryId((current) => current || loadedCategories[0]?.id || "");
    }).catch((loadError) => {
      if (active)
        setError(loadError.message || "Could not load asset categories.");
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    loadFields();
    return () => { fieldLoadVersion.current += 1; };
  }, [loadFields]);

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm(fields.length));
    setError("");
  };

  const saveField = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = { ...toPayload(form), category_id: selectedCategoryId };
      if (editingId)
        await api.updateTechnicalSpecificationField(editingId, payload);
      else
        await api.createTechnicalSpecificationField(payload);
      resetForm();
      setSuccess(editingId ? "Field updated." : "Field added.");
      await loadFields();
    } catch (saveError) {
      setError(saveError.message || "Could not save this field.");
    } finally {
      setSaving(false);
    }
  };

  const toggleField = async (field) => {
    setBusyId(field.id);
    setError("");
    setSuccess("");
    try {
      await api.setTechnicalSpecificationFieldEnabled(field.id, selectedCategoryId, !field.is_enabled);
      await loadFields();
    } catch (toggleError) {
      setError(toggleError.message || "Could not change field status.");
    } finally {
      setBusyId(null);
    }
  };

  const deleteField = async (field) => {
    if (!window.confirm(`Remove "${field.label}" from future asset forms? Existing values will be retained.`))
      return;
    setBusyId(field.id);
    setError("");
    setSuccess("");
    try {
      await api.deleteTechnicalSpecificationField(field.id, selectedCategoryId);
      if (editingId === field.id)
        resetForm();
      setSuccess("Field removed. Existing asset values were retained.");
      await loadFields();
    } catch (deleteError) {
      setError(deleteError.message || "Could not remove this field.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <header>
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">Technical Specification Fields</h2>
        <p className="mt-1 text-xs text-slate-500">Configure reusable fields for one asset category. Removed or disabled fields keep their saved asset values.</p>
        <p className="mt-1 text-xs text-amber-700">Existing fields were carried forward to current categories to preserve behavior. Remove or disable fields where they do not apply.</p>
      </header>

      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {success && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}

      <label className="block max-w-sm text-xs font-semibold text-slate-600">
        Asset category
        <select className={inputClass} value={selectedCategoryId}
          onChange={(event) => {
            setSelectedCategoryId(event.target.value);
            setEditingId(null);
            setForm(emptyForm());
            setError("");
            setSuccess("");
          }}>
          <option value="">Select a category...</option>
          {categories.map((category) =>
            <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </label>

      {selectedCategoryId ? <>
      <form onSubmit={saveField} className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-semibold text-slate-600">
            Field label
            <input className={inputClass} required maxLength={200} value={form.label}
              onChange={(event) => setForm({ ...form, label: event.target.value })} />
          </label>
          <label className="text-xs font-semibold text-slate-600">
            Field type
            <select className={inputClass} value={form.field_type}
              onChange={(event) => setForm({ ...form, field_type: event.target.value })}>
              {["Text", "Number", "Dropdown", "Date", "Checkbox"].map((type) =>
                <option key={type} value={type}>{type}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-600">
            Display order
            <input className={inputClass} type="number" min="0" step="1" value={form.display_order}
              onChange={(event) => setForm({ ...form, display_order: event.target.value })} />
          </label>
          <div className="flex flex-wrap items-center gap-4 pt-5 text-xs text-slate-700">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.is_required}
                onChange={(event) => setForm({ ...form, is_required: event.target.checked })} />
              Mandatory
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.is_enabled}
                onChange={(event) => setForm({ ...form, is_enabled: event.target.checked })} />
              Enabled
            </label>
          </div>
        </div>

        {form.field_type === "Dropdown" && (
          <label className="block text-xs font-semibold text-slate-600">
            Dropdown options (one per line)
            <textarea className={inputClass} required rows={3} value={form.optionsText}
              onChange={(event) => setForm({ ...form, optionsText: event.target.value })} />
          </label>
        )}
        {form.field_type === "Text" && (
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-xs font-semibold text-slate-600">Minimum length
              <input className={inputClass} type="number" min="0" value={form.min_length}
                onChange={(event) => setForm({ ...form, min_length: event.target.value })} />
            </label>
            <label className="text-xs font-semibold text-slate-600">Maximum length
              <input className={inputClass} type="number" min="0" value={form.max_length}
                onChange={(event) => setForm({ ...form, max_length: event.target.value })} />
            </label>
            <label className="text-xs font-semibold text-slate-600">Pattern (regular expression)
              <input className={inputClass} value={form.pattern}
                onChange={(event) => setForm({ ...form, pattern: event.target.value })} />
            </label>
          </div>
        )}
        {form.field_type === "Number" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600">Minimum value
              <input className={inputClass} type="number" step="any" value={form.min}
                onChange={(event) => setForm({ ...form, min: event.target.value })} />
            </label>
            <label className="text-xs font-semibold text-slate-600">Maximum value
              <input className={inputClass} type="number" step="any" value={form.max}
                onChange={(event) => setForm({ ...form, max: event.target.value })} />
            </label>
          </div>
        )}
        {form.field_type === "Date" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600">Earliest date
              <input className={inputClass} type="date" value={form.min_date}
                onChange={(event) => setForm({ ...form, min_date: event.target.value })} />
            </label>
            <label className="text-xs font-semibold text-slate-600">Latest date
              <input className={inputClass} type="date" value={form.max_date}
                onChange={(event) => setForm({ ...form, max_date: event.target.value })} />
            </label>
          </div>
        )}

        <div className="flex justify-end gap-2">
          {editingId && <button type="button" onClick={resetForm} className="rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-white">Cancel edit</button>}
          <button type="submit" disabled={saving || !selectedCategoryId} className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">
            {saving ? "Saving..." : editingId ? "Save field changes" : "Add field"}
          </button>
        </div>
      </form>

      <div className="divide-y divide-slate-100">
        {loading ? <p className="py-5 text-center text-sm text-slate-400">Loading fields...</p> :
          fields.length === 0 ? <p className="py-5 text-center text-sm text-slate-400">No technical fields configured yet.</p> :
            fields.map((field) => (
              <div key={field.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800">{field.label}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">{field.field_type}</span>
                    <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${field.is_deleted ? "bg-rose-50 text-rose-700" : field.is_enabled ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                      {field.is_deleted ? "Removed" : field.is_enabled ? "Enabled" : "Disabled"}
                    </span>
                    {field.is_required && <span className="text-[10px] text-indigo-600">Mandatory</span>}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">Order {field.display_order}{field.options?.length ? ` · ${field.options.join(", ")}` : ""}</p>
                </div>
                <div className="flex gap-2">
                  {!field.is_deleted && <>
                    <button type="button" onClick={() => { setEditingId(field.id); setForm(formFromField(field)); setError(""); }}
                      className="rounded border border-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50">Edit</button>
                    <button type="button" disabled={busyId === field.id} onClick={() => toggleField(field)}
                      className="rounded border border-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                      {field.is_enabled ? "Disable" : "Enable"}
                    </button>
                    <button type="button" disabled={busyId === field.id} onClick={() => deleteField(field)}
                      className="rounded border border-rose-200 px-3 py-1.5 text-xs text-rose-700 hover:bg-rose-50 disabled:opacity-50">Remove</button>
                  </>}
                </div>
              </div>
            ))}
      </div>
      </> : <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">Select a category to configure its asset fields.</p>}
    </section>
  );
}
