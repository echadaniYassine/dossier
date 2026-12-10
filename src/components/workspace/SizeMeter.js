// Shows the selected files' total size against the limit, as text + a bar.
// The real "About 812 KB" estimate needs the PDF engine (milestone 3);
// until then this shows the honest number we have: the input size.
import { formatSize } from "@/lib/format-size";
import { t } from "@/lib/t";

export default function SizeMeter({ bytes, limitBytes, labels, locale }) {
  const ratio = limitBytes ? Math.min(bytes / limitBytes, 1) : 0;
  const under = limitBytes ? bytes <= limitBytes : true;

  return (
    <div className="rounded-2xl bg-canvas p-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-muted">{labels.selected}</span>
        <span className="font-heading text-xl font-semibold tabular-nums">{formatSize(bytes, locale)}</span>
      </div>
      {limitBytes > 0 && (
        <>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div className={`h-full rounded-full ${under ? "bg-brand" : "bg-muted"}`} style={{ width: `${ratio * 100}%` }} />
          </div>
          <p className="mt-2 flex justify-between gap-3 text-sm text-muted">
            <span>{under ? labels.underLimit : labels.overLimit}</span>
            <span className="tabular-nums">{t(labels.limit, { size: formatSize(limitBytes, locale) })}</span>
          </p>
        </>
      )}
    </div>
  );
}