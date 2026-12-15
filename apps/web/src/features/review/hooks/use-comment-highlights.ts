"use client";

import { useEffect, useRef, useState } from "react";
import { buildTextIndex, findQuote } from "../lib/text-anchor";
import type { TReviewComment } from "../types";

const OPEN = "review-open";
const ACTIVE = "review-active";

const sameSet = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((x) => b.has(x));

/**
 * Marks the text of every open comment with the CSS Custom Highlight API, which paints ranges without
 * touching the DOM React owns. Repaints when the article re-renders (a fixed page arrives).
 * Returns the ranges by comment id, and the ids whose text is no longer in the page.
 */
export function useCommentHighlights(root: HTMLElement | null, comments: TReviewComment[], activeId: string | null) {
  const ranges = useRef(new Map<string, Range>());
  const [missing, setMissing] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!root) return;
    const supported = typeof CSS !== "undefined" && "highlights" in CSS;
    let frame = 0;

    function paint() {
      const index = buildTextIndex(root!);
      const found = new Map<string, Range>();
      const lost = new Set<string>();
      for (const c of comments) {
        if (c.status !== "open") continue;
        const range = findQuote(index, c);
        if (range) found.set(c.id, range);
        else lost.add(c.id);
      }
      ranges.current = found;
      setMissing((prev) => (sameSet(prev, lost) ? prev : lost));
      if (!supported) return;
      CSS.highlights.set(OPEN, new Highlight(...[...found].filter(([id]) => id !== activeId).map(([, r]) => r)));
      const active = activeId ? found.get(activeId) : undefined;
      if (active) CSS.highlights.set(ACTIVE, new Highlight(active));
      else CSS.highlights.delete(ACTIVE);
    }
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paint);
    };

    later();
    const observer = new MutationObserver(later);
    observer.observe(root, { subtree: true, childList: true, characterData: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      if (supported) {
        CSS.highlights.delete(OPEN);
        CSS.highlights.delete(ACTIVE);
      }
    };
  }, [root, comments, activeId]);

  return { ranges, missing };
}
