"use client";
// Files in the order they'll appear in the PDF.
// Reorder with the move buttons (keyboard and touch friendly), or by dragging
// a card with the mouse. Dragging is an extra, never the only way.
// Mobile: a compact list (small thumbnail on the left, up/down arrows).
// From sm (640px): a grid of cards (big thumbnail, left/right arrows).
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ImageOff, X } from "lucide-react";
import { formatSize } from "@/lib/format-size";
import { t } from "@/lib/t";

const DRAG_TYPE = "application/x-dossier-file";

function IconButton({ label, onClick, disabled, children, focusKey }) {
  return (
    <button
      type="button"
      data-focus-key={focusKey}
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-30"
    >
      {children}
    </button>
  );
}

export default function FileGrid({ items, locale, labels, onMove, onRemove, disabled, details, reorderable = true }) {
  const [dragId, setDragId] = useState(null);
  const [overIndex, setOverIndex] = useState(null);
  // After a move button is pressed, the card re-renders in its new place.
  // Keep focus on the same button of the same card, so keyboard users can
  // press it again. If that button is now disabled (first or last place),
  // focus the other arrow instead.
  const pendingFocus = useRef(null);
  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    pendingFocus.current = null;
    const find = (dir) => document.querySelector(`[data-focus-key="${pending.id}-${dir}"]:not(:disabled)`);
    (find(pending.dir) ?? find(pending.dir === "up" ? "down" : "up"))?.focus();
  }, [items]);

  function moveWithFocus(item, to, dir) {
    pendingFocus.current = { id: item.id, dir };
    onMove(item, to);
  }

  return (
    <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item, index) => {
        const name = item.file.name;
        const isOver = overIndex === index && dragId !== item.id;
        return (
          <li
            key={item.id}
            draggable={reorderable && !disabled}
            onDragStart={(event) => {
              event.dataTransfer.setData(DRAG_TYPE, item.id);
              event.dataTransfer.effectAllowed = "move";
              setDragId(item.id);
            }}
            onDragOver={(event) => {
              if (!event.dataTransfer.types.includes(DRAG_TYPE)) return; // a file from the desktop: let the drop zone handle it
              event.preventDefault();
              setOverIndex(index);
            }}
            onDragLeave={() => setOverIndex(null)}
            onDrop={(event) => {
              const id = event.dataTransfer.getData(DRAG_TYPE);
              if (!id) return;
              event.preventDefault();
              const dragged = items.find((entry) => entry.id === id);
              if (dragged) onMove(dragged, index);
              setOverIndex(null);
            }}
            onDragEnd={() => {
              setDragId(null);
              setOverIndex(null);
            }}
            className={`flex items-center overflow-hidden rounded-3xl border bg-surface sm:flex-col sm:items-stretch ${
              item.broken ? "border-danger" : isOver ? "border-brand" : "border-line"
            } ${dragId === item.id ? "opacity-50" : ""} ${disabled || !reorderable ? "" : "sm:cursor-grab"}`}
          >
            <div className="relative aspect-square w-20 shrink-0 overflow-hidden bg-canvas sm:aspect-4/3 sm:w-full">
              {item.url && (
                /* A local thumbnail (blob: URL), so next/image doesn't apply here. */
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={item.url} alt="" draggable={false} className="size-full object-contain" />
              )}
              {item.broken && (
                <span className="flex size-full items-center justify-center text-danger">
                  <ImageOff aria-hidden="true" className="size-6" strokeWidth={2} />
                </span>
              )}
              <span className="absolute top-1.5 inset-s-1.5 flex size-7 items-center justify-center rounded-full bg-highlight font-heading text-sm font-bold text-highlight-ink sm:top-3 sm:inset-s-3 sm:size-8">
                <span className="sr-only">{t(labels.page, { n: "" })}</span>
                {index + 1}
              </span>
            </div>
            <div className="flex min-w-0 flex-1 items-center gap-1 p-2 ps-3 sm:ps-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium" title={name}>{name}</p>
                <p className="text-sm text-muted tabular-nums">
                  {[formatSize(item.file.size, locale), details?.(item)].filter(Boolean).join(" · ")}
                </p>
              </div>
              {reorderable && (
                <>
                  <IconButton label={t(labels.moveUp, { name })} focusKey={`${item.id}-up`} onClick={() => moveWithFocus(item, index - 1, "up")} disabled={disabled || index === 0}>
                    <ChevronUp aria-hidden="true" className="size-5 sm:hidden" strokeWidth={2} />
                    <ChevronLeft aria-hidden="true" className="hidden size-5 sm:block rtl:-scale-x-100" strokeWidth={2} />
                  </IconButton>
                  <IconButton label={t(labels.moveDown, { name })} focusKey={`${item.id}-down`} onClick={() => moveWithFocus(item, index + 1, "down")} disabled={disabled || index === items.length - 1}>
                    <ChevronDown aria-hidden="true" className="size-5 sm:hidden" strokeWidth={2} />
                    <ChevronRight aria-hidden="true" className="hidden size-5 sm:block rtl:-scale-x-100" strokeWidth={2} />
                  </IconButton>
                </>
              )}
              <IconButton label={t(labels.remove, { name })} onClick={() => onRemove(item)} disabled={disabled}>
                <X aria-hidden="true" className="size-5" strokeWidth={2} />
              </IconButton>
            </div>
          </li>
        );
      })}
    </ol>
  );
}