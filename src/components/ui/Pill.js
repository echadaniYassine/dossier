export default function Pill({ icon: Icon, children }) {
  return (
    <p className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-4 py-2 text-sm font-medium text-brand">
      {Icon && <Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={2} />}
      <span>{children}</span>
    </p>
  );
}