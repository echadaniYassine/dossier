// Web Worker for "Organize PDF": a small thumbnail of every page.
// It first posts the page count (so the grid can show numbered placeholders
// right away), then one thumbnail at a time.
import { openPdf, renderPage } from "./lib/pdf-render";

const THUMB_SIZE = 300; // longest side in pixels

self.addEventListener("message", async (event) => {
  const file = event.data?.file;
  if (!(file instanceof Blob)) return; // not ours (pdf.js uses this channel too)
  const post = (message) => self.postMessage(message);
  try {
    const { doc, close } = await openPdf(new Uint8Array(await file.arrayBuffer()));
    try {
      post({ type: "info", pages: doc.numPages });
      for (let n = 1; n <= doc.numPages; n += 1) {
        const page = await renderPage(doc, n, THUMB_SIZE);
        const canvas = new OffscreenCanvas(page.width, page.height);
        canvas.getContext("2d").drawImage(page.bitmap, 0, 0);
        page.bitmap.close();
        const preview = await canvas.convertToBlob({ type: "image/webp", quality: 0.75 });
        post({ type: "page", index: n - 1, preview });
      }
      post({ type: "pages-done" });
    } finally {
      await close();
    }
  } catch (error) {
    post({ type: "error", code: error.code ?? "corrupt" });
  }
});