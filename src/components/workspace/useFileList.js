"use client";
// Custom hook: the list of files the user added, each with a small preview.
// `describe(file)` makes the preview: by default a ~320 px image thumbnail
// (so 50 phone photos don't fill the memory); the Merge tool passes its own
// that renders page 1 of a PDF. Previews are made one after another, and
// every object URL is released (URL.revokeObjectURL) when the file is
// removed or the page closes.
import { useCallback, useEffect, useRef, useState } from "react";
import { isHeic } from "@/lib/heic-file";
import { heicThumbnail } from "./heic-thumbnail";

const THUMB_SIZE = 320;
let nextId = 0;

export async function imageThumbnail(file) {
  // HEIC is decoded in a worker: most browsers can't open it, and decoding
  // takes about a second, which would freeze the page.
  if (isHeic(file)) return { preview: await heicThumbnail(file) };
  const probe = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, THUMB_SIZE / Math.max(probe.width, probe.height));
  const width = Math.max(1, Math.round(probe.width * scale));
  const height = Math.max(1, Math.round(probe.height * scale));
  probe.close();
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
    resizeWidth: width,
    resizeHeight: height,
    resizeQuality: "medium",
  });
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext("2d").drawImage(bitmap, 0, 0);
  bitmap.close();
  return { preview: await canvas.convertToBlob({ type: "image/webp", quality: 0.8 }) };
}

export function useFileList({ describe = imageThumbnail } = {}) {
  const [items, setItems] = useState([]);
  const urls = useRef(new Set());
  const alive = useRef(true);
  const queue = useRef(Promise.resolve());

  const add = useCallback(
    (files) => {
      const created = files.map((file) => {
        nextId += 1;
        return { id: `f${nextId}`, file, url: null, pages: null, broken: false, error: null };
      });
      setItems((current) => [...current, ...created]);

      // Queue the previews so only one is being made at a time.
      for (const item of created) {
        queue.current = queue.current.then(async () => {
          if (!alive.current) return;
          let patch;
          try {
            const { preview, pages } = await describe(item.file);
            const url = URL.createObjectURL(preview);
            urls.current.add(url);
            patch = { url, pages: pages ?? null };
          } catch (error) {
            patch = { broken: true, error: error?.code ?? "decode" };
          }
          if (alive.current) {
            setItems((current) => current.map((entry) => (entry.id === item.id ? { ...entry, ...patch } : entry)));
          }
        });
      }
      return created;
    },
    [describe]
  );

  const remove = useCallback((id) => {
    setItems((current) => {
      const item = current.find((entry) => entry.id === id);
      if (item?.url) {
        URL.revokeObjectURL(item.url);
        urls.current.delete(item.url);
      }
      return current.filter((entry) => entry.id !== id);
    });
  }, []);

  // Move an item to a new position (used by the buttons and by drag-and-drop).
  const moveTo = useCallback((id, to) => {
    setItems((current) => {
      const from = current.findIndex((entry) => entry.id === id);
      if (from < 0 || to < 0 || to >= current.length || from === to) return current;
      const next = [...current];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current.clear();
    setItems([]);
  }, []);

  useEffect(() => {
    alive.current = true;
    const all = urls.current;
    return () => {
      alive.current = false;
      all.forEach((url) => URL.revokeObjectURL(url));
      all.clear();
    };
  }, []);

  return { items, add, remove, moveTo, clear };
}