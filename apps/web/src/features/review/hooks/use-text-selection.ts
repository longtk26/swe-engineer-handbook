"use client";

import { useEffect, useState } from "react";

export type TSelection = {
  range: Range;
  /** Page coordinates just below the end of the selection, where the Comment button goes. */
  x: number;
  y: number;
};

/** The reader's current text selection inside root, or null. Paused while the comment box is open. */
export function useTextSelection(root: HTMLElement | null, paused: boolean) {
  const [selection, setSelection] = useState<TSelection | null>(null);

  useEffect(() => {
    if (!root || paused) return;
    let frame = 0;

    function read() {
      const current = window.getSelection();
      if (!current || current.isCollapsed || current.rangeCount === 0) return setSelection(null);
      const range = current.getRangeAt(0);
      if (!root!.contains(range.commonAncestorContainer) || !range.toString().trim()) return setSelection(null);
      const rects = range.getClientRects();
      const end = rects[rects.length - 1] ?? range.getBoundingClientRect();
      setSelection({ range: range.cloneRange(), x: end.right + window.scrollX, y: end.bottom + window.scrollY });
    }
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };
    const cleared = () => {
      const current = window.getSelection();
      if (!current || current.isCollapsed) setSelection(null);
    };

    document.addEventListener("pointerup", later);
    document.addEventListener("keyup", later);
    document.addEventListener("selectionchange", cleared);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerup", later);
      document.removeEventListener("keyup", later);
      document.removeEventListener("selectionchange", cleared);
    };
  }, [root, paused]);

  return { selection: paused ? null : selection, clear: () => setSelection(null) };
}
