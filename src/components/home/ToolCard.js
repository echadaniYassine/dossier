import Link from "next/link";

// The whole card is one link, so the click target is large and there's a
// single tab stop per tool.
export default function ToolCard({ href, icon: Icon, title, body }) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col gap-4 rounded-3xl border border-line bg-surface p-6 transition-colors hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
        <Icon aria-hidden="true" className="size-6" strokeWidth={2} />
      </span>
      <span className="font-heading text-card font-semibold tracking-section">{title}</span>
      <span className="text-muted">{body}</span>
    </Link>
  );
}