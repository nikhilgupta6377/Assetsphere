import { useEffect, useState } from "react";
import { api } from "../services/api.js";
import { TechnicalSpecificationInputFields } from "./TechnicalSpecificationFields.jsx";
import TechnicalSpecificationQuickAddModal from "./TechnicalSpecificationQuickAddModal.jsx";

export function TechnicalSpecificationCategoryFields({
  categoryId,
  categoryName,
  values,
  onChange,
  canManageFields
}) {
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [reloadVersion, setReloadVersion] = useState(0);

  useEffect(() => {
    let active = true;
    if (!categoryId) {
      setFields([]);
      setError("");
      setLoading(false);
      return () => { active = false; };
    }

    setFields([]);
    setError("");
    setLoading(true);
    api.getTechnicalSpecificationFields(categoryId)
      .then((loadedFields) => {
        if (active)
          setFields(loadedFields);
      })
      .catch((loadError) => {
        if (active)
          setError(loadError.message || "Could not load technical specification fields.");
      })
      .finally(() => {
        if (active)
          setLoading(false);
      });

    return () => { active = false; };
  }, [categoryId, reloadVersion]);

  const activeFieldCount = fields.filter((field) => field.is_enabled && !field.is_deleted).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Technical Specifications</h4>
        {canManageFields && categoryId && (
          <button type="button" onClick={() => setShowQuickAdd(true)}
            className="rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">
            + Add field
          </button>
        )}
      </div>

      {loading ? <p className="text-xs text-slate-400">Loading fields for this category...</p> :
        error ? <div role="alert" className="flex items-center justify-between gap-3 text-xs text-rose-600">
          <span>{error}</span>
          <button type="button" onClick={() => setReloadVersion((version) => version + 1)}
            className="shrink-0 font-semibold underline">Retry</button>
        </div> :
          activeFieldCount === 0 ?
            <p className="text-xs text-slate-400">
              No fields are enabled for this category.
              {canManageFields ? " Use “Add field” to configure one." : " Ask an administrator to configure them."}
            </p> :
            <TechnicalSpecificationInputFields fields={fields} values={values} onChange={onChange} />}

      {showQuickAdd && (
        <TechnicalSpecificationQuickAddModal
          categoryId={categoryId}
          categoryName={categoryName}
          displayOrder={fields.reduce((nextOrder, field) => Math.max(nextOrder, field.display_order + 1), 0)}
          onCancel={() => setShowQuickAdd(false)}
          onCreated={(field) => {
            setFields((current) => [...current, field]);
            setShowQuickAdd(false);
          }}
        />
      )}
    </div>
  );
}
