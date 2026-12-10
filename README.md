# Dossier

**Get your files ready for any online form, without uploading them.**
Turn photos into one PDF, merge PDFs, shrink a file to the size a website asks for (like 1 MB), and convert images between PNG, JPG and WebP. Everything runs in your browser.

**Live:** https://dossier-local.vercel.app · English, French and Arabic

![Dossier home page](docs/screenshot.webp)

## Why I built it

Online forms for jobs, visas and universities often ask for "one PDF under 1 MB". The usual tools upload your passport or diploma to someone else's server. Dossier does the same work on your own device instead. It's also my first Next.js project, and I wanted it to show the parts my portfolio didn't cover yet: the App Router, Web Workers for heavy file work, and accessibility.

## Features

| Tool | What it does |
| --- | --- |
| Images to PDF | Put photos and scans (including iPhone HEIC) into one PDF, in the order you choose (drag, or the move buttons). Page size A4, Letter or fit to image, three margin sizes, and an optional target size. |
| Merge PDFs | Join several PDFs into one and reorder them. A password-protected file is flagged, not silently skipped. |
| Shrink to a size | Compress an image (PNG, JPG, WebP or HEIC) or a PDF to stay under a limit you pick (500 KB, 1 MB, 2 MB or your own). If the limit can't be reached, it says so and suggests the smallest size it can reach. HEIC photos always come out as JPG. |
| Convert images | PNG, JPG and WebP, with a quality slider for the lossy formats. iPhone HEIC photos can be converted to any of the three. |
| Organize a PDF | Rotate, reorder (buttons or drag) or remove pages, then save as one PDF or split into one PDF per page. Pages are copied as they are, so text stays selectable. |
| PDF to images | Save every page as a JPG or PNG, at 150 dpi (screen) or 300 dpi (print). |
## How it works

- **No upload.** Files are read with the File API, processed in a **Web Worker** and handed back as a local `blob:` download. I checked in the browser's Network tab on the live site: running all four tools sends only GET requests for the site's own pages and scripts, and none carries a body.
- **Hitting a target size.** `findBestSettings()` (in `src/lib/target-search.js`) binary-searches the JPEG quality, then steps down through pixel sizes until the output fits. The real output size is checked again before the file is offered, so it never promises a size it didn't reach.
- **PDF work.** `pdf-lib` builds and merges PDFs. `pdf.js` renders pages for previews and for shrinking. It runs inside our own module worker, with a custom `OffscreenCanvas` factory, because workers have no DOM.
- **Dark mode.** Every color token holds a light and a dark value (CSS `light-dark()`), so components need no `dark:` classes. It follows the system setting, and a switch can override it; a tiny script in `<head>` applies a saved choice before the first paint.
- **Works offline.** A service worker ([Serwist](https://serwist.pages.dev)) saves every page and script on the first visit (about 2.3 MB), so all six tools keep working without internet, and the site can be installed as an app. After a deploy, open tabs keep the version they started with; the update applies once every Dossier tab is closed.
- **Cancel really stops.** Cancel calls `worker.terminate()`, and results come back as transferable `ArrayBuffer`s to avoid copying large files.
- **Multilingual routing.** A `[lang]` root segment with `generateStaticParams` prerenders `/en`, `/fr` and `/ar` (right to left, with `<html dir="rtl">` and Tailwind logical classes). `proxy.js` picks the language from a cookie, then from `Accept-Language`. All three dictionaries are checked for missing keys and Arabic plural forms before every build.

## Accessibility and performance

- The axe-core scan shows no violations on any page, in either language, at desktop and mobile widths.
- Every tool can be used with the keyboard alone. The site has a skip link, focus moves to the result when a job finishes, and focus stays on the card you're moving. Reordering never depends on drag and drop.
- Progress is announced to screen readers with `aria-live`.
- Lighthouse on the live site scored 97 to 100 for performance and 100 for accessibility, best practices and SEO (mobile and desktop, Home, Shrink and Images to PDF).

## Stack

- Next.js 16.5 (App Router, Turbopack, Cache Components), React 19.3, plain JavaScript
- Tailwind CSS 4.3, with all colors defined once as `@theme` tokens
- pdf-lib 1.17.1 (MIT), pdfjs-dist 6.5 (Apache-2.0), lucide-react (ISC)
- Vitest for the pure logic (target-size search, page layout, size formatting)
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

`predev` and `prebuild` copy the pdf.js fonts and wasm files into `public/pdfjs` (gitignored), and `prebuild` also checks the dictionaries.

## Project structure

```
src/
  app/[lang]/        pages: home, tools/*, privacy, not-found
  components/        nav, home, workspace (shared tool UI), tools
  i18n/              config, dictionaries (en.json, fr.json, ar.json)
  lib/               pure logic + tests (target search, page layout, sizes)
  workers/           one Web Worker per tool, plus pdf.js helpers
  proxy.js           language redirect
scripts/             dictionary check, pdf.js asset copy
```

## Limits

- Very large PDFs are limited by the device's memory, because everything stays in the browser.
- Shrinking a PDF turns its pages into images, so the text can no longer be selected.
- Dossier doesn't guarantee that a specific website will accept a file. Check that site's own rules.

## License

MIT, see [LICENSE](LICENSE). The libraries keep their own licenses: pdf-lib (MIT), pdf.js (Apache-2.0), lucide-react (ISC) and libheif-js (LGPL-3.0). libheif is loaded unmodified, as its own file, and only when a HEIC photo is added.

## Author

Yassine Echadani · [Portfolio](https://yassine-echadani.vercel.app/)
