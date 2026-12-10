// Thumbnails for HEIC photos, made in a Web Worker (see
// workers/heic-preview.worker.js). One worker is started the first time a
// HEIC file is added and then reused. Each request has an id, so answers
// can't be mixed up when several photos are added at once.
let worker = null;
let nextId = 0;
const pending = new Map();

function getWorker() {
  if (worker) return worker;
  // Turbopack bundles the worker file it finds in this exact expression.
  worker = new Worker(new URL("../../workers/heic-preview.worker.js", import.meta.url), { type: "module" });
  worker.onmessage = (event) => {
    const { id, preview, error } = event.data ?? {};
    const request = pending.get(id);
    if (!request) return; // not one of our answers
    pending.delete(id);
    if (error) request.reject(Object.assign(new Error(error), { code: error }));
    else request.resolve(preview);
  };
  worker.onerror = () => {
    for (const request of pending.values()) request.reject(Object.assign(new Error("decode"), { code: "decode" }));
    pending.clear();
    worker.terminate();
    worker = null;
  };
  return worker;
}

export function heicThumbnail(file) {
  return new Promise((resolve, reject) => {
    nextId += 1;
    pending.set(nextId, { resolve, reject });
    getWorker().postMessage({ id: nextId, file });
  });
}