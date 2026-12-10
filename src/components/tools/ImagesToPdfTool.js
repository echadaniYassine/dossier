"use client";
// Client Component: everything here reacts to the user (files, settings), and
// the files only exist in the browser. The page around it stays a Server
// Component and just passes the translated labels in as props.
import { useState } from "react";
import { ChevronDown, FileText, Layers, Lock } from "lucide-react";
import DropZone from "@/components/workspace/DropZone";
import FileGrid from "@/components/workspace/FileGrid";
import OptionGroup from "@/components/workspace/OptionGroup";
import TargetSize from "@/components/workspace/TargetSize";
import SizeMeter from "@/components/workspace/SizeMeter";
import JobProgress from "@/components/workspace/JobProgress";
import ResultCard from "@/components/workspace/ResultCard";
import TargetMissCard from "@/components/workspace/TargetMissCard";
import ErrorNote from "@/components/workspace/ErrorNote";
import { useFileList } from "@/components/workspace/useFileList";
import { useWorkerJob } from "@/components/workspace/useWorkerJob";
import { suggestTarget } from "@/lib/pdf/suggest-target";
import { formatSize } from "@/lib/format-size";
import { plural } from "@/lib/plural";
import { t } from "@/lib/t";
import { HEIC_ACCEPT, isHeic } from "@/lib/heic-file";

const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];
// The file type alone isn't enough: Windows often gives .heic files no type.
const isAccepted = (file) => ACCEPTED.includes(file.type) || isHeic(file);

// Turbopack bundles the worker file it finds in this exact expression.
const createWorker = () =>
  new Worker(new URL("../../workers/images-to-pdf.worker.js", import.meta.url), { type: "module" });

