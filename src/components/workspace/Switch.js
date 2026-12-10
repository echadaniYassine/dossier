// On/off switch: a <button role="switch"> so screen readers say "on"/"off".
export default function Switch({ id, checked, onChange, labelledBy, describedBy, disabled }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50 ${
        checked ? "bg-brand" : "bg-muted"
      }`}
    >
      <span
        aria-hidden="true"
        className={`size-6 rounded-full bg-surface shadow-sm transition-transform ${checked ? "translate-x-5 rtl:-translate-x-5" : "translate-x-0"}`}
      />
    </button>
  );
}