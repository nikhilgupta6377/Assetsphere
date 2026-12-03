import { useState } from "react";
import { api } from "../services/api.js";

const HardwareCategoryCreateModal = ({ onCancel, onCreated }) => {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [type, setType] = useState("IT");
  const [prefix, setPrefix] = useState("DX-IT");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.createCategory({
        name: name.trim(),
        code: code.trim().toUpperCase(),
        type,
        prefix: prefix.trim().toUpperCase(),
        description: description.trim()
      });
      await onCreated();
    } catch (createError) {
      console.error("Failed to create hardware category:", createError);
      setError(createError.message || "Unable to create category.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-3 rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div>
          <h2 className="text-base font-bold text-slate-900">New Hardware Category</h2>
          <p className="mt-1 text-xs text-slate-500">The category will be available throughout hardware asset pages.</p>
        </div>
        <label className="block text-xs font-semibold text-slate-700">
          Category name *
          <input required maxLength={150} value={name} onChange={(event) => setName(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm font-normal text-slate-900" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-semibold text-slate-700">
            Type *
            <select value={type} onChange={(event) => {
              const nextType = event.target.value;
              setType(nextType);
              setPrefix(nextType === "Network" ? "DX-NET" : nextType === "Infrastructure" ? "DX-INF" : "DX-IT");
            }} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm font-normal text-slate-900">
              <option value="IT">IT Hardware</option>
              <option value="Network">Network Gear</option>
              <option value="Infrastructure">Infrastructure</option>
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Category code *
            <input required maxLength={30} value={code} onChange={(event) => setCode(event.target.value.toUpperCase())}
              className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm font-normal text-slate-900" />
          </label>
        </div>
        <label className="block text-xs font-semibold text-slate-700">
          Asset prefix *
          <input required maxLength={30} value={prefix} onChange={(event) => setPrefix(event.target.value.toUpperCase())}
            className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm font-normal text-slate-900" />
        </label>
        <label className="block text-xs font-semibold text-slate-700">
          Description
          <input maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm font-normal text-slate-900" />
        </label>
        {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-xs text-rose-700">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <button type="button" onClick={onCancel} className="rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-slate-100">Cancel</button>
          <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
            {saving ? "Saving..." : "Save Category"}
          </button>
        </div>
      </form>
    </div>
  );
};

export { HardwareCategoryCreateModal };
