// Logo mark + "Dossier" wordmark. The mark is a simple file shape on brand.
import Link from "next/link";
import { FileText } from "lucide-react";

export default function Logo({ href, label }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="inline-flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-brand text-brand-ink">
        <FileText aria-hidden="true" className="size-5" strokeWidth={2} />
      </span>
      <span className="font-heading text-xl font-bold tracking-section">Dossier</span>
    </Link>
  );
}