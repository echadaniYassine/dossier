"use client";
// "PDF to images": one PDF in, one JPG or PNG per page out. The pages are
// drawn by pdf.js in a worker, at the resolution the user picks.
import { useId, useRef, useState } from "react";
import { FileImage, FileText, Images, Info, Lock, Shrink } from "lucide-react";
import DropZone from "@/components/workspace/DropZone";
import SingleFileCard from "@/components/workspace/SingleFileCard";
import OptionGroup from "@/components/workspace/OptionGroup";
import Switch from "@/components/workspace/Switch";
import JobProgress from "@/components/workspace/JobProgress";
import FilesResult from "@/components/workspace/FilesResult";
import ErrorNote from "@/components/workspace/ErrorNote";
import { useFilesJob } from "@/components/workspace/useFilesJob";
import { usePdfPreviews } from "@/components/tools/usePdfPreviews";
import { formatSize } from "@/lib/format-size";
import { plural } from "@/lib/plural";
import { t } from "@/lib/t";

const isPdf = (file) =>
  file.type === "application/pdf" || /\.pdf$/i.test(file.name);

// Turbopack bundles the worker file it finds in this exact expression.
const createWorker = () =>
  new Worker(
    new URL("../../workers/pdf-to-images.worker.js", import.meta.url),
    { type: "module" },
  );

