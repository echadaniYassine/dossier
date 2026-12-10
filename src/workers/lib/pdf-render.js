// pdf.js set up to run entirely inside our Web Worker:
// - the parser runs in this same thread ("fake worker"), because we are
//   already off the main thread;
// - pages are drawn on OffscreenCanvas, because a worker has no document.
// The font and wasm files are copied to /public/pdfjs by
// scripts/copy-pdfjs-assets.mjs.
import * as pdfjs from "pdfjs-dist/build/pdf.mjs";
import * as pdfjsWorker from "pdfjs-dist/build/pdf.worker.mjs";

globalThis.pdfjsWorker = pdfjsWorker;

class OffscreenCanvasFactory {
  create(width, height) {
    const canvas = new OffscreenCanvas(width, height);
    return { canvas, context: canvas.getContext("2d", { willReadFrequently: true }) };
  }
  reset(entry, width, height) {
    entry.canvas.width = width;
    entry.canvas.height = height;
  }
  destroy(entry) {
    entry.canvas.width = 0;
    entry.canvas.height = 0;
    entry.canvas = null;
    entry.context = null;
  }
  getNoAlphaContext(canvas) {
    return canvas.getContext("2d", { alpha: false, willReadFrequently: true });
  }
}

// SVG filters need a document; plain rendering doesn't use them.
class NoFilterFactory {
  addFilter() { return "none"; }
  addHCMFilter() { return "none"; }
  addAlphaFilter() { return "none"; }
  addLuminosityFilter() { return "none"; }
  addKnockoutFilter() { return "none"; }
  addHighlightHCMFilter() { return "none"; }
  addSelectionHCMFilter() { return "none"; }
  addSelectionFilter() { return "none"; }
  createSelectionStyle() { return null; }
  destroy() {}
}

export async function openPdf(bytes) {
  const origin = self.location.origin;
  const task = pdfjs.getDocument({
    data: bytes,
    CanvasFactory: OffscreenCanvasFactory,
    FilterFactory: NoFilterFactory,
    isOffscreenCanvasSupported: true,
    standardFontDataUrl: `${origin}/pdfjs/standard_fonts/`,
    wasmUrl: `${origin}/pdfjs/wasm/`,
  });
  try {
    const doc = await task.promise;
    return { doc, close: () => task.destroy() };
  } catch (error) {
    await task.destroy();
    if (error?.name === "PasswordException") throw Object.assign(new Error("password"), { code: "password" });
    throw Object.assign(new Error("corrupt"), { code: "corrupt" });
  }
}

// Draws one page so that its longest side is `maxSide` pixels.
// Returns an ImageBitmap (caller must close it) and the page size in points.
// With `transparent`, the page has no white paper behind it: areas where
// the PDF draws nothing stay fully transparent.
export async function renderPage(doc, pageNumber, maxSide, { transparent = false } = {}) {
  const page = await doc.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 }); // 1 unit = 1 PDF point
  const scale = maxSide / Math.max(base.width, base.height);
  const viewport = page.getViewport({ scale });
  const canvas = new OffscreenCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
  const context = canvas.getContext("2d");
  if (!transparent) {
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  // pdf.js paints its own background first; a fully transparent colour leaves the canvas empty.
  const background = transparent ? "rgba(0, 0, 0, 0)" : undefined;
  await page.render({ canvas, canvasContext: context, viewport, background }).promise;
  const bitmap = canvas.transferToImageBitmap();
  page.cleanup();
  return { bitmap, width: bitmap.width, height: bitmap.height, pointWidth: base.width, pointHeight: base.height };
}