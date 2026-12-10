"use client";
// "Organize a PDF": one PDF in; rotate, reorder or remove its pages; save as
// one PDF or split into one PDF per page. Thumbnails come from pdf.js in a
// worker, the new file(s) from pdf-lib in another worker.
import { useState } from "react";
import { FileText, Info, LayoutGrid, Lock, Shrink, Undo2 } from "lucide-react";
import DropZone from "@/components/workspace/DropZone";
import SingleFileCard from "@/components/workspace/SingleFileCard";
import PageGrid from "@/components/workspace/PageGrid";
import OptionGroup from "@/components/workspace/OptionGroup";
import JobProgress from "@/components/workspace/JobProgress";
import ResultCard from "@/components/workspace/ResultCard";
import FilesResult from "@/components/workspace/FilesResult";
import ErrorNote from "@/components/workspace/ErrorNote";
import { useFilesJob } from "@/components/workspace/useFilesJob";
import { usePageList } from "@/components/tools/usePageList";
import { formatSize } from "@/lib/format-size";
import { plural } from "@/lib/plural";
import { t } from "@/lib/t";

const isPdf = (file) => file.type === "application/pdf" || /\.pdf$/i.test(file.name);

// Turbopack bundles the worker file it finds in this exact expression.
const createWorker = () =>
  new Worker(new URL("../../workers/organize.worker.js", import.meta.url), { type: "module" });

