"use client";
// Result screen for jobs that make several files (Convert images, PDF to
// images, Organize PDF split into pages): one row and one Download button
// per file, plus "Download all". No zip on purpose: each download is a
// plain local file (the browser may ask once to allow several downloads).
import Link from "next/link";
import { ArrowRight, Check, Download, RotateCcw } from "lucide-react";
import { formatSize } from "@/lib/format-size";
import { t } from "@/lib/t";
import { localeDir } from "@/i18n/config";
import { useFocusOnMount } from "./useFocusOnMount";
import { FILE_INPUT, PRIMARY_ACTION, focusSoon } from "@/lib/focus-soon";

const secondaryButton =
  "inline-flex min-h-14 items-center justify-center gap-2 rounded-full border border-muted/40 bg-surface px-7 font-medium hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

// Clicks each download link in turn, a moment apart, so the browser
// handles them one by one.
async function downloadAll(results) {
  for (const file of results) {
    const link = document.createElement("a");
    link.href = file.url;
    link.download = file.name;
    link.click();
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}

export default function FilesResult({ results, title, fileIcon: FileIcon, labels, jobLabels, locale, next, onStartOver, onBack }) {
  const headingRef = useFocusOnMount();
  const NextIcon = next.icon;
  return (
    <div className="mx-auto max-w-160 space-y-6 pb-14">
      <section aria-labelledby="result-title" className="rounded-hero border border-line bg-surface p-6 md:p-10">
        <div className="text-center">
          <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-highlight text-highlight-ink">
            <Check aria-hidden="true" className="size-8" strokeWidth={2.5} />
          </span>
          <h2 id="result-title" ref={headingRef} tabIndex={-1} className="mt-5 text-section font-bold tracking-section focus:outline-none">
            {title}
          </h2>
        </div>

        {results.length > 1 && (
          <button
            type="button"
            onClick={() => downloadAll(results)}
            className="mt-6 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-brand px-7 font-medium text-brand-ink hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Download aria-hidden="true" className="size-5" strokeWidth={2} />
            {t(labels.downloadAll, { count: results.length })}
          </button>
        )}

        <ul className="mt-6 max-h-112 space-y-2 overflow-y-auto">
          {results.map((file) => (
            <li key={file.url} className="flex items-center gap-3 rounded-2xl border border-line p-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <FileIcon aria-hidden="true" className="size-6" strokeWidth={2} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{file.name}</span>
                <span className="block text-sm text-muted tabular-nums">
                  {file.beforeBytes ? `${formatSize(file.beforeBytes, locale)} ${localeDir(locale) === "rtl" ? "←" : "→"} ` : ""}
                  {formatSize(file.bytes, locale)}
                </span>
              </span>
              <a
                href={file.url}
                download={file.name}
                aria-label={t(labels.downloadFile, { name: file.name })}
                title={t(labels.downloadFile, { name: file.name })}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  results.length > 1
                    ? "border border-muted/40 bg-surface hover:border-muted"
                    : "bg-brand text-brand-ink hover:bg-brand/90"
                }`}
              >
                <Download aria-hidden="true" className="size-5" strokeWidth={2} />
                <span className="hidden sm:inline">{jobLabels.download}</span>
              </a>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button type="button" onClick={() => { onBack(); focusSoon(PRIMARY_ACTION); }} className={secondaryButton}>
            {jobLabels.editSettings}
          </button>
          <button type="button" onClick={() => { onStartOver(); focusSoon(FILE_INPUT); }} className={secondaryButton}>
            <RotateCcw aria-hidden="true" className="size-4" strokeWidth={2} />
            {jobLabels.startOver}
          </button>
        </div>
        <p className="mt-5 text-center text-sm text-muted">{jobLabels.nothingUploaded}</p>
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