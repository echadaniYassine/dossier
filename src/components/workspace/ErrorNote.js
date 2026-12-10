import { AlertCircle } from "lucide-react";

// Error message in the settings panel: icon in danger color, text in ink.
export default function ErrorNote({ children }) {
  return (
    <p role="alert" className="flex gap-3 rounded-2xl border border-danger/40 bg-surface p-4 text-sm">
      <AlertCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-danger" strokeWidth={2} />
      <span>{children}</span>
    </p>
  );
}