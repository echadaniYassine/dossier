// Web Worker: runs on its own thread, so decoding photos and building the PDF
// never freezes the page. It receives File objects (they stay in this browser;
// nothing is sent anywhere) and posts back progress messages and the PDF.
//
// Memory: one image is decoded at a time, and every bitmap and canvas is
// released right after use.
import { PDFDocument } from "pdf-lib";
import { layoutPage } from "../lib/pdf/page-layout";
import { findBestSettings } from "../lib/target-search";

// Rough size of everything in the PDF that isn't image data.
const PDF_OVERHEAD = 2_000;
const PAGE_OVERHEAD = 1_000;
const NO_TARGET = { maxSide: 3500, quality: 0.92 };

const dimensions = new Map(); // file index -> { width, height } after EXIF rotation

async function decode(file, index, maxSide) {
  // imageOrientation applies the phone's EXIF rotation, so photos aren't sideways.
  let size = dimensions.get(index);
  if (!size) {
    const probe = await createImageBitmap(file, { imageOrientation: "from-image" });
    size = { width: probe.width, height: probe.height };
    dimensions.set(index, size);
    probe.close();
  }
  const scale = Math.min(1, maxSide / Math.max(size.width, size.height));
  const width = Math.max(1, Math.round(size.width * scale));
  const height = Math.max(1, Math.round(size.height * scale));
  // Letting the browser resize while decoding uses far less memory.
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
    resizeWidth: width,
    resizeHeight: height,
    resizeQuality: "high",
  });
  return { bitmap, width, height };
}

async function encodeJpeg(file, index, { maxSide, quality }) {
  const { bitmap, width, height } = await decode(file, index, maxSide);
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d");
  context.fillStyle = "white"; // transparent PNG areas become white, not black
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await canvas.convertToBlob({ type: "image/jpeg", quality });
  canvas.width = 0; // release the canvas memory now
  canvas.height = 0;
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width, height };
}

async function encodeAll(files, params, onEach) {
  const images = [];
  for (let i = 0; i < files.length; i += 1) {
    try {
      images.push(await encodeJpeg(files[i], i, params));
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
  dimensions.clear();

  try {
    let images;
    if (targetBytes) {
      let pass = 0;
      let lastFit = null;
      const measure = async (params) => {
        pass += 1;
        post({ type: "progress", phase: "optimize", pass });
        const encoded = await encodeAll(files, params);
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
      images = await encodeAll(files, NO_TARGET, (i) =>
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