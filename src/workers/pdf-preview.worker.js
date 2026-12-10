// Web Worker: for each PDF the user adds, draw a small preview of page 1 and
// count the pages. One worker serves the whole list; each request carries an
// id so answers find their file.
import { openPdf, renderPage } from "./lib/pdf-render";

const PREVIEW_SIZE = 480; // longest side in pixels

self.addEventListener("message", async (event) => {
  const { id, file } = event.data ?? {};
  if (!id || !file) return; // not ours (pdf.js uses this channel too)
  try {
    const { doc, close } = await openPdf(new Uint8Array(await file.arrayBuffer()));
    try {
      const page = await renderPage(doc, 1, PREVIEW_SIZE);
      const canvas = new OffscreenCanvas(page.width, page.height);
      canvas.getContext("2d").drawImage(page.bitmap, 0, 0);
      page.bitmap.close();
      const blob = await canvas.convertToBlob({ type: "image/webp", quality: 0.8 });
      self.postMessage({ id, preview: blob, pages: doc.numPages });
    } finally {
      await close();
    }
  } catch (error) {
    self.postMessage({ id, error: error.code ?? "corrupt" });
  }
});