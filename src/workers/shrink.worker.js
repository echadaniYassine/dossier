// Web Worker for "Shrink to a size": one image or one PDF in, a smaller file out.
//
// - Image: re-encode as JPEG, searching for the highest quality (and, if
//   needed, the largest pixel size) that fits under the target.
// - PDF: draw every page as an image with pdf.js, then rebuild a PDF from
//   those images with pdf-lib. Files get much smaller, but the text is no
//   longer selectable or searchable. The page tells the user before they start.
import { PDFDocument } from "pdf-lib";
import { findBestSettings } from "../lib/target-search";
import { createImageEncoder, bitmapToJpeg } from "./lib/encode-image";
import { openPdf, renderPage } from "./lib/pdf-render";
import { toDecodable } from "./lib/heic";
import { isHeic } from "../lib/heic-file";

const PDF_OVERHEAD = 2_000;
const PAGE_OVERHEAD = 1_000;
// Keep at most this much decoded page data in memory between search steps.
const PAGE_CACHE_BUDGET = 300 * 1024 * 1024;

const isPdf = (file) => file.type === "application/pdf" || /\.pdf$/i.test(file.name);

async function shrinkImage(file, targetBytes, post) {
  const encoder = createImageEncoder();
  let longSide;
  try {
    longSide = await encoder.longSide(file, 0);
  } catch {
    throw Object.assign(new Error("decode"), { code: "decode" });
  }
  const start = Math.min(longSide, 4000);
  const maxSides = [start, ...[2400, 1800, 1400, 1100].filter((side) => side < start)];

  let pass = 0;
  let lastFit = null;
  const measure = async (params) => {
    pass += 1;
    post({ type: "progress", phase: "optimize", pass });
    const { bytes } = await encoder.encodeJpeg(file, 0, params);
    if (bytes.length <= targetBytes) lastFit = bytes;
    return bytes.length;
  };

  const result = await findBestSettings(measure, targetBytes, { maxSides });
  if (!result.reached) return { miss: result.smallestBytes };
  return { bytes: lastFit, extension: "jpg", mime: "image/jpeg" };
}

async function shrinkPdf(file, targetBytes, post) {
  const { doc, close } = await openPdf(new Uint8Array(await file.arrayBuffer()));
  const pageCount = doc.numPages;

  try {
    // Rendered pages for the current pixel size, if they fit in the budget.
    let cache = { maxSide: null, pages: null };
    const dropCache = () => {
      cache.pages?.forEach((page) => page.bitmap.close());
      cache = { maxSide: null, pages: null };
    };

    async function pagesAt(maxSide, onPage) {
      if (cache.maxSide === maxSide) return cache.pages;
      dropCache();
      const pages = [];
      for (let n = 1; n <= pageCount; n += 1) {
        pages.push(await renderPage(doc, n, maxSide));
        onPage?.(n);
      }
      const memory = pages.reduce((sum, page) => sum + page.width * page.height * 4, 0);
      if (memory <= PAGE_CACHE_BUDGET) cache = { maxSide, pages };
      return pages;
    }

    let pass = 0;
    let lastFit = null;
    const measure = async ({ maxSide, quality }) => {
      pass += 1;
      post({ type: "progress", phase: "optimize", pass });
      const pages = await pagesAt(maxSide);
      const encoded = [];
      for (const page of pages) {
        encoded.push({ ...page, bitmap: undefined, bytes: await bitmapToJpeg(page.bitmap, page.width, page.height, quality) });
      }
      if (cache.pages !== pages) pages.forEach((page) => page.bitmap.close()); // not cached: free now
      const total = encoded.reduce((sum, page) => sum + page.bytes.length, 0) + PDF_OVERHEAD + PAGE_OVERHEAD * pageCount;
      if (total <= targetBytes) lastFit = encoded;
      return total;
    };

    // A4 at 2000 px is about 170 dpi; 1300 px (about 110 dpi) is the floor
    // where small text in scans is still readable.
    const result = await findBestSettings(measure, targetBytes, {
      maxSides: [2000, 1600, 1300],
      minQuality: 0.45,
    });
    dropCache();
    if (!result.reached) return { miss: result.smallestBytes };

    const pdf = await PDFDocument.create();
    pdf.setProducer("Dossier");
    pdf.setCreator("Dossier");
    for (let i = 0; i < lastFit.length; i += 1) {
      const page = lastFit[i];
      const image = await pdf.embedJpg(page.bytes);
      const pdfPage = pdf.addPage([page.pointWidth, page.pointHeight]);
      pdfPage.drawImage(image, { x: 0, y: 0, width: page.pointWidth, height: page.pointHeight });
      post({ type: "progress", phase: "build", current: i + 1, total: lastFit.length });
    }
    return { bytes: await pdf.save(), extension: "pdf", mime: "application/pdf", pages: pageCount };
  } finally {
    await close();
  }
}

async function checkReadable(file) {
  if (isPdf(file)) {
    const { close } = await openPdf(new Uint8Array(await file.arrayBuffer()));
    await close();
    return;
  }
  try {
    (await createImageBitmap(await toDecodable(file))).close();
  } catch {
    throw Object.assign(new Error("decode"), { code: "decode" });
  }
}

self.onmessage = async (event) => {
  const { file, targetBytes } = event.data;
  const post = (message, transfer) => self.postMessage(message, transfer ?? []);

  try {
    // A HEIC is always converted to JPG, even when it's already small
    // enough: most upload forms don't accept HEIC.
    if (file.size <= targetBytes && !isHeic(file)) {
      // Check the file opens before saying "upload it as it is".
      await checkReadable(file);
      post({ type: "already-under" });
      return;
    }
    const output = isPdf(file) ? await shrinkPdf(file, targetBytes, post) : await shrinkImage(file, targetBytes, post);
    if (output.miss !== undefined) {
      post({ type: "target-miss", smallestBytes: output.miss });
      return;
    }
    // Safety net: never hand over a file that misses the target.
    if (output.bytes.length > targetBytes) {
      post({ type: "target-miss", smallestBytes: output.bytes.length });
      return;
    }
    post(
      { type: "done", bytes: output.bytes, mime: output.mime, extension: output.extension, pages: output.pages },
      [output.bytes.buffer]
    );
  } catch (error) {
    post({ type: "error", code: error.code ?? "unknown", fileName: file.name });
  }
};