export default function ImagesToPdfTool({ locale, ws, labels, job: jobLabels }) {
  const { items, add, remove, moveTo, clear } = useFileList();
  const job = useWorkerJob(createWorker);
  const [pageSize, setPageSize] = useState("a4");
  const [orientation, setOrientation] = useState("auto");
  const [margin, setMargin] = useState("small");
  const [targetOn, setTargetOn] = useState(true);
  const [targetKb, setTargetKb] = useState(1000);
  const [announcement, setAnnouncement] = useState("");

  const empty = items.length === 0;
  const running = job.state.status === "running";
  const totalBytes = items.reduce((sum, item) => sum + item.file.size, 0);
  const limitBytes = targetOn ? targetKb * 1000 : 0;

  function handleFiles(files) {
    if (job.state.status !== "running") job.reset();
    const accepted = files.filter(isAccepted);
    const rejected = files.filter((file) => !isAccepted(file));
    if (accepted.length) add(accepted);
    const messages = [];
    if (accepted.length) messages.push(plural(ws.added, accepted.length, locale));
    rejected.forEach((file) => messages.push(t(ws.rejected, { name: file.name })));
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

  function create(targetBytes = limitBytes) {
    job.start({
      files: items.map((item) => item.file),
      settings: { pageSize, orientation, margin },
      targetBytes: targetBytes || null,
    });
  }

  function applySuggested(bytes) {
    setTargetKb(Math.round(bytes / 1000));
    create(bytes);
  }

  function startOver() {
    job.reset();
    clear();
  }

  // ----- Result screen -----
  if (job.state.status === "done") {
    return (
      <ResultCard
        result={job.state}
        labels={jobLabels}
        locale={locale}
        fileName={jobLabels.fileName}
        next={{ href: `/${locale}/tools/merge-pdfs`, icon: Layers, title: jobLabels.nextTitle, link: jobLabels.nextLink }}
        onStartOver={startOver}
        onBack={job.reset}
        backLabel={jobLabels.editSettings}
      />
    );
  }

  const settings = (
    <div className="space-y-6">
      <OptionGroup
        legend={labels.pageSize}
        name="page-size"
        value={pageSize}
        onChange={setPageSize}
        disabled={empty || running}
        options={[
          { value: "a4", label: labels.a4 },
          { value: "letter", label: labels.letter },
          { value: "fit", label: labels.fit },
        ]}
      />
      <OptionGroup
        legend={labels.orientation}
        name="orientation"
        value={orientation}
        onChange={setOrientation}
        disabled={empty || running || pageSize === "fit"}
        options={[
          { value: "auto", label: labels.auto },
          { value: "portrait", label: labels.portrait },
          { value: "landscape", label: labels.landscape },
        ]}
      />
      <OptionGroup
        legend={labels.margin}
        name="margin"
        value={margin}
        onChange={setMargin}
        disabled={empty || running}
        options={[
          { value: "none", label: labels.none },
          { value: "small", label: labels.small },
          { value: "medium", label: labels.medium },
        ]}
      />
      <TargetSize
        enabled={targetOn}
        onToggle={setTargetOn}
        valueKb={targetKb}
        onChange={setTargetKb}
        labels={labels}
        locale={locale}
        disabled={empty || running}
      />
    </div>
  );

  const brokenFile = items.find((item) => item.broken);
  const createButton = (
    <button
      type="button"
      disabled={empty || Boolean(brokenFile)}
      data-primary-action
      onClick={() => create()}
      className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-brand px-7 py-4 font-medium whitespace-nowrap text-brand-ink hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40"
    >
      <FileText aria-hidden="true" className="size-5" strokeWidth={2} />
      {labels.create}
    </button>
  );

  // What goes under the settings: progress, a problem, or the Create button.
  let action;
  if (running) {
    action = <JobProgress progress={job.state.progress} labels={jobLabels} onCancel={job.cancel} />;
  } else if (job.state.status === "target-miss") {
    action = (
      <TargetMissCard
        targetBytes={job.state.targetBytes}
        suggestedBytes={suggestTarget(job.state.smallestBytes)}
        labels={jobLabels}
        locale={locale}
        onUseSuggested={() => applySuggested(suggestTarget(job.state.smallestBytes))}
        onKeep={job.reset}
      />
    );
  } else {
    action = (
      <div className="space-y-3">
        {brokenFile && <ErrorNote>{t(jobLabels.decodeError, { name: brokenFile.file.name })}</ErrorNote>}
        {job.state.status === "error" && (
          <ErrorNote>
            {job.state.code === "decode"
              ? t(jobLabels.decodeError, { name: job.state.fileName })
              : jobLabels.unknownError}
          </ErrorNote>
        )}
        {job.state.status === "cancelled" && (
          <p role="status" className="text-sm text-muted">{jobLabels.cancelled}</p>
        )}
        {createButton}
      </div>
    );
  }

  return (
    <>
      {/* Screen readers hear what changed: files added, moved, removed. */}
      <p aria-live="polite" className="sr-only">{announcement}</p>

      <div className="grid items-start gap-6 pb-32 lg:grid-cols-[1fr_400px] lg:pb-14">
        {/* Left: files */}
        <section aria-labelledby="files-heading" className="min-w-0 space-y-4">
          <h2 id="files-heading" className="sr-only">{ws.filesHeading}</h2>
          {!empty && (
            <p className="text-sm font-medium text-muted" aria-hidden="true">
              {plural(ws.fileCount, items.length, locale, { size: formatSize(totalBytes, locale) })}
            </p>
          )}
          {!empty && (
            <FileGrid items={items} locale={locale} labels={ws} onMove={handleMove} onRemove={handleRemove} disabled={running} />
          )}
          {!running && (
            <DropZone
              accept={[...ACCEPTED, ...HEIC_ACCEPT].join(",")}
              onFiles={handleFiles}
              title={ws.dropTitle}
              hint={ws.dropHint}
              addMoreLabel={ws.addMore}
              compact={!empty}
            />
          )}
        </section>

        {/* Right: settings. On desktop a sticky panel, on mobile an accordion. */}
        <aside aria-labelledby="settings-heading" className="lg:sticky lg:top-6">
          <div className="hidden rounded-hero border border-line bg-surface p-6 lg:block">
            <h2 id="settings-heading" className="font-heading text-card font-semibold tracking-section">{ws.settings}</h2>
            <div className="mt-5">{settings}</div>
            <div className="mt-6 space-y-4">
              {!empty && !running && <SizeMeter bytes={totalBytes} limitBytes={limitBytes} labels={ws} locale={locale} />}
              {action}
              <p className="flex items-center justify-center gap-2 text-sm text-muted">
                <Lock aria-hidden="true" className="size-4" strokeWidth={2} />
                {ws.processedOnDevice}
              </p>
            </div>
          </div>

          <details className="group rounded-3xl border border-line bg-surface lg:hidden">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between rounded-3xl px-5 font-heading text-lg font-semibold focus-visible:outline-2 focus-visible:outline-brand">
              {ws.settings}
              <ChevronDown aria-hidden="true" className="size-5 text-muted transition-transform group-open:rotate-180" strokeWidth={2} />
            </summary>
            <div className="px-5 pb-5">{settings}</div>
          </details>
        </aside>
      </div>

      {/* Mobile sticky bar. It's a direct child of the page (no transformed
          parent), so `fixed` stays pinned to the screen. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 px-5 py-3 backdrop-blur lg:hidden">
        {running || job.state.status !== "idle" ? (
          action
        ) : (
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted">{ws.selected}</p>
              <p className="font-heading font-semibold tabular-nums">{formatSize(totalBytes, locale)}</p>
            </div>
            <div className="shrink-0">{createButton}</div>
          </div>
        )}
      </div>
    </>
  );
}