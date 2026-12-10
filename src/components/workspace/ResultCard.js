"use client";
// Result screen (section 7.3): the PDF is ready, with its real size checked
// against the limit. The download is a local blob: URL, nothing is uploaded.
import Link from "next/link";
import { ArrowRight, Check, Download, FileText, Layers, RotateCcw } from "lucide-react";
import { formatSize } from "@/lib/format-size";
import { plural } from "@/lib/plural";
import { t } from "@/lib/t";

export default function ResultCard({ result, labels, locale, onStartOver, onBack }) {
  const underLimit = result.targetBytes && result.bytes <= result.targetBytes;

  return (
    <div className="mx-auto max-w-160 space-y-6 pb-14">
      <section aria-labelledby="result-title" className="rounded-hero border border-line bg-surface p-6 text-center md:p-10">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-highlight text-ink">
          <Check aria-hidden="true" className="size-8" strokeWidth={2.5} />
        </span>
        <h2 id="result-title" className="mt-5 text-section font-bold tracking-section">{labels.readyTitle}</h2>

        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-line p-3 text-left">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-ink">
            <FileText aria-hidden="true" className="size-6" strokeWidth={2} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{labels.fileName}</span>
            <span className="block text-sm text-muted tabular-nums">
              {formatSize(result.bytes, locale)} · {plural(labels.pages, result.pages, locale)}
            </span>
          </span>
        </div>

        {underLimit && (
          <p className="mt-4 flex items-center justify-center gap-2 font-medium text-brand">
            <Check aria-hidden="true" className="size-5" strokeWidth={2.5} />
            {t(labels.underLimit, { size: formatSize(result.targetBytes, locale) })}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <a
            href={result.url}
            download={labels.fileName}
            className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-brand px-7 font-medium text-brand-ink hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Download aria-hidden="true" className="size-5" strokeWidth={2} />
            {labels.download}
          </a>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full border border-muted/40 bg-surface px-7 font-medium hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {labels.editSettings}
          </button>
          <button
            type="button"
            onClick={onStartOver}
            className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full border border-muted/40 bg-surface px-7 font-medium hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <RotateCcw aria-hidden="true" className="size-4" strokeWidth={2} />
            {labels.startOver}
          </button>
        </div>
        <p className="mt-5 text-sm text-muted">{labels.nothingUploaded}</p>
      </section>

      <Link
        href={`/${locale}/tools/merge-pdfs`}
        className="flex items-center gap-4 rounded-3xl bg-brand-soft p-5 hover:bg-brand-soft/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-surface text-brand">
          <Layers aria-hidden="true" className="size-6" strokeWidth={2} />
        </span>
        <span className="flex-1">
          <span className="block font-medium">{labels.nextTitle}</span>
          <span className="block text-sm text-brand">{labels.nextLink}</span>
        </span>
        <ArrowRight aria-hidden="true" className="size-5 text-brand" strokeWidth={2} />
      </Link>
    </div>
  );
}