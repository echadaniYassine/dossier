// Web Worker: runs on its own thread, so decoding photos and building the PDF
// never freezes the page. It receives File objects (they stay in this browser;
// nothing is sent anywhere) and posts back progress messages and the PDF.
//
// Memory: one image is decoded at a time (see lib/encode-image.js).
import { PDFDocument } from "pdf-lib";
import { layoutPage } from "../lib/pdf/page-layout";
import { findBestSettings } from "../lib/target-search";
import { createImageEncoder } from "./lib/encode-image";

// Rough size of everything in the PDF that isn't image data.
const PDF_OVERHEAD = 2_000;
const PAGE_OVERHEAD = 1_000;
const NO_TARGET = { maxSide: 3500, quality: 0.92 };

async function encodeAll(encoder, files, params, onEach) {
  const images = [];
  for (let i = 0; i < files.length; i += 1) {
    try {
      images.push(await encoder.encodeJpeg(files[i], i, params));
    } catch {
      const error = new Error("decode");
      error.fileName = files[i].name;
      throw error;
    }
    onEach?.(i);
  }
  return images;
}

async function buildPdf(images, settings, onPage) {
  const pdf = await PDFDocument.create();
  pdf.setProducer("Dossier");
  pdf.setCreator("Dossier");
  for (let i = 0; i < images.length; i += 1) {
    const image = await pdf.embedJpg(images[i].bytes);
    const box = layoutPage(settings, images[i].width, images[i].height);
    const page = pdf.addPage([box.pageWidth, box.pageHeight]);
    page.drawImage(image, { x: box.x, y: box.y, width: box.width, height: box.height });
    onPage(i);
  }
  return pdf.save();
}

self.onmessage = async (event) => {
  const { files, settings, targetBytes } = event.data;
  const total = files.length;
  const post = (message, transfer) => self.postMessage(message, transfer ?? []);
  const encoder = createImageEncoder(); // fresh per job: it caches image sizes

  try {
    let images;
    if (targetBytes) {
      let pass = 0;
      let lastFit = null;
      const measure = async (params) => {
        pass += 1;
        post({ type: "progress", phase: "optimize", pass });
        const encoded = await encodeAll(encoder, files, params);
        const bytes = encoded.reduce((sum, image) => sum + image.bytes.length, 0) + PDF_OVERHEAD + PAGE_OVERHEAD * total;
        if (bytes <= targetBytes) lastFit = encoded; // the search's final answer is always its last fit
        return bytes;
      };
      const result = await findBestSettings(measure, targetBytes);
      if (!result.reached) {
        post({ type: "target-miss", smallestBytes: result.smallestBytes });
        return;
      }
      images = lastFit;
    } else {
      images = await encodeAll(encoder, files, NO_TARGET, (i) =>
        post({ type: "progress", phase: "prepare", current: i + 1, total })
      );
    }

    const bytes = await buildPdf(images, settings, (i) =>
      post({ type: "progress", phase: "build", current: i + 1, total })
    );
    // Safety net: the search used an estimate, so check the real file size.
    // Never hand over a file that misses the target.
    if (targetBytes && bytes.length > targetBytes) {
      post({ type: "target-miss", smallestBytes: bytes.length });
      return;
    }
    post({ type: "done", bytes, pages: total }, [bytes.buffer]);
  } catch (error) {
    post({ type: "error", code: error.message === "decode" ? "decode" : "unknown", fileName: error.fileName });
  }
};