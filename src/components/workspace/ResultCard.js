"use client";
// Result screen (section 7.3): the file is ready, with its real size checked
// against the limit. The download is a local blob: URL, nothing is uploaded.
// Shared by the tools: each passes its file name, an optional "before" size,
// and the next tool to suggest.
import Link from "next/link";
import { ArrowRight, Check, Download, FileText, RotateCcw } from "lucide-react";
import { formatSize } from "@/lib/format-size";
import { plural } from "@/lib/plural";
import { t } from "@/lib/t";
import { numberLocale } from "@/i18n/config";
import { useFocusOnMount } from "./useFocusOnMount";
import { FILE_INPUT, PRIMARY_ACTION, focusSoon } from "@/lib/focus-soon";

const secondaryButton =
  "inline-flex min-h-14 items-center justify-center gap-2 rounded-full border border-muted/40 bg-surface px-7 font-medium hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export default function ResultCard({ result, labels, locale, fileName, title, beforeBytes, next, onStartOver, onBack, backLabel }) {
  const headingRef = useFocusOnMount();
  const underLimit = result.targetBytes && result.bytes <= result.targetBytes;
  const details = [formatSize(result.bytes, locale)];
  if (result.pages) details.push(plural(labels.pages, result.pages, locale));
  const NextIcon = next.icon;

  return (
    <div className="mx-auto max-w-160 space-y-6 pb-14">
      <section aria-labelledby="result-title" className="rounded-hero border border-line bg-surface p-6 text-center md:p-10">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-highlight text-highlight-ink">
          <Check aria-hidden="true" className="size-8" strokeWidth={2.5} />
        </span>
        <h2 id="result-title" ref={headingRef} tabIndex={-1} className="mt-5 text-section font-bold tracking-section focus:outline-none">{title ?? labels.readyTitle}</h2>

        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-line p-3 text-start">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-ink">
            <FileText aria-hidden="true" className="size-6" strokeWidth={2} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{fileName}</span>
            <span className="block text-sm text-muted tabular-nums">{details.join(" · ")}</span>
          </span>
        </div>

        {beforeBytes > 0 && (
          <p className="mt-4 text-muted tabular-nums">
            {t(labels.beforeAfter, {
              before: formatSize(beforeBytes, locale),
              after: formatSize(result.bytes, locale),
              percent: new Intl.NumberFormat(numberLocale(locale), { style: "percent" }).format(1 - result.bytes / beforeBytes),
            })}
          </p>
        )}

        {underLimit && (
          <p className="mt-3 flex items-center justify-center gap-2 font-medium text-brand">
            <Check aria-hidden="true" className="size-5" strokeWidth={2.5} />
            {t(labels.underLimit, { size: formatSize(result.targetBytes, locale) })}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
          <a
            href={result.url}
            download={fileName}
            className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-brand px-7 font-medium text-brand-ink hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Download aria-hidden="true" className="size-5" strokeWidth={2} />
            {labels.download}
          </a>
          {onBack && (
            <button type="button" onClick={() => { onBack(); focusSoon(PRIMARY_ACTION); }} className={secondaryButton}>
              {backLabel}
            </button>
          )}
          <button type="button" onClick={() => { onStartOver(); focusSoon(FILE_INPUT); }} className={secondaryButton}>
            <RotateCcw aria-hidden="true" className="size-4" strokeWidth={2} />
            {labels.startOver}
          </button>
        </div>
        <p className="mt-5 text-sm text-muted">{labels.nothingUploaded}</p>
      </section>

      <Link
        href={next.href}
        className="flex items-center gap-4 rounded-3xl bg-brand-soft p-5 hover:bg-brand-soft/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-surface text-brand">
          <NextIcon aria-hidden="true" className="size-6" strokeWidth={2} />
        </span>
        <span className="flex-1">
          <span className="block font-medium">{next.title}</span>
          <span className="block text-sm text-brand">{next.link}</span>
        </span>
        <ArrowRight aria-hidden="true" className="size-5 text-brand rtl:-scale-x-100" strokeWidth={2} />
      </Link>
    </div>
  );
}