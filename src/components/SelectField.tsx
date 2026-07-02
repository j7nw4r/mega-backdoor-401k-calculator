import { useId } from "react";

interface Option<T extends string> {
  value: T;
  label: string;
}

interface SelectFieldProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: Option<T>[];
  /** Small grey hint shown under the field. */
  hint?: string;
}

/**
 * A labeled dropdown that mirrors NumberField's look (label above, bordered
 * control, hint below). Generic over its string-union value so callers keep
 * full type safety on both the value and the onChange payload.
 */
export function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
  hint,
}: SelectFieldProps<T>) {
  const id = useId();
  const descId = `${id}-desc`;

  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="mt-1 flex items-center rounded-md border border-slate-300 bg-white focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
        <select
          id={id}
          aria-describedby={hint ? descId : undefined}
          className="w-full bg-transparent px-3 py-1.5 text-slate-900 outline-none"
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      {hint ? (
        <span id={descId} className="mt-1 block text-xs text-slate-400">
          {hint}
        </span>
      ) : null}
    </div>
  );
}
