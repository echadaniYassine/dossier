// The one file a single-file tool is working on: a preview (or an icon),
// its name and details, and a button to remove it.
import { X } from "lucide-react";
import { t } from "@/lib/t";

export default function SingleFileCard({ file, preview, icon: Icon, details, removeLabel, onRemove, disabled }) {
  return (
    <div className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-3">
      <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand-soft text-brand">
        {preview ? (
          /* A local preview (blob: URL), so next/image doesn't apply here. */
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={preview} alt="" className="size-full object-cover" />
        ) : (
          <Icon aria-hidden="true" className="size-8" strokeWidth={2} />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{file.name}</span>
        <span className="block text-sm text-muted tabular-nums">{details}</span>
      </span>
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label={t(removeLabel, { name: file.name })}
        title={t(removeLabel, { name: file.name })}
        className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-30"
      >
        <X aria-hidden="true" className="size-5" strokeWidth={2} />
      </button>
    </div>
  );
}