// Service worker source. It is NOT part of the page bundle: the route in
// app/serwist/[path]/route.js bundles it with esbuild at build time and serves
// it at /serwist/sw.js. It runs in the background, between the page and the
// network, so Dossier keeps working without internet after one visit.
import { Serwist, StaleWhileRevalidate, ExpirationPlugin, NetworkOnly } from "serwist";
import { locales, defaultLocale } from "../i18n/config";

// The language for a page we don't have: the one in the URL, else the
// browser's language, else English.
function fallbackLocale(url) {
  const fromPath = url.pathname.split("/")[1];
  if (locales.includes(fromPath)) return fromPath;
  const fromBrowser = (self.navigator.languages ?? []).map((tag) => tag.slice(0, 2)).find((code) => locales.includes(code));
  return fromBrowser ?? defaultLocale;
}

const serwist = new Serwist({
  // Replaced at build time by the list of files to download on install:
  // every JS/CSS/font file of the app, plus every page in every language.
  precacheEntries: self.__SW_MANIFEST,
  // After a deploy, the new version waits until every Dossier tab is closed.
  // Switching while a page is open would delete the files that page still
  // needs (a tool's worker is only loaded when you press its button).
  skipWaiting: false,
  // On the very first visit, take control right away, so the page you're on
  // already works offline.
  clientsClaim: true,
  // Saved pages come from the cache, even online, so a page always matches
  // the saved JS files of the same version (navigation preload would fetch
  // the newest page instead, whose files might not be saved yet).
  navigationPreload: false,
  runtimeCaching: [
    {
      // Pages we didn't save (such as "/", which redirects to a language):
      // always from the network. When that fails offline, the fallbacks
      // below take over.
      matcher: ({ request }) => request.mode === "navigate",
      handler: new NetworkOnly(),
    },
    {
      // pdf.js fonts and image decoders (public/pdfjs): only some PDFs need
      // them, so they're saved the first time they're used, not on install.
      matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/pdfjs/"),
      handler: new StaleWhileRevalidate({
        cacheName: "pdfjs-assets",
        plugins: [new ExpirationPlugin({ maxEntries: 64 })],
      }),
    },
  ],
  // Offline, a page that isn't saved (such as "/") shows the home page
  // in the right language instead of the browser's error page.
  fallbacks: {
    entries: locales.map((locale) => ({
      url: `/${locale}`,
      matcher: ({ request }) => request.destination === "document" && fallbackLocale(new URL(request.url)) === locale,
    })),
  },
});

// Web Workers (PDF, image and HEIC processing). Turbopack starts each worker
// with its settings in the URL (in the #hash or the ?query). A response read
// from the cache keeps its own URL, without them, and the worker would start
// without its settings. A new Response has no URL, so the worker keeps the one it asked
// for. This listener is added first and stops the others for these requests.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.destination !== "worker" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const { origin, pathname } = new URL(request.url);
      const cached = await serwist.matchPrecache(origin + pathname);
      if (!cached) return fetch(request);
      return new Response(cached.body, { status: cached.status, headers: cached.headers });
    })()
  );
  event.stopImmediatePropagation();
});

serwist.addEventListeners();