"use client";
// Shown when the target size can't be reached without making text unreadable.
// Calm wording, danger color used only on the icon. We never silently produce
// a file that misses the target.
import { AlertCircle } from "lucide-react";
import { formatSize } from "@/lib/format-size";
import { t } from "@/lib/t";

export default function TargetMissCard({ targetBytes, suggestedBytes, labels, locale, onUseSuggested, onKeep }) {
  const values = { target: formatSize(targetBytes, locale), suggest: formatSize(suggestedBytes, locale) };
  return (
    <section role="alert" className="rounded-3xl border border-line bg-surface p-5">
      <div className="flex gap-3">
        <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-danger" strokeWidth={2} />
        <div>
          <h3 className="font-heading font-semibold">{labels.missTitle}</h3>
          <p className="mt-1 text-sm text-muted">{t(labels.missBody, values)}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-2">
        <button
          type="button"
          onClick={onUseSuggested}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-6 font-medium text-brand-ink hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {t(labels.useSuggested, values)}
        </button>
        <button
          type="button"
          onClick={onKeep}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-muted/40 bg-surface px-6 font-medium hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {labels.keepSettings}
        </button>
      </div>
    </section>
  );
}