// Back link + tool title, shared by the four tool pages. Server Component.
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function ToolHeader({ locale, backLabel, title, description }) {
  return (
    <div className="py-6 md:py-8">
      <Link
        href={`/${locale}#tools`}
        className="inline-flex min-h-11 items-center gap-2 rounded-full font-medium text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <ArrowLeft aria-hidden="true" className="size-4 rtl:-scale-x-100" strokeWidth={2} />
        {backLabel}
      </Link>
      <h1 className="mt-2 text-hero-sm font-semibold tracking-section md:text-title">{title}</h1>
      <p className="mt-2 max-w-2xl text-muted">{description}</p>
    </div>
  );
}