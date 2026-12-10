"use client";
// "Convert images": PNG / JPG / WebP, with a quality setting for JPG and WebP.
import { useId, useState } from "react";
import { FileImage, Image as ImageIcon, Info, Lock, Repeat } from "lucide-react";
import DropZone from "@/components/workspace/DropZone";
import FileGrid from "@/components/workspace/FileGrid";
import OptionGroup from "@/components/workspace/OptionGroup";
import JobProgress from "@/components/workspace/JobProgress";
import FilesResult from "@/components/workspace/FilesResult";
import ErrorNote from "@/components/workspace/ErrorNote";
import { useFileList } from "@/components/workspace/useFileList";
import { useConvertJob } from "@/components/tools/useConvertJob";
import { formatSize } from "@/lib/format-size";
import { plural } from "@/lib/plural";
import { t } from "@/lib/t";
import { HEIC_ACCEPT, isHeic } from "@/lib/heic-file";

const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];
// The file type alone isn't enough: Windows often gives .heic files no type.
const isAccepted = (file) => ACCEPTED.includes(file.type) || isHeic(file);
const FORMAT_NAMES = { png: "PNG", jpg: "JPG", webp: "WebP" };

export default function ConvertTool({ locale, ws, labels, job: jobLabels }) {
  const { items, add, remove, clear } = useFileList();
  const job = useConvertJob();
  const [format, setFormat] = useState("jpg");
  const [quality, setQuality] = useState(85);
  const [announcement, setAnnouncement] = useState("");
  const qualityId = useId();
  const qualityHintId = useId();

  const empty = items.length === 0;
  const running = job.state.status === "running";
  const totalBytes = items.reduce((sum, item) => sum + item.file.size, 0);
  const brokenFile = items.find((item) => item.broken);

  function handleFiles(files) {
    if (!running) job.reset();
    const accepted = files.filter(isAccepted);
    const messages = files.filter((file) => !isAccepted(file)).map((file) => t(ws.rejected, { name: file.name }));
    if (accepted.length) {
      add(accepted);
      messages.unshift(plural(ws.added, accepted.length, locale));
    }
    setAnnouncement(messages.join(" "));
  }

  function handleRemove(item) {
    remove(item.id);
    job.reset();
    setAnnouncement(t(ws.removed, { name: item.file.name }));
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
        next={{ href: `/${locale}/tools/images-to-pdf`, icon: ImageIcon, title: labels.nextTitle, link: labels.nextLink }}
        onBack={job.reset}
        onStartOver={() => {
          job.reset();
          clear();
        }}
      />
    );
  }

  const errorMessage = () => {
    const { code, fileName } = job.state;
    if (code === "format-unsupported") return t(labels.unsupported, { format: FORMAT_NAMES[format] });
    if (code === "decode") return t(jobLabels.decodeError, { name: fileName });
    return jobLabels.unknownError;
  };

  return (
    <>
      <p aria-live="polite" className="sr-only">{announcement}</p>

      <div className="grid items-start gap-6 pb-14 lg:grid-cols-[1fr_400px]">
        <section aria-labelledby="files-heading" className="min-w-0 space-y-4">
          <h2 id="files-heading" className="sr-only">{ws.filesHeading}</h2>
          {!empty && (
            <>
              <p className="text-sm font-medium text-muted" aria-hidden="true">
                {plural(ws.fileCount, items.length, locale, { size: formatSize(totalBytes, locale) })}
              </p>
              <FileGrid items={items} locale={locale} labels={ws} onRemove={handleRemove} disabled={running} reorderable={false} />
            </>
          )}
          {!running && (
            <DropZone
              accept={[...ACCEPTED, ...HEIC_ACCEPT].join(",")}
              onFiles={handleFiles}
              title={labels.dropTitle}
              hint={labels.dropHint}
              addMoreLabel={ws.addMore}
              compact={!empty}
            />
          )}
        </section>

        <aside aria-labelledby="convert-settings" className="rounded-hero border border-line bg-surface p-6 lg:sticky lg:top-6">
          <h2 id="convert-settings" className="font-heading text-card font-semibold tracking-section">{ws.settings}</h2>
          <div className="mt-5 space-y-6">
            <OptionGroup
              legend={labels.format}
              name="format"
              value={format}
              onChange={setFormat}
              disabled={empty || running}
              options={Object.entries(FORMAT_NAMES).map(([value, label]) => ({ value, label }))}
            />

            {format === "png" ? (
              <p className="flex gap-3 rounded-2xl bg-brand-soft p-4 text-sm">
                <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand" strokeWidth={2} />
                {labels.pngNote}
              </p>
            ) : (
              <div>
                <div className="flex items-baseline justify-between">
                  <label htmlFor={qualityId} className="text-sm font-medium">{labels.quality}</label>
                  <span className="font-heading font-semibold tabular-nums" aria-hidden="true">{quality}</span>
                </div>
                <input
                  id={qualityId}
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={quality}
                  disabled={empty || running}
                  aria-describedby={qualityHintId}
                  onChange={(event) => setQuality(Number(event.target.value))}
                  className="mt-3 h-11 w-full cursor-pointer accent-brand disabled:cursor-not-allowed disabled:opacity-50"
                />
                <p id={qualityHintId} className="text-sm text-muted">{labels.qualityHint}</p>
              </div>
            )}

            {format === "jpg" && <p className="text-sm text-muted">{labels.jpgNote}</p>}
          </div>

          <div className="mt-6 space-y-4">
            {running ? (
              <JobProgress progress={job.state.progress} labels={jobLabels} onCancel={job.cancel} />
            ) : (
              <div className="space-y-3">
                {brokenFile && <ErrorNote>{t(jobLabels.decodeError, { name: brokenFile.file.name })}</ErrorNote>}
                {job.state.status === "error" && <ErrorNote>{errorMessage()}</ErrorNote>}
                {job.state.status === "cancelled" && <p role="status" className="text-sm text-muted">{jobLabels.cancelled}</p>}
                <button
                  type="button"
                  disabled={empty || Boolean(brokenFile)}
                  data-primary-action
                  onClick={() => job.start(items.map((item) => item.file), format, quality / 100)}
                  className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-brand px-7 py-4 font-medium whitespace-nowrap text-brand-ink hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Repeat aria-hidden="true" className="size-5" strokeWidth={2} />
                  {labels.create} · {FORMAT_NAMES[format]}
                </button>
              </div>
            )}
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