"use client";
// Result screen for Convert images: one row and one Download button per file.
// No zip on purpose: each download is a plain local file.
import Link from "next/link";
import { ArrowRight, Check, Download, FileImage, Image as ImageIcon, RotateCcw } from "lucide-react";
import { formatSize } from "@/lib/format-size";
import { plural } from "@/lib/plural";
import { t } from "@/lib/t";
import { useFocusOnMount } from "./useFocusOnMount";
import { FILE_INPUT, PRIMARY_ACTION, focusSoon } from "@/lib/focus-soon";

const secondaryButton =
  "inline-flex min-h-14 items-center justify-center gap-2 rounded-full border border-muted/40 bg-surface px-7 font-medium hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export default function ConvertResults({ results, labels, jobLabels, locale, onStartOver, onBack }) {
  const headingRef = useFocusOnMount();
  return (
    <div className="mx-auto max-w-160 space-y-6 pb-14">
      <section aria-labelledby="result-title" className="rounded-hero border border-line bg-surface p-6 md:p-10">
        <div className="text-center">
          <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-highlight text-ink">
            <Check aria-hidden="true" className="size-8" strokeWidth={2.5} />
          </span>
          <h2 id="result-title" ref={headingRef} tabIndex={-1} className="mt-5 text-section font-bold tracking-section focus:outline-none">
            {plural(labels.readyTitle, results.length, locale)}
          </h2>
        </div>

        <ul className="mt-6 space-y-2">
          {results.map((file) => (
            <li key={file.url} className="flex items-center gap-3 rounded-2xl border border-line p-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <FileImage aria-hidden="true" className="size-6" strokeWidth={2} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{file.name}</span>
                <span className="block text-sm text-muted tabular-nums">
                  {formatSize(file.beforeBytes, locale)} → {formatSize(file.bytes, locale)}
                </span>
              </span>
              <a
                href={file.url}
                download={file.name}
                aria-label={t(labels.downloadFile, { name: file.name })}
                title={t(labels.downloadFile, { name: file.name })}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-brand px-4 font-medium text-brand-ink hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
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
        href={`/${locale}/tools/images-to-pdf`}
        className="flex items-center gap-4 rounded-3xl bg-brand-soft p-5 hover:bg-brand-soft/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-surface text-brand">
          <ImageIcon aria-hidden="true" className="size-6" strokeWidth={2} />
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