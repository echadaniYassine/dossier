// Route Handler that builds and serves the service worker (app/sw.js) at
// /serwist/sw.js. It runs once at build time (force-static): Serwist lists
// the files to save for offline use, injects that list into the worker and
// bundles it with esbuild.
import { spawnSync } from "node:child_process";
import { createSerwistRoute } from "@serwist/turbopack";
import { locales } from "@/i18n/config";

const PAGES = [
  "",
  "/privacy",
  "/tools/images-to-pdf",
  "/tools/merge-pdfs",
  "/tools/shrink",
  "/tools/convert-images",
  "/tools/organize-pdf",
  "/tools/pdf-to-images",
];

// Pages have no hash in their URL, so they get a "revision": when it changes
// (each deploy), the service worker downloads them again.
const revision =
  process.env.VERCEL_GIT_COMMIT_SHA ||
  spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" }).stdout?.trim() ||
  crypto.randomUUID();

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  swSrc: "src/app/sw.js",
  useNativeEsbuild: true,
  additionalPrecacheEntries: locales.flatMap((locale) => PAGES.map((page) => ({ url: `/${locale}${page}`, revision }))),
  // Files to save on install: the app's JS, CSS and fonts, and the icons.
  // pdf.js extras in public/pdfjs are saved on first use instead (see sw.js).
  globPatterns: [".next/static/**/*.{js,css,woff2}", "public/icons/*.png"],
  // Precache the big lazy chunks too (pdf.js, HEIC decoder): the default
  // limit of 2 MB would skip them, and the tools wouldn't work offline.
  maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
});