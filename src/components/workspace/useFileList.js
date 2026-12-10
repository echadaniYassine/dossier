"use client";
// Custom hook: the list of files the user added, with a preview URL for each.
// Object URLs point to memory in the browser, so every one we create is
// released (URL.revokeObjectURL) when the file is removed or the page closes.
import { useCallback, useEffect, useRef, useState } from "react";

let nextId = 0;

export function useFileList() {
  const [items, setItems] = useState([]);
  const urls = useRef(new Set());

  const add = useCallback((files) => {
    const created = files.map((file) => {
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      nextId += 1;
      return { id: `f${nextId}`, file, url };
    });
    setItems((current) => [...current, ...created]);
    return created;
  }, []);

  const remove = useCallback((id) => {
    setItems((current) => {
      const item = current.find((entry) => entry.id === id);
      if (item) {
        URL.revokeObjectURL(item.url);
        urls.current.delete(item.url);
      }
      return current.filter((entry) => entry.id !== id);
    });
  }, []);

  const move = useCallback((id, offset) => {
    setItems((current) => {
      const from = current.findIndex((entry) => entry.id === id);
      const to = from + offset;
      if (from < 0 || to < 0 || to >= current.length) return current;
      const next = [...current];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }, []);

  // Release every remaining preview when the component unmounts.
  useEffect(() => {
    const all = urls.current;
    return () => {
      all.forEach((url) => URL.revokeObjectURL(url));
      all.clear();
    };
  }, []);

  return { items, add, remove, move };
}