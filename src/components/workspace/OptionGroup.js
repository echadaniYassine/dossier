// A row of mutually exclusive choices (A4 / Letter / Fit to image).
// Built from real radio inputs inside a <fieldset>, so arrow keys, screen
// readers and form semantics work without extra code.
import { useId } from "react";

export default function OptionGroup({ legend, name, options, value, onChange, disabled }) {
  const id = useId();
  return (
    <fieldset disabled={disabled} className="min-w-0 disabled:opacity-50">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-2xl border border-muted/40 bg-canvas p-1">
        {options.map((option) => (
          <label key={option.value} className="relative">
            <input
              type="radio"
              name={`${name}-${id}`}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl px-2 text-center text-sm font-medium text-muted peer-checked:bg-surface peer-checked:text-ink peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-brand">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}