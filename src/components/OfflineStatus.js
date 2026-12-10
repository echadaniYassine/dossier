"use client";
// Client Component: registers the service worker and shows, in the footer,
// whether Dossier is ready to work offline. It needs browser-only APIs
// (navigator.serviceWorker, navigator.onLine), so it renders nothing on the
// server and fills in after hydration.
import { useEffect, useState } from "react";
import { CloudOff, Check } from "lucide-react";

const SW_URL = "/serwist/sw.js";

export default function OfflineStatus({ readyLabel, offlineLabel }) {
  const [ready, setReady] = useState(false);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    // Only in production builds: in `next dev` files change all the time,
    // and a cached copy would hide your edits.
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let cancelled = false;
    navigator.serviceWorker
      .register(SW_URL, { scope: "/", updateViaCache: "none" })
      .catch(() => {}); // no offline mode, but the site still works
    // `ready` resolves once a service worker is active, which happens only
    // after it saved every file it needs.
    navigator.serviceWorker.ready.then(() => !cancelled && setReady(true));

    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      cancelled = true;
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  // Nothing to promise until every file is saved: before that, going
  // offline could break a tool. The live region is always in the page, so
  // screen readers announce "offline" when it appears, but not the quiet
  // "ready" line on every page load.
  return (
    <div className="contents">
      {ready && online && (
        <p className="flex items-center gap-2">
          <Check aria-hidden="true" className="size-4 shrink-0 text-brand" strokeWidth={2} />
          {readyLabel}
        </p>
      )}
      <div role="status" className="empty:hidden">
        {ready && !online && (
          <p className="flex items-center gap-2 font-medium text-ink">
            <CloudOff aria-hidden="true" className="size-4 shrink-0 text-brand" strokeWidth={2} />
            {offlineLabel}
          </p>
        )}
      </div>
    </div>
  );
}