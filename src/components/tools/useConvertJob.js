"use client";
// Runs the convert worker. Unlike the other tools it produces several files,
// so the state keeps one download URL per converted image (all released on
// reset, or when the page closes).
import { useCallback, useEffect, useRef, useState } from "react";

const EXTENSIONS = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

export function useConvertJob() {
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

  const start = useCallback((files, format, quality) => {
    stop();
    release();
    const results = [];
    const worker = new Worker(new URL("../../workers/convert.worker.js", import.meta.url), { type: "module" });
    workerRef.current = worker;
    setState({ status: "running", progress: { phase: "start" } });

    worker.onmessage = ({ data }) => {
      if (data.type === "progress") {
        setState({ status: "running", progress: data });
      } else if (data.type === "file") {
        const source = files[data.index];
        const blob = new Blob([data.bytes], { type: data.mime });
        const url = URL.createObjectURL(blob);
        urls.current.push(url);
        results.push({
          name: `${source.name.replace(/\.[^.]+$/, "")}.${EXTENSIONS[data.mime]}`,
          url,
          bytes: blob.size,
          beforeBytes: source.size,
        });
      } else if (data.type === "done-all") {
        stop();
        setState({ status: "done", results: [...results] });
      } else if (data.type === "error") {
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
    worker.postMessage({ files, format, quality });
  }, []);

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