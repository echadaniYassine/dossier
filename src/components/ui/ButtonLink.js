// Pill-shaped link styled as a button (section 6: fully rounded, 28px × 16px).
// It's a link, not a <button>, because it navigates.
import Link from "next/link";

const VARIANTS = {
  primary: "bg-brand text-brand-ink hover:bg-brand/90",
  ghost: "border border-line bg-surface text-ink hover:border-muted",
};

export default function ButtonLink({ href, variant = "primary", className = "", children }) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-7 py-4 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </Link>
  );
}