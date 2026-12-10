"use client";
// Custom hook that runs one job in a Web Worker and tracks its state:
// idle → running (with progress) → done | already-under | target-miss | error.
// Cancel = terminate the worker: the browser stops it immediately.
//
// `createWorker` must contain the literal `new Worker(new URL(...), ...)`
// so Turbopack can find and bundle the worker file, e.g.
//   const createWorker = () =>
//     new Worker(new URL("../../workers/shrink.worker.js", import.meta.url), { type: "module" });
import { useCallback, useEffect, useRef, useState } from "react";

const MESSAGE_TYPES = new Set(["progress", "done", "already-under", "target-miss", "error"]);

export function useWorkerJob(createWorker) {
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

  const start = useCallback(
    (message) => {
      stopWorker();
      releaseResult();
      const worker = createWorker();
      workerRef.current = worker;
      setState({ status: "running", progress: { phase: "start" } });
      const { targetBytes } = message;

      worker.onmessage = ({ data }) => {
        // Ignore messages that aren't ours (pdf.js inside the shrink worker
        // announces itself with its own "ready" message).
        if (!MESSAGE_TYPES.has(data?.type)) return;
        if (data.type === "progress") {
          setState({ status: "running", progress: data });
          return;
        }
        stopWorker();
        if (data.type === "done") {
          const blob = new Blob([data.bytes], { type: data.mime ?? "application/pdf" });
          urlRef.current = URL.createObjectURL(blob);
          setState({
            status: "done",
            url: urlRef.current,
            bytes: blob.size,
            pages: data.pages,
            extension: data.extension ?? "pdf",
            targetBytes,
          });
        } else if (data.type === "already-under") {
          setState({ status: "already-under", targetBytes });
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
      worker.postMessage(message);
    },
    [createWorker]
  );

  const cancel = useCallback(() => {
    stopWorker();
    setState({ status: "cancelled" });
  }, []);

  const reset = useCallback(() => {
    stopWorker();
    releaseResult();
    setState({ status: "idle" });
  }, []);

  // Leaving the page: stop any running work and free the result in memory.
  useEffect(
    () => () => {
      stopWorker();
      releaseResult();
    },
    []
  );

  return { state, start, cancel, reset };
}