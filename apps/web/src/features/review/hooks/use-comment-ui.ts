"use client";

import { useCallback, useEffect, useState } from "react";
import { anchorFromRange, type TAnchor } from "../lib/text-anchor";
import type { TFixMode, TNewComment } from "../types";
import { useCommentHighlights } from "./use-comment-highlights";
import type { useFixer } from "./use-fixer";
import type { useReview } from "./use-review";
import { useTextSelection } from "./use-text-selection";

type TPlaced = { x: number; y: number };
export type TDraft = TPlaced & { anchor: TAnchor };
export type TPopover = TPlaced & { ids: string[] };

/** The text node and offset under a point, in browsers with either API. */
function caretAt(x: number, y: number): { node: Node; offset: number } | null {
  if (document.caretPositionFromPoint) {
    const p = document.caretPositionFromPoint(x, y);
    return p ? { node: p.offsetNode, offset: p.offset } : null;
  }
  const r = document.caretRangeFromPoint?.(x, y);
  return r ? { node: r.startContainer, offset: r.startOffset } : null;
}

/**
 * The in-page review controls: select text to start a comment, click marked text to read its comments,
 * and jump from the comment list to the text. Escape closes whatever is open.
 */
export function useCommentUi(
  root: HTMLElement | null,
  review: ReturnType<typeof useReview>,
  fixer: ReturnType<typeof useFixer>,
) {
  const comments = review.state?.comments;
  const [draft, setDraft] = useState<TDraft | null>(null);
  const [popover, setPopover] = useState<TPopover | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const { selection, clear } = useTextSelection(root, draft !== null);
  const { ranges, missing } = useCommentHighlights(root, comments ?? [], activeId);

  const close = useCallback(() => {
    setPopover(null);
    setActiveId(null);
  }, []);

  const startDraft = () => {
    if (!root || !selection) return;
    const anchor = anchorFromRange(root, selection.range);
    if (!anchor) return;
    close();
    setDraft({ anchor, x: selection.x, y: selection.y });
  };

  /** Saves the new comment, keeps its card open where the box was, and starts claude or agy when asked. */
  const saveDraft = async (body: string, mode?: TFixMode) => {
    if (!draft) return;
    const comment: TNewComment = { ...draft.anchor, body };
    const created = await review.add(comment);
    if (!created) return;
    setDraft(null);
    window.getSelection()?.removeAllRanges();
    clear();
    setActiveId(created.id);
    setPopover({ ids: [created.id], x: draft.x - 120, y: draft.y + 8 });
    if (mode) await fixer.start(mode, created.id);
  };

  const show = (id: string) => {
    const range = ranges.current.get(id);
    if (!range) return;
    setActiveId(id);
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    range.startContainer.parentElement?.scrollIntoView({ block: "center", behavior: smooth ? "smooth" : "auto" });
    window.setTimeout(
      () => {
        const rect = range.getBoundingClientRect();
        setPopover({ ids: [id], x: rect.left + window.scrollX, y: rect.bottom + window.scrollY + 6 });
      },
      smooth ? 450 : 0,
    );
  };

  useEffect(() => {
    if (!root) return;
    function onClick(e: MouseEvent) {
      if (window.getSelection()?.isCollapsed === false) return;
      if ((e.target as Element).closest("a, button, summary, input, textarea")) return;
      const point = caretAt(e.clientX, e.clientY);
      const ids = point
        ? [...ranges.current].filter(([, r]) => r.isPointInRange(point.node, point.offset)).map(([id]) => id)
        : [];
      if (ids.length === 0) return close();
      setActiveId(ids[0]);
      setPopover({ ids, x: e.pageX, y: e.pageY + 14 });
    }
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, [root, ranges, close]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setDraft(null);
      close();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close]);

  return {
    selection: draft ? null : selection,
    draft,
    popover,
    activeId,
    missing,
    startDraft,
    saveDraft,
    cancelDraft: () => setDraft(null),
    show,
    close,
  };
}
