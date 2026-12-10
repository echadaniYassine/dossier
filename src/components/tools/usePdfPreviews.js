"use client";
// Returns a `describe(file)` function for useFileList that asks the preview
// worker for page 1 and the page count. One worker for the whole page,
// stopped when the page closes.
import { useCallback, useEffect, useRef } from "react";

let nextRequest = 0;

export function usePdfPreviews() {
  const workerRef = useRef(null);
  const pending = useRef(new Map());

  const getWorker = () => {
    if (!workerRef.current) {
      const worker = new Worker(new URL("../../workers/pdf-preview.worker.js", import.meta.url), { type: "module" });
      worker.onmessage = ({ data }) => {
        const request = pending.current.get(data?.id);
        if (!request) return; // not an answer of ours
        pending.current.delete(data.id);
        if (data.error) request.reject(Object.assign(new Error(data.error), { code: data.error }));
        else request.resolve({ preview: data.preview, pages: data.pages });
      };
      workerRef.current = worker;
    }
    return workerRef.current;
  };

  const describe = useCallback(
    (file) =>
      new Promise((resolve, reject) => {
        nextRequest += 1;
        const id = `p${nextRequest}`;
        pending.current.set(id, { resolve, reject });
        getWorker().postMessage({ id, file });
      }),
    []
  );

  useEffect(() => {
    const waiting = pending.current;
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
      waiting.clear();
    };
  }, []);

  return describe;
}