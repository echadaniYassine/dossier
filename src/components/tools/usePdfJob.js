"use client";
// Custom hook that runs the Images-to-PDF worker and tracks its state:
// idle → running (with progress) → done | target-miss | error.
// Cancel = terminate the worker: the browser stops it immediately.
import { useCallback, useEffect, useRef, useState } from "react";

export function usePdfJob() {
  const workerRef = useRef(null);
  const urlRef = useRef(null);
  const [state, setState] = useState({ status: "idle" });

  const stopWorker = () => {
    workerRef.current?.terminate();
    workerRef.current = null;
  };

  const releaseResult = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  };

  const start = useCallback((files, settings, targetBytes) => {
    stopWorker();
    releaseResult();
    // Turbopack sees `new Worker(new URL(...), import.meta.url)` and bundles
    // the worker file as its own script.
    const worker = new Worker(new URL("../../workers/images-to-pdf.worker.js", import.meta.url), {
      type: "module",
    });
    workerRef.current = worker;
    setState({ status: "running", progress: { phase: "start" } });

    worker.onmessage = ({ data }) => {
      if (data.type === "progress") {
        setState({ status: "running", progress: data });
        return;
      }
      stopWorker();
      if (data.type === "done") {
        const blob = new Blob([data.bytes], { type: "application/pdf" });
        urlRef.current = URL.createObjectURL(blob);
        setState({ status: "done", url: urlRef.current, bytes: blob.size, pages: data.pages, targetBytes });
      } else if (data.type === "target-miss") {
        setState({ status: "target-miss", smallestBytes: data.smallestBytes, targetBytes });
      } else {
        setState({ status: "error", code: data.code, fileName: data.fileName });
      }
    };
    worker.onerror = () => {
      stopWorker();
      setState({ status: "error", code: "unknown" });
    };
    worker.postMessage({ files, settings, targetBytes });
  }, []);

  const cancel = useCallback(() => {
    stopWorker();
    setState({ status: "cancelled" });
  }, []);

  const reset = useCallback(() => {
    stopWorker();
    releaseResult();
    setState({ status: "idle" });
  }, []);

  // Leaving the page: stop any running work and free the PDF in memory.
  useEffect(
    () => () => {
      stopWorker();
      releaseResult();
    },
    []
  );

  return { state, start, cancel, reset };
}