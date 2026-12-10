"use client";
// "Target size" switch + number field (in KB) + presets (500 KB, 1 MB, 2 MB).
import { useId } from "react";
import Switch from "./Switch";
import { formatSize, sizeUnit } from "@/lib/format-size";

const PRESETS_KB = [500, 1000, 2000];

export default function TargetSize({ enabled, onToggle, valueKb, onChange, labels, locale, disabled, alwaysOn = false }) {
  const titleId = useId();
  const hintId = useId();
  const fieldId = useId();

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p id={titleId} className="text-sm font-medium">{labels.targetSize}</p>
          <p id={hintId} className="text-sm text-muted">{labels.targetHint}</p>
        </div>
        {!alwaysOn && (
          <Switch checked={enabled} onChange={onToggle} labelledBy={titleId} describedBy={hintId} disabled={disabled} />
        )}
      </div>

      {(enabled || alwaysOn) && (
        <div className="mt-4 space-y-3">
          <label htmlFor={fieldId} className="sr-only">{labels.targetField}</label>
          <div className="flex items-center rounded-2xl border border-muted bg-surface focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand">
            <input
              id={fieldId}
              type="number"
              inputMode="numeric"
              min={50}
              step={50}
              value={valueKb}
              disabled={disabled}
              onChange={(event) => onChange(Number(event.target.value))}
              className="min-h-11 w-full min-w-0 rounded-2xl bg-transparent px-4 tabular-nums outline-none disabled:cursor-not-allowed"
            />
            <span className="pe-4 text-sm text-muted" aria-hidden="true">{sizeUnit("KB", locale)}</span>
          </div>
          <div className="flex gap-2">
            {PRESETS_KB.map((kb) => (
              <button
                key={kb}
                type="button"
                disabled={disabled}
                aria-pressed={valueKb === kb}
                onClick={() => onChange(kb)}
                className="min-h-11 flex-1 rounded-full border border-muted/40 px-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                {formatSize(kb * 1000, locale)}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}