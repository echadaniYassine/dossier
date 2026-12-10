"use client";
// Replaces the "Create" button while the worker runs: a progress bar, a live
// text that screen readers announce, and a Cancel button.
import { t } from "@/lib/t";
import { PRIMARY_ACTION, focusSoon } from "@/lib/focus-soon";
import { useFocusOnMount } from "./useFocusOnMount";

function describe(progress, labels) {
  if (progress.phase === "optimize") return t(labels.optimizing, { pass: progress.pass });
  if (progress.phase === "prepare") return t(labels.preparing, progress);
  if (progress.phase === "build") return t(labels.building, progress);
  if (progress.phase === "merge") return t(labels.merging, progress);
  if (progress.phase === "convert") return t(labels.converting, progress);
  if (progress.phase === "split") return t(labels.splitting, progress);
  if (progress.phase === "organize") return labels.organizing;
  if (progress.phase === "render") return t(labels.rendering, progress);
  return labels.starting;
}

export default function JobProgress({ progress, labels, onCancel }) {
  // The search phase has no known end, so the bar is indeterminate (no value).
  const value = progress.total ? progress.current / progress.total : null;
  const text = describe(progress, labels);
  // The Create button was just replaced by this panel: keep focus on Cancel.
  const cancelRef = useFocusOnMount();

  return (
    <div className="space-y-3">
      <progress
        className="sr-only"
        aria-label={text}
        {...(value === null ? {} : { value: Math.round(value * 100), max: 100 })}
      />
      <div className="h-3 overflow-hidden rounded-full bg-line" aria-hidden="true">
        {value === null ? (
          <div className="h-full w-1/3 animate-pulse rounded-full bg-brand" />
        ) : (
          <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${value * 100}%` }} />
        )}
      </div>
      <p aria-live="polite" className="text-sm text-muted">{text}</p>
      <button
        ref={cancelRef}
        type="button"
        onClick={() => { onCancel(); focusSoon(PRIMARY_ACTION); }}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-muted/40 bg-surface px-7 font-medium hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        {labels.cancel}
      </button>
    </div>
  );
}