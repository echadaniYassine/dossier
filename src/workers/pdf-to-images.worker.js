// Web Worker for "PDF to images": draw each page with pdf.js and save it as
// JPG or PNG. One page at a time, each file sent back as soon as it's ready,
// so memory holds only one rendered page.
import { openPdf, renderPage } from "./lib/pdf-render";
import { baseName } from "./lib/load-pdf-lib";

const MIME = { jpg: "image/jpeg", png: "image/png" };
// Safety cap: a huge page (a poster) at 300 dpi could need a canvas
// bigger than browsers allow.
const MAX_SIDE = 6000;
// A pixel counts as "white margin" if all of R, G and B are at least this.
// Slightly below 255, so faint scanner noise or JPEG artifacts don't stop
// the trim.
const WHITE = 245;

const isWhite = (data, i) => data[i] >= WHITE && data[i + 1] >= WHITE && data[i + 2] >= WHITE;
const isEmpty = (data, i) => data[i + 3] < 10 || isWhite(data, i);

// "Transparent background": removes the white (or empty) area that touches
// the edges of the page, with a flood fill that starts from every border
// pixel. White INSIDE the content (white text on a logo, the white of an
// eye in a photo) isn't connected to the edges, so it's kept.
// Then a one-pixel soft edge: border pixels that are light are turned
// partly transparent, so there's no white halo around shapes.
function removeWhiteBackground(imageData) {
  const { data, width, height } = imageData;
  const removed = new Uint8Array(width * height);
  const stack = new Int32Array(width * height);
  let size = 0;
  const push = (p) => {
    if (!removed[p] && isEmpty(data, p * 4)) {
      removed[p] = 1;
      stack[size++] = p;
    }
  };
  for (let x = 0; x < width; x += 1) {
    push(x);
    push((height - 1) * width + x);
  }
  for (let y = 0; y < height; y += 1) {
    push(y * width);
    push(y * width + width - 1);
  }
  while (size > 0) {
    const p = stack[--size];
    const x = p % width;
    if (x > 0) push(p - 1);
    if (x < width - 1) push(p + 1);
    if (p >= width) push(p - width);
    if (p < width * (height - 1)) push(p + width);
  }
  for (let p = 0; p < removed.length; p += 1) {
    const i = p * 4;
    if (removed[p]) {
      data[i + 3] = 0;
      continue;
    }
    const x = p % width;
    const touches =
      (x > 0 && removed[p - 1]) || (x < width - 1 && removed[p + 1]) ||
      (p >= width && removed[p - width]) || (p < width * (height - 1) && removed[p + width]);
    if (!touches) continue;
    // "Colour to alpha" against white: a light grey edge pixel becomes a
    // partly transparent version of the darker colour it was blended from.
    const lightest = Math.min(data[i], data[i + 1], data[i + 2]);
    const alpha = Math.min(1, (255 - lightest) / 255 + 0.15);
    for (let c = 0; c < 3; c += 1) data[i + c] = Math.max(0, Math.round((data[i + c] - 255 * (1 - alpha)) / alpha));
    data[i + 3] = Math.round((data[i + 3] * alpha));
  }
}

// Finds the smallest box that holds everything that isn't white.
// Returns null for a blank page (nothing to keep).
function contentBox(context, width, height) {
  const { data } = context.getImageData(0, 0, width, height);
  const isInk = (x, y) => !isEmpty(data, (y * width + x) * 4);
  const rowHasInk = (y) => {
    for (let x = 0; x < width; x += 1) if (isInk(x, y)) return true;
    return false;
  };
  const columnHasInk = (x, top, bottom) => {
    for (let y = top; y <= bottom; y += 1) if (isInk(x, y)) return true;
    return false;
  };
  let top = 0;
  while (top < height && !rowHasInk(top)) top += 1;
  if (top === height) return null;
  let bottom = height - 1;
  while (bottom > top && !rowHasInk(bottom)) bottom -= 1;
  let left = 0;
  while (left < width && !columnHasInk(left, top, bottom)) left += 1;
  let right = width - 1;
  while (right > left && !columnHasInk(right, top, bottom)) right -= 1;
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

self.addEventListener("message", async (event) => {
  const { file, format, dpi, trim, transparent: wantTransparent } = event.data ?? {};
  // Only PNG can hold transparency.
  const transparent = Boolean(wantTransparent) && format === "png";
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
        const page = await renderPage(doc, n, maxSide, { transparent });
        let canvas = new OffscreenCanvas(page.width, page.height);
        const context = canvas.getContext("2d", { willReadFrequently: trim || transparent });
        context.drawImage(page.bitmap, 0, 0);
        page.bitmap.close();
        if (transparent) {
          const imageData = context.getImageData(0, 0, page.width, page.height);
          removeWhiteBackground(imageData);
          context.putImageData(imageData, 0, 0);
        }
        const box = trim ? contentBox(context, page.width, page.height) : null;
        if (box && (box.width < page.width || box.height < page.height)) {
          // Copy only the content area into a smaller canvas.
          const full = canvas;
          canvas = new OffscreenCanvas(box.width, box.height);
          canvas.getContext("2d").drawImage(full, -box.x, -box.y);
          full.width = 0;
          full.height = 0;
        }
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