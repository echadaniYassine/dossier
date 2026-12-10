"use client";
// Client Component: it keeps "open/closed" state. Only shown below md (768px).
import { useEffect, useId, useState } from "react";
import { Menu, X } from "lucide-react";
import ThemeToggle from "./ThemeToggle";

export default function MobileMenu({ links, openLabel, closeLabel, themeLabel }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const Icon = open ? X : Menu;

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? closeLabel : openLabel}
        onClick={() => setOpen((value) => !value)}
        className="flex size-11 items-center justify-center rounded-full border border-line bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <Icon aria-hidden="true" className="size-5" strokeWidth={2} />
      </button>
      <div id={panelId} hidden={!open} className="absolute inset-x-5 top-full z-10 mt-2 rounded-3xl border border-line bg-surface p-2">
        <ul>
          {links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center rounded-2xl px-4 font-medium hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-1 border-t border-line pt-1">
          <ThemeToggle label={themeLabel} showLabel />
        </div>
      </div>
    </div>
  );
}