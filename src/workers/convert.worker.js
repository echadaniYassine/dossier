// Web Worker: convert images between PNG, JPG and WebP, one at a time.
// Each finished file is sent back right away, so memory never holds more
// than one decoded image.
const MIME = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };

self.onmessage = async (event) => {
  const { files, format, quality } = event.data;
  const type = MIME[format];
  const post = (message, transfer) => self.postMessage(message, transfer ?? []);

  for (let i = 0; i < files.length; i += 1) {
    post({ type: "progress", phase: "convert", current: i + 1, total: files.length });
    let bitmap;
    try {
      bitmap = await createImageBitmap(files[i], { imageOrientation: "from-image" });
    } catch {
      post({ type: "error", code: "decode", fileName: files[i].name });
      return;
    }
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext("2d");
    if (format === "jpg") {
      context.fillStyle = "white"; // JPG has no transparency
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    const blob = await canvas.convertToBlob({ type, quality });
    canvas.width = 0;
    canvas.height = 0;
    // Some browsers can't encode WebP and silently return PNG: never mislabel.
    if (blob.type !== type) {
      post({ type: "error", code: "format-unsupported" });
      return;
    }
    const bytes = await blob.arrayBuffer();
    post({ type: "file", index: i, bytes, mime: type }, [bytes]);
  }
  post({ type: "done-all" });
};