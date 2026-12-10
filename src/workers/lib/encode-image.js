// Shared by the workers: decode an image file at a reduced size and
// re-encode it as JPEG. One image at a time; every bitmap and canvas is
// released right after use.
import { toDecodable } from "./heic";

export function createImageEncoder() {
  const sizes = new Map(); // key -> { width, height } after EXIF rotation
  // key -> Promise of something the browser can decode. Usually the file
  // itself; for a HEIC outside Safari, a JPEG copy made once (see heic.js).
  const sources = new Map();
  function sourceFor(file, key) {
    if (!sources.has(key)) sources.set(key, toDecodable(file));
    return sources.get(key);
  }

  async function decode(file, key, maxSide) {
    const source = await sourceFor(file, key);
    // imageOrientation applies the phone's EXIF rotation, so photos aren't sideways.
    let size = sizes.get(key);
    if (!size) {
      const probe = await createImageBitmap(source, { imageOrientation: "from-image" });
      size = { width: probe.width, height: probe.height };
      sizes.set(key, size);
      probe.close();
    }
    const scale = Math.min(1, maxSide / Math.max(size.width, size.height));
    const width = Math.max(1, Math.round(size.width * scale));
    const height = Math.max(1, Math.round(size.height * scale));
    // Letting the browser resize while decoding uses far less memory.
    const bitmap = await createImageBitmap(source, {
      imageOrientation: "from-image",
      resizeWidth: width,
      resizeHeight: height,
      resizeQuality: "high",
    });
    return { bitmap, width, height };
  }

  async function encodeJpeg(file, key, { maxSide, quality }) {
    const { bitmap, width, height } = await decode(file, key, maxSide);
    const bytes = await bitmapToJpeg(bitmap, width, height, quality);
    bitmap.close();
    return { bytes, width, height };
  }

  async function longSide(file, key) {
    await decode(file, key, 1).then(({ bitmap }) => bitmap.close());
    const size = sizes.get(key);
    return Math.max(size.width, size.height);
  }

  return { encodeJpeg, longSide };
}

export async function bitmapToJpeg(bitmap, width, height, quality) {
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d");
  context.fillStyle = "white"; // transparent areas become white, not black
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  const blob = await canvas.convertToBlob({ type: "image/jpeg", quality });
  canvas.width = 0; // release the canvas memory now
  canvas.height = 0;
  return new Uint8Array(await blob.arrayBuffer());
}