export default function PdfToImagesTool({
  locale,
  ws,
  labels,
  job: jobLabels,
}) {
  const job = useFilesJob(createWorker);
  const describe = usePdfPreviews();
  const [file, setFileState] = useState(null);
  const [info, setInfo] = useState({ preview: null, pages: null, error: null });
  const [format, setFormat] = useState("jpg");
  const [dpi, setDpi] = useState("150");
  const [trim, setTrim] = useState(true);
  const [transparent, setTransparent] = useState(false);
  const trimId = useId();
  const transparentId = useId();
  const [announcement, setAnnouncement] = useState("");
  const previewRef = useRef(null);
  const currentFile = useRef(null);

  const running = job.state.status === "running";
  const errorText = (code, name) =>
    t(
      code === "password"
        ? jobLabels.passwordError
        : code === "corrupt"
          ? jobLabels.corruptError
          : labels.unknownError,
      { name },
    );

  // Choosing a file asks the preview worker for page 1 and the page count.
  // If another file was picked in the meantime, the late answer is ignored.
  function setFile(next) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    currentFile.current = next;
    setFileState(next);
    setInfo({ preview: null, pages: null, error: null });
    if (!next) return;
    describe(next).then(
      ({ preview, pages }) => {
        if (currentFile.current !== next) return;
        previewRef.current = URL.createObjectURL(preview);
        setInfo({ preview: previewRef.current, pages, error: null });
      },
      (error) => {
        if (currentFile.current === next)
          setInfo({
            preview: null,
            pages: null,
            error: error.code ?? "corrupt",
          });
      },
    );
  }

  function handleFiles(files) {
    const accepted = files.filter(isPdf);
    const messages = files
      .filter((f) => !isPdf(f))
      .map((f) => t(ws.rejected, { name: f.name }));
    if (accepted.length) {
      job.reset();
      setFile(accepted[0]);
      messages.push(
        accepted.length > 1
          ? t(labels.onlyOne, { name: accepted[0].name })
          : t(ws.added.one, { count: 1 }),
      );
    }
    setAnnouncement(messages.join(" "));
  }

  function startOver() {
    job.reset();
    setFile(null);
  }

  if (job.state.status === "done") {
    return (
      <FilesResult
        results={job.state.results}
        title={plural(labels.readyTitle, job.state.results.length, locale)}
        fileIcon={FileImage}
        labels={labels}
        jobLabels={jobLabels}
        locale={locale}
        next={{
          href: `/${locale}/tools/shrink`,
          icon: Shrink,
          title: labels.nextTitle,
          link: labels.nextLink,
        }}
        onStartOver={startOver}
        onBack={job.reset}
      />
    );
  }

  let action;
  if (running) {
    action = (
      <JobProgress
        progress={job.state.progress}
        labels={jobLabels}
        onCancel={job.cancel}
      />
    );
  } else {
    action = (
      <div className="space-y-3">
        {info.error && (
          <ErrorNote>{errorText(info.error, file?.name)}</ErrorNote>
        )}
        {job.state.status === "error" && (
          <ErrorNote>
            {errorText(job.state.code, job.state.fileName ?? file?.name)}
          </ErrorNote>
        )}
        {job.state.status === "cancelled" && (
          <p role="status" className="text-sm text-muted">
            {jobLabels.cancelled}
          </p>
        )}
        <button
          type="button"
          disabled={!file || !info.pages}
          data-primary-action
          onClick={() => job.start({ file, format, dpi: Number(dpi), trim, transparent: format === "png" && transparent })}
          className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-brand px-7 py-4 font-medium whitespace-nowrap text-brand-ink hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Images aria-hidden="true" className="size-5" strokeWidth={2} />
          {info.pages
            ? plural(labels.createCount, info.pages, locale)
            : labels.create}
        </button>
      </div>
    );
  }

  return (
    <>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div className="grid items-start gap-6 pb-14 lg:grid-cols-[1fr_400px]">
        <section aria-labelledby="file-heading" className="min-w-0 space-y-4">
          <h2 id="file-heading" className="sr-only">
            {ws.filesHeading}
          </h2>
          {file ? (
            <>
              <SingleFileCard
                file={file}
                preview={info.preview}
                icon={FileText}
                details={[
                  formatSize(file.size, locale),
                  info.pages
                    ? plural(jobLabels.pages, info.pages, locale)
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                removeLabel={ws.remove}
                onRemove={startOver}
                disabled={running}
              />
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
            <DropZone
              accept="application/pdf,.pdf"
              onFiles={handleFiles}
              title={labels.dropTitle}
              hint={labels.dropHint}
              multiple={false}
            />
          )}
        </section>

        <aside
          aria-labelledby="images-settings"
          className="rounded-hero border border-line bg-surface p-6 lg:sticky lg:top-6"
        >
          <h2
            id="images-settings"
            className="font-heading text-card font-semibold tracking-section"
          >
            {ws.settings}
          </h2>
          <div className="mt-5 space-y-5">
            <OptionGroup
              legend={labels.format}
              name="format"
              value={format}
              onChange={(value) => {
                setFormat(value);
                job.reset();
              }}
              disabled={running}
              options={[
                { value: "jpg", label: "JPG" },
                { value: "png", label: "PNG" },
              ]}
            />
            <OptionGroup
              legend={labels.resolution}
              name="dpi"
              value={dpi}
              onChange={(value) => {
                setDpi(value);
                job.reset();
              }}
              disabled={running}
              options={[
                { value: "150", label: labels.screen },
                { value: "300", label: labels.print },
              ]}
            />
            <div className="flex items-center justify-between gap-4">
              <div>
                <p id={`${trimId}-label`} className="text-sm font-medium">
                  {labels.trim}
                </p>
                <p id={`${trimId}-hint`} className="text-sm text-muted">
                  {labels.trimHint}
                </p>
              </div>
              <Switch
                checked={trim}
                onChange={(value) => {
                  setTrim(value);
                  job.reset();
                }}
                labelledBy={`${trimId}-label`}
                describedBy={`${trimId}-hint`}
                disabled={running}
              />
            </div>
            {format === "png" && (
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p id={`${transparentId}-label`} className="text-sm font-medium">{labels.transparent}</p>
                  <p id={`${transparentId}-hint`} className="text-sm text-muted">{labels.transparentHint}</p>
                </div>
                <Switch
                  checked={transparent}
                  onChange={(value) => {
                    setTransparent(value);
                    job.reset();
                  }}
                  labelledBy={`${transparentId}-label`}
                  describedBy={`${transparentId}-hint`}
                  disabled={running}
                />
              </div>
            )}
          </div>
          <div className="mt-4 flex gap-3 rounded-2xl bg-brand-soft p-4 text-sm">
            <Info
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-brand"
              strokeWidth={2}
            />
            <p>{format === "png" ? labels.pngNote : labels.jpgNote}</p>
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