export default function OrganizeTool({ locale, ws, labels, job: jobLabels }) {
  const job = useFilesJob(createWorker);
  const list = usePageList();
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState("single");
  const [announcement, setAnnouncement] = useState("");

  const running = job.state.status === "running";
  const ready = list.status === "ready";
  const changed =
    list.pages.length !== list.all.length || list.pages.some((page, i) => page.index !== i || page.rotation !== 0);
  const errorText = (code, name) =>
    t(code === "password" ? jobLabels.passwordError : code === "corrupt" ? jobLabels.corruptError : labels.unknownError, { name });

  function choose(next) {
    job.reset();
    setFile(next);
    list.load(next);
  }

  function handleFiles(files) {
    const accepted = files.filter(isPdf);
    const messages = files.filter((f) => !isPdf(f)).map((f) => t(ws.rejected, { name: f.name }));
    if (accepted.length) {
      choose(accepted[0]);
      messages.push(accepted.length > 1 ? t(labels.onlyOne, { name: accepted[0].name }) : t(ws.added.one, { count: 1 }));
    }
    setAnnouncement(messages.join(" "));
  }

  function startOver() {
    job.reset();
    setFile(null);
    list.load(null);
  }

  const pageLabels = { ...labels, page: ws.page };
  const handlers = {
    onRotate: (page, delta) => {
      list.rotate(page.id, delta);
      setAnnouncement(t(labels.rotated, { n: page.index + 1, deg: (page.rotation + delta + 360) % 360 }));
      job.reset();
    },
    onMove: (page, to) => {
      list.moveTo(page.id, to);
      setAnnouncement(t(labels.movedPage, { n: page.index + 1, pos: to + 1 }));
      job.reset();
    },
    onRemove: (page) => {
      list.remove(page.id);
      setAnnouncement(t(labels.removedPage, { n: page.index + 1 }));
      job.reset();
    },
  };

  // ----- Result screens -----
  if (job.state.status === "done") {
    const back = job.reset;
    if (mode === "single") {
      const [result] = job.state.results;
      return (
        <ResultCard
          result={result}
          labels={jobLabels}
          locale={locale}
          title={labels.readyTitle}
          fileName={result.name}
          next={{ href: `/${locale}/tools/shrink`, icon: Shrink, title: labels.nextTitle, link: labels.nextLink }}
          onStartOver={startOver}
          onBack={back}
          backLabel={jobLabels.editSettings}
        />
      );
    }
    return (
      <FilesResult
        results={job.state.results}
        title={plural(labels.splitReadyTitle, job.state.results.length, locale)}
        fileIcon={FileText}
        labels={labels}
        jobLabels={jobLabels}
        locale={locale}
        next={{ href: `/${locale}/tools/merge-pdfs`, icon: LayoutGrid, title: labels.nextSplitTitle, link: labels.nextSplitLink }}
        onStartOver={startOver}
        onBack={back}
      />
    );
  }

  // ----- Action area -----
  let action;
  if (running) {
    action = <JobProgress progress={job.state.progress} labels={jobLabels} onCancel={job.cancel} />;
  } else {
    action = (
      <div className="space-y-3">
        {job.state.status === "error" && <ErrorNote>{errorText(job.state.code, job.state.fileName ?? file?.name)}</ErrorNote>}
        {job.state.status === "cancelled" && <p role="status" className="text-sm text-muted">{jobLabels.cancelled}</p>}
        <button
          type="button"
          disabled={!ready || list.pages.length === 0}
          data-primary-action
          onClick={() => job.start({ file, mode, pages: list.pages.map(({ index, rotation }) => ({ index, rotation })) })}
          className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-brand px-7 py-4 font-medium whitespace-nowrap text-brand-ink hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40"
        >
          <FileText aria-hidden="true" className="size-5" strokeWidth={2} />
          {mode === "split" ? plural(labels.createSplit, list.pages.length, locale) : labels.create}
        </button>
      </div>
    );
  }

  return (
    <>
      <p aria-live="polite" className="sr-only">{announcement}</p>

      <div className="grid items-start gap-6 pb-14 lg:grid-cols-[1fr_400px]">
        <section aria-labelledby="pages-heading" className="min-w-0 space-y-4">
          <h2 id="pages-heading" className="sr-only">{labels.pagesHeading}</h2>
          {file ? (
            <>
              <SingleFileCard
                file={file}
                icon={FileText}
                details={[formatSize(file.size, locale), list.all.length ? plural(jobLabels.pages, list.all.length, locale) : null]
                  .filter(Boolean)
                  .join(" · ")}
                removeLabel={ws.remove}
                onRemove={startOver}
                disabled={running}
              />
              {list.status === "error" && <ErrorNote>{errorText(list.code, file.name)}</ErrorNote>}
              {list.status === "loading" && (
                <p role="status" className="text-sm text-muted">{labels.loading}</p>
              )}
              {list.pages.length > 0 && <PageGrid pages={list.pages} labels={pageLabels} disabled={running} {...handlers} />}
              {!running && (
                <DropZone
                  accept="application/pdf,.pdf"
                  onFiles={handleFiles}
                  title={labels.dropTitle}
                  hint={labels.dropHint}
                  addMoreLabel={labels.replace}
                  compact
                  multiple={false}
                />
              )}
            </>
          ) : (
            <DropZone accept="application/pdf,.pdf" onFiles={handleFiles} title={labels.dropTitle} hint={labels.dropHint} multiple={false} />
          )}
        </section>

        <aside aria-labelledby="organize-settings" className="rounded-hero border border-line bg-surface p-6 lg:sticky lg:top-6">
          <h2 id="organize-settings" className="font-heading text-card font-semibold tracking-section">{ws.settings}</h2>
          {list.all.length > 0 && (
            <p className="mt-4 font-heading text-xl font-semibold tabular-nums">
              {t(labels.keptOf, { kept: list.pages.length, total: list.all.length })}
            </p>
          )}
          <div className="mt-5">
            <OptionGroup
              legend={labels.output}
              name="output"
              value={mode}
              onChange={(value) => {
                setMode(value);
                job.reset();
              }}
              disabled={running}
              options={[
                { value: "single", label: labels.single },
                { value: "split", label: labels.split },
              ]}
            />
          </div>
          <div className="mt-4 flex gap-3 rounded-2xl bg-brand-soft p-4 text-sm">
            <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand" strokeWidth={2} />
            <p>{labels.note}</p>
          </div>
          <div className="mt-6 space-y-4">
            {changed && !running && (
              <button
                type="button"
                onClick={() => {
                  list.restore();
                  job.reset();
                  setAnnouncement(labels.restored);
                }}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-muted/40 bg-surface px-6 font-medium hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <Undo2 aria-hidden="true" className="size-4" strokeWidth={2} />
                {labels.undo}
              </button>
            )}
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