import { Trash2 } from "lucide-react";

const activeFields = (fields) => fields
  .filter((field) => field.is_enabled && !field.is_deleted)
  .sort((left, right) => left.display_order - right.display_order || left.label.localeCompare(right.label));

export function TechnicalSpecificationInputFields({
  fields,
  values,
  onChange,
  onDeleteField,
  deletingFieldId
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {activeFields(fields).map((field) => {
        const value = values[field.field_key];
        const rules = field.validation_rules || {};
        const className = "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500";
        const update = (nextValue) => onChange(field.field_key, nextValue);

        return (
          <div key={field.id} className="min-w-0">
            <label className={field.field_type === "Checkbox" ? "flex items-center gap-2 text-sm text-slate-700" : "block text-sm text-slate-700"}>
              {field.field_type === "Checkbox" ? (
                <>
                  <input
                    type="checkbox"
                    checked={value === true}
                    required={field.is_required && value !== true}
                    onChange={(event) => update(event.target.checked)}
                  />
                  <span>{field.label}{field.is_required ? " *" : ""}</span>
                </>
              ) : (
                <>
                  <span className="mb-1 block font-medium">
                    {field.label}{field.is_required ? " *" : ""}
                  </span>
                  {field.field_type === "Dropdown" ? (
                    <select
                      className={className}
                      value={value ?? ""}
                      required={field.is_required}
                      onChange={(event) => update(event.target.value)}
                    >
                      <option value="">Select {field.label.toLowerCase()}...</option>
                      {field.options.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className={className}
                      type={field.field_type === "Number" ? "number" : field.field_type === "Date" ? "date" : "text"}
                      value={value ?? ""}
                      required={field.is_required}
                      step={field.field_type === "Number" ? "any" : undefined}
                      min={field.field_type === "Number" ? rules.min : field.field_type === "Date" ? rules.min_date : undefined}
                      max={field.field_type === "Number" ? rules.max : field.field_type === "Date" ? rules.max_date : undefined}
                      minLength={field.field_type === "Text" ? rules.min_length : undefined}
                      maxLength={field.field_type === "Text" ? rules.max_length : undefined}
                      pattern={field.field_type === "Text" ? rules.pattern : undefined}
                      onChange={(event) => {
                        const nextValue = event.target.value;
                        update(field.field_type === "Number" && nextValue !== "" ? Number(nextValue) : nextValue);
                      }}
                    />
                  )}
                </>
              )}
            </label>
            {onDeleteField && (
              <button
                type="button"
                disabled={deletingFieldId === field.id}
                onClick={() => onDeleteField(field)}
                aria-label={`Delete ${field.label} column`}
                className="mt-1 inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="h-3 w-3" />
                {deletingFieldId === field.id ? "Deleting..." : "Delete column"}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function TechnicalSpecificationValues({ fields, values }) {
  const fieldByKey = new Map(fields.map((field) => [field.field_key, field]));
  const entries = Object.entries(values).filter(([, value]) => value !== null && value !== "");

  if (entries.length === 0)
    return <p className="text-sm text-slate-400 italic">No technical specifications have been recorded.</p>;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
      {entries.map(([key, value]) => {
        const field = fieldByKey.get(key);
        const shownValue = typeof value === "boolean" ? (value ? "Yes" : "No") : String(value);
        return (
          <div key={key}>
            <span className="block text-slate-400">{field?.label || key}</span>
            <span className="mt-0.5 block font-semibold text-slate-900">{shownValue}</span>
            {field?.is_deleted && <span className="text-[10px] text-slate-400">Field removed</span>}
            {!field?.is_deleted && field && !field.is_enabled && <span className="text-[10px] text-slate-400">Field disabled</span>}
          </div>
        );
      })}
    </div>
  );
}
