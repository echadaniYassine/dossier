"use client";
// Custom hook for "Organize PDF": the pages of one PDF, each with a
// thumbnail, a rotation (0, 90, 180 or 270 degrees, on top of the page's
// own) and its place in the new order. Thumbnails come from a worker.
// `load(file)` starts over with a new file; every thumbnail URL is released
// when the file changes or the page closes.
import { useCallback, useEffect, useRef, useState } from "react";

// `all` keeps every page with its thumbnail, so "Undo all changes" can
// bring removed pages back; `pages` is the user's current selection and order.
const blank = { status: "idle", pages: [], all: [] };

export function usePageList() {
  const workerRef = useRef(null);
  const urls = useRef([]);
  const [state, setState] = useState(blank);

  const stop = () => {
    workerRef.current?.terminate();
    workerRef.current = null;
  };
  const release = () => {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current = [];
  };

  const load = useCallback((file) => {
    stop();
    release();
    if (!file) {
      setState(blank);
      return;
    }
    setState({ status: "loading", pages: [], all: [] });
    const worker = new Worker(new URL("../../workers/pdf-pages.worker.js", import.meta.url), { type: "module" });
    workerRef.current = worker;
    worker.onmessage = ({ data }) => {
      if (data?.type === "info") {
        const pages = Array.from({ length: data.pages }, (_, index) => ({ id: `p${index}`, index, rotation: 0, url: null }));
        setState({ status: "loading", pages, all: pages });
      } else if (data?.type === "page") {
        const url = URL.createObjectURL(data.preview);
        urls.current.push(url);
        const withUrl = (page) => (page.index === data.index ? { ...page, url } : page);
        setState((current) => ({ ...current, pages: current.pages.map(withUrl), all: current.all.map(withUrl) }));
      } else if (data?.type === "pages-done") {
        stop();
        setState((current) => ({ ...current, status: "ready" }));
      } else if (data?.type === "error") {
        stop();
        setState({ status: "error", code: data.code, pages: [], all: [] });
      }
      // Anything else is pdf.js talking to itself: ignored.
    };
    worker.onerror = () => {
      stop();
      setState({ status: "error", code: "corrupt", pages: [], all: [] });
    };
    worker.postMessage({ file });
  }, []);

  const rotate = useCallback((id, delta) => {
    setState((current) => ({
      ...current,
      pages: current.pages.map((page) => (page.id === id ? { ...page, rotation: (page.rotation + delta + 360) % 360 } : page)),
    }));
  }, []);

  const remove = useCallback((id) => {
    setState((current) => ({ ...current, pages: current.pages.filter((page) => page.id !== id) }));
  }, []);

  const moveTo = useCallback((id, to) => {
    setState((current) => {
      const from = current.pages.findIndex((page) => page.id === id);
      if (from === -1 || to < 0 || to >= current.pages.length || from === to) return current;
      const pages = [...current.pages];
      const [page] = pages.splice(from, 1);
      pages.splice(to, 0, page);
      return { ...current, pages };
    });
  }, []);

  // Undo every change: all pages back, in the original order, unrotated.
  // The thumbnails are kept, so nothing needs to be drawn again.
  const restore = useCallback(() => {
    setState((current) => ({ ...current, pages: current.all }));
  }, []);

  useEffect(
    () => () => {
      stop();
      release();
    },
    []
  );

  return { ...state, load, rotate, remove, moveTo, restore };
}