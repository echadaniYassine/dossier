# Dossier

**Get your files ready for any online form, without uploading them.**
Six tools for the files that forms ask for: turn photos into one PDF, merge PDFs, shrink a file to the size a website asks for (like 1 MB), convert images, organize a PDF's pages, and save PDF pages as images. Everything runs in your browser, even offline.

**Live:** https://dossier-local.vercel.app · English, French and Arabic · light and dark

![Dossier home page](docs/screenshot.webp)

## Why I built it

Online forms for jobs, visas and universities often ask for "one PDF under 1 MB". The usual tools upload your passport or diploma to someone else's server. Dossier does the same work on your own device instead. It's also my first Next.js project, and I wanted it to show the parts my portfolio didn't cover yet: the App Router, Web Workers for heavy file work, internationalization with a right-to-left language, offline support and accessibility.

## Features

| Tool | What it does |
| --- | --- |
| Images to PDF | Put photos and scans (including iPhone HEIC) into one PDF, in the order you choose (drag, or the move buttons). Page size A4, Letter or fit to image, three margin sizes, and an optional target size. |
| Merge PDFs | Join several PDFs into one and reorder them. A password-protected file is flagged, not silently skipped. |
| Shrink to a size | Compress an image or a PDF to stay under a limit you pick (500 KB, 1 MB, 2 MB or your own). If the limit can't be reached, it says so and suggests the smallest size it can reach. |
| Convert images | PNG, JPG and WebP (from HEIC too), with a quality slider for the lossy formats. |
| Organize a PDF | Rotate, reorder or remove pages, then save one PDF or split it into one PDF per page. Pages are copied as they are, so the text stays selectable. |
| PDF to images | Save every page as JPG or PNG at 150 or 300 dpi. Options to trim the white margins and, for PNG, make the white background transparent. |

Across the whole site:
- **Three languages:** English, French and Arabic, with a full right-to-left layout for Arabic.
- **Works offline:** after the first visit, every tool works without internet, and the site can be installed as an app.
- **Light and dark:** it follows the system setting, and a switch can override it.

## How it works

- **No upload.** Files are read with the File API, processed in a **Web Worker** and handed back as a local `blob:` download. In tests, every tool sent only GET requests for the site's own pages and scripts, and none carried a body.
- **Hitting a target size.** `findBestSettings()` (in `src/lib/target-search.js`) binary-searches the JPEG quality, then steps down through pixel sizes until the output fits. The real output size is checked again before the file is offered, so it never promises a size it didn't reach.
- **PDF work.** `pdf-lib` builds, merges, rotates and splits PDFs. `pdf.js` renders pages for previews, shrinking and PDF to images. It runs inside our own module worker, with a custom `OffscreenCanvas` factory, because workers have no DOM.
- **Clean PNGs from PDFs.** Trimming finds the content's bounding box. The transparent background is a flood fill from the page edges, so white inside the content, such as text in a logo, is kept. The edges are softened with one pixel of "color to alpha".
- **iPhone photos.** HEIC files are decoded with libheif (WebAssembly), loaded only when a HEIC file is added.
- **Cancel really stops.** Cancel calls `worker.terminate()`, and results come back as transferable `ArrayBuffer`s to avoid copying large files.
- **Three languages, one of them right to left.** A `[lang]` root segment with `generateStaticParams` prerenders `/en`, `/fr` and `/ar`. Arabic pages get `<html dir="rtl">`, and the layout uses Tailwind logical classes (`ps-`, `start-`, `text-start`). Directional icons flip with `rtl:-scale-x-100`. Arabic plurals use all six forms through `Intl.PluralRules`. Numbers keep Western digits, as is usual in Morocco. The Arabic font loads only on Arabic pages. `proxy.js` picks the language from a cookie, then from `Accept-Language`. A script checks the three dictionaries for missing keys and plural forms before every build.
- **Works offline.** A service worker ([Serwist](https://serwist.pages.dev)) saves every page and script on the first visit, about 2.3 MB, so all six tools keep working without internet. After a deploy, open tabs keep the version they started with. The update applies once every Dossier tab is closed.
- **Dark mode.** Every color token holds a light and a dark value (CSS `light-dark()`), so components need no `dark:` classes. A tiny script in `<head>` applies a saved choice before the first paint, so there's no white flash.

## Accessibility and performance

- The axe-core scan shows no violations on any page, in all three languages and both themes, at desktop and mobile widths.
- Every tool can be used with the keyboard alone. The site has a skip link, focus moves to the result when a job finishes, and focus stays on the card or page you're moving. Reordering never depends on drag and drop.
- Progress and changes are announced to screen readers with `aria-live`.
- Lighthouse scored 98 to 100 for performance and 100 for accessibility, best practices and SEO (production build, mobile and desktop, English and Arabic, light and dark).

## Stack

- Next.js 16.5 (App Router, Turbopack, Cache Components), React 19.3, plain JavaScript
- Tailwind CSS 4.3, with all colors defined once as `@theme` tokens (light and dark)
- pdf-lib 1.17.1 (MIT), pdfjs-dist 6.5 (Apache-2.0), libheif-js 1.23 (LGPL-3.0), lucide-react (ISC)
- Serwist 9.6 (MIT) for the service worker
- Vitest for the pure logic (target-size search, size formatting, plurals)
- Hosted on Vercel, with no analytics and no third-party scripts

## Run it locally

Requires Node 22.12 or newer (Next.js needs 20.9+, Vitest needs 22.12+).

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests
npm run lint
npm run build && npm start
```

`predev` and `prebuild` copy the pdf.js fonts and wasm files into `public/pdfjs` (gitignored), and `prebuild` also checks the dictionaries. The service worker is only registered in production builds (`npm start`), so `npm run dev` always shows your latest edits.

## Project structure

```
src/
  app/[lang]/        pages: home, tools/*, privacy, not-found
  app/sw.js          service worker source (offline)
  app/serwist/       route that builds and serves the service worker
  app/manifest.js    web app manifest (installable)
  components/        nav, home, workspace (shared tool UI), tools
  i18n/              config, dictionaries (en.json, fr.json, ar.json)
  lib/               pure logic + tests, theme and focus helpers
  workers/           one Web Worker per tool, plus pdf.js, pdf-lib and HEIC helpers
  proxy.js           language redirect
scripts/             dictionary check, pdf.js asset copy
```

## Limits

- Very large PDFs are limited by the device's memory, because everything stays in the browser.
- Shrinking a PDF turns its pages into images, so the text can no longer be selected.
- Offline mode starts after one full visit online.
- Dossier doesn't guarantee that a specific website will accept a file. Check that site's own rules.

## License

MIT, see [LICENSE](LICENSE). The libraries keep their own licenses: pdf-lib (MIT), pdf.js (Apache-2.0), lucide-react (ISC), Serwist (MIT), libheif-js (LGPL-3.0) and IBM Plex Sans Arabic (SIL Open Font License). libheif is loaded unmodified, as its own file, and only when a HEIC photo is added.

## Author

Yassine Echadani · [Portfolio](https://yassine-echadani.vercel.app/)
