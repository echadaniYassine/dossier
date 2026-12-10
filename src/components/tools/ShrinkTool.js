"use client";
// "Shrink to a size": one image or one PDF, one target size.
import { useEffect, useRef, useState } from "react";
import { FileText, Image as ImageIcon, Info, Lock, Shrink, X } from "lucide-react";
import DropZone from "@/components/workspace/DropZone";
import TargetSize from "@/components/workspace/TargetSize";
import SizeMeter from "@/components/workspace/SizeMeter";
import JobProgress from "@/components/workspace/JobProgress";
import ResultCard from "@/components/workspace/ResultCard";
import TargetMissCard from "@/components/workspace/TargetMissCard";
import ErrorNote from "@/components/workspace/ErrorNote";
import { useWorkerJob } from "@/components/workspace/useWorkerJob";
import { suggestTarget } from "@/lib/pdf/suggest-target";
import { formatSize } from "@/lib/format-size";
import { t } from "@/lib/t";
import { HEIC_ACCEPT, isHeic } from "@/lib/heic-file";
import { heicThumbnail } from "@/components/workspace/heic-thumbnail";

const ACCEPTED = ["image/png", "image/jpeg", "image/webp", "application/pdf"];
const isPdf = (file) => file.type === "application/pdf" || /\.pdf$/i.test(file.name);
const isAccepted = (file) => ACCEPTED.includes(file.type) || isPdf(file) || isHeic(file);

// Turbopack bundles the worker file it finds in this exact expression.
const createWorker = () =>
  new Worker(new URL("../../workers/shrink.worker.js", import.meta.url), { type: "module" });

function outputName(file, extension) {
  const base = file.name.replace(/\.[^.]+$/, "");
  return `${base}-small.${extension}`;
}

