"use client";
// Moves keyboard and screen reader focus to an element when it first appears.
// Used for result headings: when a job finishes, the button that started it
// is gone, so focus would otherwise fall back to the top of the page.
import { useEffect, useRef } from "react";

export function useFocusOnMount() {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}