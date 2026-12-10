"use client";
// The drop zone IS a real <input type="file">, wrapped in a <label>:
// keyboard users tab to it and press Enter/Space, screen readers announce it,
// and dragging files onto it works too. Nothing is uploaded: we only read the
// File objects the browser gives us.
import { useId, useState } from "react";
import { Plus, Upload } from "lucide-react";

export default function DropZone({ accept, onFiles, title, hint, addMoreLabel, compact = false, multiple = true }) {
  const inputId = useId();
  const hintId = useId();
  const [dragging, setDragging] = useState(false);

  function handleFiles(fileList) {
    const files = Array.from(fileList ?? []);
    if (files.length) onFiles(files);
  }

  const dragProps = {
    onDragOver: (event) => {
      event.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (event) => {
      event.preventDefault();
      setDragging(false);
      handleFiles(event.dataTransfer.files);
    },
  };

  const input = (
    <input
      id={inputId}
      type="file"
      multiple={multiple}
      accept={accept}
      aria-describedby={hintId}
      className="peer sr-only"
      onChange={(event) => {
        handleFiles(event.target.files);
        event.target.value = ""; // allow choosing the same file again
      }}
    />
  );

  const ring = "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand";
  const border = dragging ? "border-brand bg-brand-soft" : "border-muted/50 bg-surface hover:border-brand";

  if (compact) {
    return (
      <div {...dragProps}>
        {input}
        <label
          htmlFor={inputId}
          className={`flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-3xl border-2 border-dashed px-5 font-medium ${border} ${ring}`}
        >
          <Plus aria-hidden="true" className="size-5 text-brand" strokeWidth={2} />
          {addMoreLabel}
        </label>
        <p id={hintId} className="sr-only">{hint}</p>
      </div>
    );
  }

  return (
    <div {...dragProps}>
      {input}
      <label
        htmlFor={inputId}
        className={`flex min-h-72 cursor-pointer flex-col items-center justify-center gap-4 rounded-hero border-2 border-dashed p-8 text-center ${border} ${ring}`}
      >
        <span className="flex size-16 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Upload aria-hidden="true" className="size-7" strokeWidth={2} />
        </span>
        <span className="font-heading text-card font-semibold tracking-section">{title}</span>
        <span id={hintId} className="text-sm text-muted">{hint}</span>
      </label>
    </div>
  );
}