export default function ShrinkTool({ locale, ws, labels, targetLabels, job: jobLabels }) {
  const job = useWorkerJob(createWorker);
  const [file, setFileState] = useState(null);
  const [preview, setPreview] = useState(null);
  const previewRef = useRef(null);
  const [targetKb, setTargetKb] = useState(1000);
  const [announcement, setAnnouncement] = useState("");

  const running = job.state.status === "running";
  const targetBytes = targetKb * 1000;
  const pdf = file && isPdf(file);

  // Choosing a file also makes its preview URL (images only). The old URL is
  // released, and the last one when the page closes. A HEIC preview is made
  // in a worker and arrives a moment later; if the user picked another file
  // in the meantime, it's thrown away.
  const currentFile = useRef(null);
  function showPreview(url) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = url;
    setPreview(url);
  }
  function setFile(next) {
    currentFile.current = next;
    setFileState(next);
    if (!next || isPdf(next)) return showPreview(null);
    if (!isHeic(next)) return showPreview(URL.createObjectURL(next));
    showPreview(null);
    heicThumbnail(next)
      .then((blob) => {
        if (currentFile.current === next) showPreview(URL.createObjectURL(blob));
      })
      .catch(() => {}); // the shrink itself reports a file it can't read
  }

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    []
  );

  function handleFiles(files) {
    const accepted = files.filter(isAccepted);
    const messages = files.filter((f) => !isAccepted(f)).map((f) => t(ws.rejected, { name: f.name }));
    if (accepted.length) {
      job.reset();
      setFile(accepted[0]);
      if (accepted.length > 1) messages.push(t(labels.onlyOne, { name: accepted[0].name }));
      else messages.push(t(ws.added.one, { count: 1 }));
    }
    setAnnouncement(messages.join(" "));
  }

  function clearFile() {
    job.reset();
    setFile(null);
  }

  function shrink(bytes = targetBytes) {
    job.start({ file, targetBytes: bytes });
  }

  // ----- Result screen -----
  if (job.state.status === "done") {
    return (
      <ResultCard
        result={job.state}
        labels={jobLabels}
        locale={locale}
        fileName={outputName(file, job.state.extension)}
        title={job.state.extension === "pdf" ? jobLabels.readyTitle : jobLabels.readyImageTitle}
        beforeBytes={file.size}
        next={{ href: `/${locale}/tools/images-to-pdf`, icon: ImageIcon, title: labels.nextTitle, link: labels.nextLink }}
        onStartOver={clearFile}
      />
    );
  }

  let action;
  if (running) {
    action = <JobProgress progress={job.state.progress} labels={jobLabels} onCancel={job.cancel} />;
  } else if (job.state.status === "target-miss") {
    const suggested = suggestTarget(job.state.smallestBytes);
    action = (
      <TargetMissCard
        targetBytes={job.state.targetBytes}
        suggestedBytes={suggested}
        labels={jobLabels}
        locale={locale}
        onUseSuggested={() => {
          setTargetKb(Math.round(suggested / 1000));
          shrink(suggested);
        }}
        onKeep={job.reset}
      />
    );
  } else if (job.state.status === "already-under") {
    action = (
      <section role="status" className="rounded-3xl border border-line bg-surface p-5">
        <h3 className="font-heading font-semibold">
          {t(jobLabels.alreadyUnderTitle, { size: formatSize(job.state.targetBytes, locale) })}
        </h3>
        <p className="mt-1 text-sm text-muted">
          {t(jobLabels.alreadyUnderBody, { name: file.name, fileSize: formatSize(file.size, locale) })}
        </p>
        <button
          type="button"
          onClick={clearFile}
          className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-full border border-muted/40 bg-surface px-6 font-medium hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {jobLabels.chooseAnother}
        </button>
      </section>
    );
  } else {
    const errors = {
      password: jobLabels.passwordError,
      corrupt: jobLabels.corruptError,
      decode: jobLabels.decodeError,
    };
    action = (
      <div className="space-y-3">
        {job.state.status === "error" && (
          <ErrorNote>{t(errors[job.state.code] ?? labels.unknownError, { name: job.state.fileName ?? file?.name })}</ErrorNote>
        )}
        {job.state.status === "cancelled" && <p role="status" className="text-sm text-muted">{jobLabels.cancelled}</p>}
        <button
          type="button"
          disabled={!file}
          data-primary-action
          onClick={() => shrink()}
          className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-brand px-7 py-4 font-medium whitespace-nowrap text-brand-ink hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Shrink aria-hidden="true" className="size-5" strokeWidth={2} />
          {labels.create}
        </button>
      </div>
    );
  }

  const Icon = pdf ? FileText : ImageIcon;

  return (
    <>
      <p aria-live="polite" className="sr-only">{announcement}</p>

      <div className="grid items-start gap-6 pb-14 lg:grid-cols-[1fr_400px]">
        {/* Left: the file */}
        <section aria-labelledby="file-heading" className="min-w-0 space-y-4">
          <h2 id="file-heading" className="sr-only">{ws.filesHeading}</h2>
          {file ? (
            <>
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
                  <span className="block text-sm text-muted tabular-nums">{formatSize(file.size, locale)}</span>
                </span>
                <button
                  type="button"
                  onClick={clearFile}
                  disabled={running}
                  aria-label={t(ws.remove, { name: file.name })}
                  title={t(ws.remove, { name: file.name })}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-30"
                >
                  <X aria-hidden="true" className="size-5" strokeWidth={2} />
                </button>
              </div>

              {/* Honest note about what happens to the file (section 8, point 3). */}
              <div className="flex gap-3 rounded-3xl bg-brand-soft p-5">
                <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand" strokeWidth={2} />
                <div>
                  {pdf && <h3 className="font-heading font-semibold">{labels.pdfNoteTitle}</h3>}
                  <p className={pdf ? "mt-1 text-sm" : "text-sm"}>{pdf ? labels.pdfNote : labels.imageNote}</p>
                </div>
              </div>

              {!running && (
                <DropZone
                  accept={[...ACCEPTED, ...HEIC_ACCEPT].join(",")}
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
            <DropZone
              accept={[...ACCEPTED, ...HEIC_ACCEPT].join(",")}
              onFiles={handleFiles}
              title={labels.dropTitle}
              hint={labels.dropHint}
              multiple={false}
            />
          )}
        </section>

        {/* Right: target size and action */}
        <aside aria-labelledby="shrink-settings" className="rounded-hero border border-line bg-surface p-6 lg:sticky lg:top-6">
          <h2 id="shrink-settings" className="font-heading text-card font-semibold tracking-section">{ws.settings}</h2>
          <div className="mt-5">
            <TargetSize
              alwaysOn
              valueKb={targetKb}
              onChange={setTargetKb}
              labels={{ ...targetLabels, targetHint: labels.targetHint }}
              locale={locale}
              disabled={!file || running}
            />
          </div>
          <div className="mt-6 space-y-4">
            {file && !running && <SizeMeter bytes={file.size} limitBytes={targetBytes} labels={{ ...ws, selected: labels.selected }} locale={locale} />}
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