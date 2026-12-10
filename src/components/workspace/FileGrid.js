"use client";
// Thumbnails in the order they'll appear in the PDF. Move up / move down
// buttons are the keyboard-friendly way to reorder (drag-and-drop comes in
// milestone 3 as an extra, never the only way).
// Mobile: a compact list (small thumbnail on the left, up/down arrows).
// From sm (640px): a grid of cards (big thumbnail, left/right arrows).
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, X } from "lucide-react";
import { formatSize } from "@/lib/format-size";
import { t } from "@/lib/t";

function IconButton({ label, onClick, disabled, children }) {
  return (
    <button
      type="button"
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

export default function FileGrid({ items, locale, labels, onMove, onRemove }) {
  return (
    <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item, index) => {
        const name = item.file.name;
        return (
          <li key={item.id} className="flex items-center overflow-hidden rounded-3xl border border-line bg-surface sm:flex-col sm:items-stretch">
            <div className="relative aspect-square w-20 shrink-0 bg-canvas sm:aspect-4/3 sm:w-full">
              {/* A local preview (blob: URL), so next/image doesn't apply here. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.url} alt="" loading="lazy" decoding="async" className="size-full object-contain" />
              <span className="absolute top-1.5 left-1.5 flex size-7 sm:top-3 sm:left-3 sm:size-8 items-center justify-center rounded-full bg-highlight font-heading text-sm font-bold text-ink">
                <span className="sr-only">{t(labels.page, { n: "" })}</span>
                {index + 1}
              </span>
            </div>
            <div className="flex min-w-0 flex-1 items-center gap-1 p-2 pl-3 sm:pl-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium" title={name}>{name}</p>
                <p className="text-sm text-muted tabular-nums">{formatSize(item.file.size, locale)}</p>
              </div>
              <IconButton label={t(labels.moveUp, { name })} onClick={() => onMove(item, -1)} disabled={index === 0}>
                <ChevronUp aria-hidden="true" className="size-5 sm:hidden" strokeWidth={2} />
                <ChevronLeft aria-hidden="true" className="hidden size-5 sm:block" strokeWidth={2} />
              </IconButton>
              <IconButton label={t(labels.moveDown, { name })} onClick={() => onMove(item, 1)} disabled={index === items.length - 1}>
                <ChevronDown aria-hidden="true" className="size-5 sm:hidden" strokeWidth={2} />
                <ChevronRight aria-hidden="true" className="hidden size-5 sm:block" strokeWidth={2} />
              </IconButton>
              <IconButton label={t(labels.remove, { name })} onClick={() => onRemove(item)}>
                <X aria-hidden="true" className="size-5" strokeWidth={2} />
              </IconButton>
            </div>
          </li>
        );
      })}
    </ol>
  );
}