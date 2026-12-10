"use client";
// Like useWorkerJob, for jobs that produce one or more files
// (Organize PDF, PDF to images). The worker posts:
//   progress → file (as many as needed, each with its own name) → done-all
// or an error. Each file becomes a local blob: URL; all of them are released
// on reset, on cancel, or when the page closes.
import { useCallback, useEffect, useRef, useState } from "react";

const MESSAGE_TYPES = new Set(["progress", "file", "done-all", "error"]);

export function useFilesJob(createWorker) {
  const workerRef = useRef(null);
  const urls = useRef([]);
  const [state, setState] = useState({ status: "idle" });

  const stop = () => {
    workerRef.current?.terminate();
    workerRef.current = null;
  };
  const release = () => {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current = [];
  };

  const start = useCallback(
    (message) => {
      stop();
      release();
      const results = [];
      const worker = createWorker();
      workerRef.current = worker;
      setState({ status: "running", progress: { phase: "start" } });

      worker.onmessage = ({ data }) => {
        if (!MESSAGE_TYPES.has(data?.type)) return; // e.g. pdf.js's own messages
        if (data.type === "progress") {
          setState({ status: "running", progress: data });
        } else if (data.type === "file") {
          const blob = new Blob([data.bytes], { type: data.mime });
          const url = URL.createObjectURL(blob);
          urls.current.push(url);
          results.push({ name: data.name, url, bytes: blob.size, pages: data.pages });
        } else if (data.type === "done-all") {
          stop();
          setState({ status: "done", results: [...results] });
        } else {
          stop();
          release();
          setState({ status: "error", code: data.code, fileName: data.fileName });
        }
      };
      worker.onerror = () => {
        stop();
        release();
        setState({ status: "error", code: "unknown" });
      };
      worker.postMessage(message);
    },
    [createWorker]
  );

  const cancel = useCallback(() => {
    stop();
    release();
    setState({ status: "cancelled" });
  }, []);

  const reset = useCallback(() => {
    stop();
    release();
    setState({ status: "idle" });
  }, []);

  useEffect(
    () => () => {
      stop();
      release();
    },
    []
  );

  return { state, start, cancel, reset };
}