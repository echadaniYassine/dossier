"use client";
// Client Component: everything here reacts to the user (files, settings), and
// the files only exist in the browser. The page around it stays a Server
// Component and just passes the translated labels in as props.
import { useState } from "react";
import { ChevronDown, FileText, Lock } from "lucide-react";
import DropZone from "@/components/workspace/DropZone";
import FileGrid from "@/components/workspace/FileGrid";
import OptionGroup from "@/components/workspace/OptionGroup";
import TargetSize from "@/components/workspace/TargetSize";
import SizeMeter from "@/components/workspace/SizeMeter";
import { useFileList } from "@/components/workspace/useFileList";
import { formatSize } from "@/lib/format-size";
import { plural } from "@/lib/plural";
import { t } from "@/lib/t";

const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];

export default function ImagesToPdfTool({ locale, ws, labels }) {
  const { items, add, remove, move } = useFileList();
  const [pageSize, setPageSize] = useState("a4");
  const [orientation, setOrientation] = useState("auto");
  const [margin, setMargin] = useState("small");
  const [targetOn, setTargetOn] = useState(true);
  const [targetKb, setTargetKb] = useState(1000);
  const [announcement, setAnnouncement] = useState("");

  const empty = items.length === 0;
  const totalBytes = items.reduce((sum, item) => sum + item.file.size, 0);
  const limitBytes = targetOn ? targetKb * 1000 : 0;

  function handleFiles(files) {
    const accepted = files.filter((file) => ACCEPTED.includes(file.type));
    const rejected = files.filter((file) => !ACCEPTED.includes(file.type));
    if (accepted.length) add(accepted);
    const messages = [];
    if (accepted.length) messages.push(plural(ws.added, accepted.length, locale));
    rejected.forEach((file) => messages.push(t(ws.rejected, { name: file.name })));
    setAnnouncement(messages.join(" "));
  }

  function handleMove(item, offset) {
    const index = items.findIndex((entry) => entry.id === item.id);
    move(item.id, offset);
    setAnnouncement(t(ws.moved, { name: item.file.name, n: index + offset + 1 }));
  }

  function handleRemove(item) {
    remove(item.id);
    setAnnouncement(t(ws.removed, { name: item.file.name }));
  }

  const settings = (
    <div className="space-y-6">
      <OptionGroup
        legend={labels.pageSize}
        name="page-size"
        value={pageSize}
        onChange={setPageSize}
        disabled={empty}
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
        disabled={empty || pageSize === "fit"}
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
        disabled={empty}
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
        disabled={empty}
      />
    </div>
  );

  // Milestone 3 wires this button to the PDF builder in a Web Worker.
  const createButton = (
    <button
      type="button"
      disabled={empty}
      className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-brand px-7 py-4 whitespace-nowrap font-medium text-brand-ink hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40"
    >
      <FileText aria-hidden="true" className="size-5" strokeWidth={2} />
      {labels.create}
    </button>
  );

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
            <FileGrid items={items} locale={locale} labels={ws} onMove={handleMove} onRemove={handleRemove} />
          )}
          <DropZone
            accept={ACCEPTED.join(",")}
            onFiles={handleFiles}
            title={ws.dropTitle}
            hint={ws.dropHint}
            addMoreLabel={ws.addMore}
            compact={!empty}
          />
        </section>

        {/* Right: settings. On desktop a sticky panel, on mobile an accordion. */}
        <aside aria-labelledby="settings-heading" className="lg:sticky lg:top-6">
          <div className="hidden rounded-hero border border-line bg-surface p-6 lg:block">
            <h2 id="settings-heading" className="font-heading text-card font-semibold tracking-section">{ws.settings}</h2>
            <div className="mt-5">{settings}</div>
            <div className="mt-6 space-y-4">
              {!empty && <SizeMeter bytes={totalBytes} limitBytes={limitBytes} labels={ws} locale={locale} />}
              {createButton}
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
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">{ws.selected}</p>
            <p className="font-heading font-semibold tabular-nums">{formatSize(totalBytes, locale)}</p>
          </div>
          <div className="shrink-0">{createButton}</div>
        </div>
      </div>
    </>
  );
}