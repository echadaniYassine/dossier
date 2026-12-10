"use client";
// The pages of one PDF, in their new order (Organize PDF).
// Each card: a thumbnail, the original page number, and buttons to rotate,
// move and remove the page. Reordering also works by dragging with the
// mouse, but the buttons are always there (keyboard and touch friendly).
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, RotateCw, Trash2 } from "lucide-react";
import { t } from "@/lib/t";

const DRAG_TYPE = "application/x-dossier-page";
// Full class names, so Tailwind finds them in the source.
const ROTATE_CLASS = { 0: "rotate-0", 90: "rotate-90", 180: "rotate-180", 270: "rotate-270" };

function IconButton({ label, onClick, disabled, focusKey, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      data-focus-key={focusKey}
      className="flex size-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-30"
    >
      {children}
    </button>
  );
}

export default function PageGrid({ pages, labels, onRotate, onMove, onRemove, disabled }) {
  const [dragId, setDragId] = useState(null);
  const [overIndex, setOverIndex] = useState(null);

  // Keep focus on the same button after the card moves or the grid changes,
  // so a keyboard user can press it again. If that button is gone or
  // disabled, focus the nearest useful one.
  const pendingFocus = useRef(null);
  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    pendingFocus.current = null;
    for (const key of pending) {
      const target = document.querySelector(`[data-focus-key="${key}"]:not(:disabled)`);
      if (target) {
        target.focus();
        return;
      }
    }
  }, [pages]);

  return (
    <ol className="grid gap-4 sm:grid-cols-3">
      {pages.map((page, index) => {
        const number = page.index + 1;
        const isOver = overIndex === index && dragId !== page.id;
        const neighbour = pages[index + 1] ?? pages[index - 1];
        return (
          <li
            key={page.id}
            draggable={!disabled}
            onDragStart={(event) => {
              event.dataTransfer.setData(DRAG_TYPE, page.id);
              event.dataTransfer.effectAllowed = "move";
              setDragId(page.id);
            }}
            onDragOver={(event) => {
              if (!event.dataTransfer.types.includes(DRAG_TYPE)) return;
              event.preventDefault();
              setOverIndex(index);
            }}
            onDragLeave={() => setOverIndex(null)}
            onDrop={(event) => {
              const id = event.dataTransfer.getData(DRAG_TYPE);
              if (!id) return;
              event.preventDefault();
              const dragged = pages.find((entry) => entry.id === id);
              if (dragged) onMove(dragged, index);
              setOverIndex(null);
            }}
            onDragEnd={() => {
              setDragId(null);
              setOverIndex(null);
            }}
            className={`flex items-center overflow-hidden rounded-3xl border bg-surface sm:flex-col sm:items-stretch ${isOver ? "border-brand" : "border-line"} ${
              dragId === page.id ? "opacity-50" : ""
            } ${disabled ? "" : "sm:cursor-grab"}`}
          >
            <div className="relative aspect-square w-24 shrink-0 overflow-hidden bg-canvas p-2 sm:w-full sm:p-3">
              {page.url ? (
                /* A local thumbnail (blob: URL), so next/image doesn't apply here. */
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={page.url}
                  alt=""
                  draggable={false}
                  className={`size-full object-contain transition-transform ${ROTATE_CLASS[page.rotation]}`}
                />
              ) : (
                <span className="block size-full animate-pulse rounded-xl bg-line" aria-hidden="true" />
              )}
              <span className="absolute top-1.5 inset-s-1.5 flex h-7 min-w-7 items-center justify-center rounded-full bg-highlight px-2 font-heading text-sm font-bold text-highlight-ink">
                {index + 1}
              </span>
            </div>
            <div className="min-w-0 flex-1 p-2">
              <p className="px-1 text-sm font-medium">
                {t(labels.page, { n: number })}
                {page.rotation !== 0 && <span className="text-muted"> · <bdi dir="ltr">{page.rotation}°</bdi></span>}
              </p>
              <div className="mt-1 flex justify-between sm:justify-center">
                <IconButton
                  label={t(labels.rotateLeft, { n: number })}
                  focusKey={`${page.id}-left`}
                  disabled={disabled}
                  onClick={() => {
                    pendingFocus.current = [`${page.id}-left`];
                    onRotate(page, -90);
                  }}
                >
                  <RotateCcw aria-hidden="true" className="size-5" strokeWidth={2} />
                </IconButton>
                <IconButton
                  label={t(labels.rotateRight, { n: number })}
                  focusKey={`${page.id}-right`}
                  disabled={disabled}
                  onClick={() => {
                    pendingFocus.current = [`${page.id}-right`];
                    onRotate(page, 90);
                  }}
                >
                  <RotateCw aria-hidden="true" className="size-5" strokeWidth={2} />
                </IconButton>
                <IconButton
                  label={t(labels.moveEarlier, { n: number })}
                  focusKey={`${page.id}-up`}
                  disabled={disabled || index === 0}
                  onClick={() => {
                    pendingFocus.current = [`${page.id}-up`, `${page.id}-down`];
                    onMove(page, index - 1);
                  }}
                >
                  <ChevronLeft aria-hidden="true" className="size-5 rtl:-scale-x-100" strokeWidth={2} />
                </IconButton>
                <IconButton
                  label={t(labels.moveLater, { n: number })}
                  focusKey={`${page.id}-down`}
                  disabled={disabled || index === pages.length - 1}
                  onClick={() => {
                    pendingFocus.current = [`${page.id}-down`, `${page.id}-up`];
                    onMove(page, index + 1);
                  }}
                >
                  <ChevronRight aria-hidden="true" className="size-5 rtl:-scale-x-100" strokeWidth={2} />
                </IconButton>
                <IconButton
                  label={t(labels.removePage, { n: number })}
                  focusKey={`${page.id}-remove`}
                  disabled={disabled || pages.length === 1}
                  onClick={() => {
                    // The card disappears: go to the same button on the next card.
                    pendingFocus.current = neighbour ? [`${neighbour.id}-remove`, `${neighbour.id}-left`] : [];
                    onRemove(page);
                  }}
                >
                  <Trash2 aria-hidden="true" className="size-5" strokeWidth={2} />
                </IconButton>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}