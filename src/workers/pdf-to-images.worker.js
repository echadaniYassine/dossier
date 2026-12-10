// Web Worker for "PDF to images": draw each page with pdf.js and save it as
// JPG or PNG. One page at a time, each file sent back as soon as it's ready,
// so memory holds only one rendered page.
import { openPdf, renderPage } from "./lib/pdf-render";
import { baseName } from "./lib/load-pdf-lib";

const MIME = { jpg: "image/jpeg", png: "image/png" };
// Safety cap: a huge page (a poster) at 300 dpi could need a canvas
// bigger than browsers allow.
const MAX_SIDE = 6000;

self.addEventListener("message", async (event) => {
  const { file, format, dpi } = event.data ?? {};
  if (!(file instanceof Blob)) return; // not ours (pdf.js uses this channel too)
  const post = (message, transfer) => self.postMessage(message, transfer ?? []);
  try {
    const { doc, close } = await openPdf(new Uint8Array(await file.arrayBuffer()));
    try {
      const base = baseName(file);
      for (let n = 1; n <= doc.numPages; n += 1) {
        post({ type: "progress", phase: "render", current: n, total: doc.numPages });
        const pdfPage = await doc.getPage(n);
        const { width, height } = pdfPage.getViewport({ scale: 1 }); // in points (1/72 inch)
        const maxSide = Math.min(MAX_SIDE, Math.round((Math.max(width, height) / 72) * dpi));
        const page = await renderPage(doc, n, maxSide);
        const canvas = new OffscreenCanvas(page.width, page.height);
        canvas.getContext("2d").drawImage(page.bitmap, 0, 0);
        page.bitmap.close();
        const blob = await canvas.convertToBlob({ type: MIME[format], quality: 0.9 });
        canvas.width = 0;
        canvas.height = 0;
        const bytes = await blob.arrayBuffer();
        post({ type: "file", name: `${base}-page-${n}.${format}`, bytes, mime: MIME[format] }, [bytes]);
      }
      post({ type: "done-all" });
    } finally {
      await close();
    }
  } catch (error) {
    post({ type: "error", code: error.code ?? "unknown", fileName: file.name });
  }
});