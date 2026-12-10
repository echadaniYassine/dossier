// Web Worker: makes a small WebP thumbnail of a HEIC photo for the file list.
// Decoding HEIC takes about a second per photo, so it runs here instead of
// on the page's thread. Requests carry an id, so answers can't get mixed up.
import { toDecodable } from "./lib/heic";

const THUMB_SIZE = 320;

self.onmessage = async (event) => {
  const { id, file } = event.data;
  try {
    const source = await toDecodable(file);
    const probe = await createImageBitmap(source, { imageOrientation: "from-image" });
    const scale = Math.min(1, THUMB_SIZE / Math.max(probe.width, probe.height));
    const width = Math.max(1, Math.round(probe.width * scale));
    const height = Math.max(1, Math.round(probe.height * scale));
    probe.close();
    const bitmap = await createImageBitmap(source, {
      imageOrientation: "from-image",
      resizeWidth: width,
      resizeHeight: height,
      resizeQuality: "medium",
    });
    const canvas = new OffscreenCanvas(width, height);
    canvas.getContext("2d").drawImage(bitmap, 0, 0);
    bitmap.close();
    const preview = await canvas.convertToBlob({ type: "image/webp", quality: 0.8 });
    self.postMessage({ id, preview });
  } catch {
    self.postMessage({ id, error: "decode" });
  }
};