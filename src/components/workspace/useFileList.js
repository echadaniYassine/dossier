"use client";
// Custom hook: the list of files the user added, each with a small thumbnail.
// Thumbnails are decoded at ~320 px, not full size, so 50 phone photos don't
// fill the memory. Every object URL we create is released
// (URL.revokeObjectURL) when the file is removed or the page closes.
import { useCallback, useEffect, useRef, useState } from "react";

const THUMB_SIZE = 320;
let nextId = 0;

async function makeThumbnail(file) {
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
  const blob = await canvas.convertToBlob({ type: "image/webp", quality: 0.8 });
  return URL.createObjectURL(blob);
}

export function useFileList() {
  const [items, setItems] = useState([]);
  const urls = useRef(new Set());
  const alive = useRef(true);

  const add = useCallback((files) => {
    const created = files.map((file) => {
      nextId += 1;
      return { id: `f${nextId}`, file, url: null, broken: false };
    });
    setItems((current) => [...current, ...created]);

    // Make thumbnails one after another (not all at once) to limit memory.
    (async () => {
      for (const item of created) {
        let patch;
        try {
          const url = await makeThumbnail(item.file);
          if (!alive.current) return URL.revokeObjectURL(url);
          urls.current.add(url);
          patch = { url };
        } catch {
          patch = { broken: true }; // the file couldn't be decoded
        }
        setItems((current) => current.map((entry) => (entry.id === item.id ? { ...entry, ...patch } : entry)));
      }
    })();
    return created;
  }, []);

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