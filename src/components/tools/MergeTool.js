"use client";
// "Merge PDFs": drop PDFs, see page 1 and the page count of each, reorder,
// merge. Previews come from pdf.js in a worker, the merge from pdf-lib in
// another worker.
import { useState } from "react";
import { Info, Layers, Lock, Shrink } from "lucide-react";
import DropZone from "@/components/workspace/DropZone";
import FileGrid from "@/components/workspace/FileGrid";
import JobProgress from "@/components/workspace/JobProgress";
import ResultCard from "@/components/workspace/ResultCard";
import ErrorNote from "@/components/workspace/ErrorNote";
import { useFileList } from "@/components/workspace/useFileList";
import { useWorkerJob } from "@/components/workspace/useWorkerJob";
import { usePdfPreviews } from "@/components/tools/usePdfPreviews";
import { formatSize } from "@/lib/format-size";
import { plural } from "@/lib/plural";
import { t } from "@/lib/t";

const isPdf = (file) => file.type === "application/pdf" || /\.pdf$/i.test(file.name);

// Turbopack bundles the worker file it finds in this exact expression.
const createWorker = () =>
  new Worker(new URL("../../workers/merge.worker.js", import.meta.url), { type: "module" });

export default function MergeTool({ locale, ws, labels, job: jobLabels }) {
  const describe = usePdfPreviews();
  const { items, add, remove, moveTo, clear } = useFileList({ describe });
  const job = useWorkerJob(createWorker);
  const [announcement, setAnnouncement] = useState("");

  const running = job.state.status === "running";
  const totalBytes = items.reduce((sum, item) => sum + item.file.size, 0);
  const totalPages = items.reduce((sum, item) => sum + (item.pages ?? 0), 0);
  const allCounted = items.every((item) => item.pages !== null || item.broken);
  const brokenFile = items.find((item) => item.broken);
  const errorText = (code, name) =>
    t(code === "password" ? jobLabels.passwordError : jobLabels.corruptError, { name });

  function handleFiles(files) {
    if (!running) job.reset();
    const accepted = files.filter(isPdf);
    const messages = files.filter((file) => !isPdf(file)).map((file) => t(ws.rejected, { name: file.name }));
    if (accepted.length) {
      add(accepted);
      messages.unshift(plural(ws.added, accepted.length, locale));
    }
    setAnnouncement(messages.join(" "));
  }

  function handleMove(item, to) {
    moveTo(item.id, to);
    setAnnouncement(t(ws.moved, { name: item.file.name, n: to + 1 }));
  }

  function handleRemove(item) {
    remove(item.id);
    job.reset();
    setAnnouncement(t(ws.removed, { name: item.file.name }));
  }

  if (job.state.status === "done") {
    return (
      <ResultCard
        result={job.state}
        labels={jobLabels}
        locale={locale}
        title={labels.readyTitle}
        fileName={labels.fileName}
        next={{ href: `/${locale}/tools/shrink`, icon: Shrink, title: labels.nextTitle, link: labels.nextLink }}
        onStartOver={() => {
          job.reset();
          clear();
        }}
        onBack={job.reset}
        backLabel={jobLabels.editSettings}
      />
    );
  }

  let action;
  if (running) {
    action = <JobProgress progress={job.state.progress} labels={jobLabels} onCancel={job.cancel} />;
  } else {
    action = (
      <div className="space-y-3">
        {brokenFile && <ErrorNote>{errorText(brokenFile.error, brokenFile.file.name)}</ErrorNote>}
        {job.state.status === "error" && (
          <ErrorNote>
            {job.state.code === "unknown" ? jobLabels.unknownError : errorText(job.state.code, job.state.fileName)}
          </ErrorNote>
        )}
        {job.state.status === "cancelled" && <p role="status" className="text-sm text-muted">{jobLabels.cancelled}</p>}
        {items.length === 1 && <p className="text-sm text-muted">{labels.needTwo}</p>}
        <button
          type="button"
          disabled={items.length < 2 || Boolean(brokenFile)}
          data-primary-action
          onClick={() => job.start({ files: items.map((item) => item.file) })}
          className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-brand px-7 py-4 font-medium whitespace-nowrap text-brand-ink hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Layers aria-hidden="true" className="size-5" strokeWidth={2} />
          {labels.create}
        </button>
      </div>
    );
  }

  return (
    <>
      <p aria-live="polite" className="sr-only">{announcement}</p>

      <div className="grid items-start gap-6 pb-14 lg:grid-cols-[1fr_400px]">
        <section aria-labelledby="files-heading" className="min-w-0 space-y-4">
          <h2 id="files-heading" className="sr-only">{ws.filesHeading}</h2>
          {items.length > 0 && (
            <>
              <p className="text-sm font-medium text-muted" aria-hidden="true">
                {plural(ws.fileCount, items.length, locale, { size: formatSize(totalBytes, locale) })}
              </p>
              <FileGrid
                items={items}
                locale={locale}
                labels={ws}
                onMove={handleMove}
                onRemove={handleRemove}
                disabled={running}
                details={(item) => (item.pages ? plural(jobLabels.pages, item.pages, locale) : null)}
              />
            </>
          )}
          {!running && (
            <DropZone
              accept="application/pdf,.pdf"
              onFiles={handleFiles}
              title={labels.dropTitle}
              hint={labels.dropHint}
              addMoreLabel={ws.addMore}
              compact={items.length > 0}
            />
          )}
        </section>

        <aside aria-labelledby="merge-settings" className="rounded-hero border border-line bg-surface p-6 lg:sticky lg:top-6">
          <h2 id="merge-settings" className="font-heading text-card font-semibold tracking-section">{labels.title}</h2>
          {items.length > 0 && allCounted && (
            <p className="mt-4 font-heading text-xl font-semibold tabular-nums">
              {plural(labels.pagesTotal, totalPages, locale)}
            </p>
          )}
          <div className="mt-4 flex gap-3 rounded-2xl bg-brand-soft p-4 text-sm">
            <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand" strokeWidth={2} />
            <p>{labels.note}</p>
          </div>
          <div className="mt-6 space-y-4">
            {action}
            <p className="flex items-center justify-center gap-2 text-sm text-muted">
              <Lock aria-hidden="true" className="size-4" strokeWidth={2} />
              {ws.processedOnDevice}
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}