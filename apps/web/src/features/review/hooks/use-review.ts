"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  addComment,
  addMessage,
  approvePage,
  deleteComment,
  loadReview,
  loadReviewVersion,
  reloadContent,
  setCommentStatus,
} from "../actions/review-actions";
import type { TCommentStatus, TNewComment, TReviewComment, TReviewResult, TReviewState } from "../types";

const POLL_MS = 3000;

/**
 * The review state of one page, kept in step with the files: every few seconds it asks the API whether
 * a page or comment file changed (claude or agy fixing comments), and if so re-renders the page and reloads.
 */
export function useReview(path: string) {
  const [state, setState] = useState<TReviewState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const version = useRef<number | null>(null);

  const apply = useCallback((result: TReviewResult<TReviewState>) => {
    if (result.ok) {
      setState(result.data);
      setError(null);
    } else {
      setError(result.error);
    }
  }, []);
  const load = useCallback(() => loadReview(path).then(apply), [path, apply]);

  useEffect(() => {
    let stopped = false;
    async function tick() {
      if (document.hidden) return;
      const result = await loadReviewVersion();
      if (stopped || !result.ok) return;
      const changed = version.current !== null && result.data !== version.current;
      version.current = result.data;
      if (changed) {
        await reloadContent();
        await load();
      }
    }
    loadReview(path).then((result) => stopped || apply(result));
    void tick();
    const timer = setInterval(tick, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [path, apply, load]);

  const run = useCallback(
    async <T>(write: () => Promise<TReviewResult<T>>): Promise<boolean> => {
      setBusy(true);
      try {
        const result = await write();
        if (!result.ok) {
          setError(result.error);
          return false;
        }
        // Our own write raised the API's version: take it, so the poll doesn't reload the page again.
        const latest = await loadReviewVersion();
        if (latest.ok) version.current = latest.data;
        await load();
        return true;
      } finally {
        setBusy(false);
      }
    },
    [load],
  );

  return {
    state,
    error,
    busy,
    dismissError: () => setError(null),
    /** Re-render the page from fresh Markdown and reload its comments, after claude or agy changed them. */
    refresh: async () => {
      await reloadContent();
      await load();
    },
    approve: () => run(() => approvePage(path)),
    /** Saves a new comment and returns it, or null. */
    add: async (comment: TNewComment) => {
      let created: TReviewComment | null = null;
      await run(async () => {
        const result = await addComment(path, comment);
        if (result.ok) created = result.data;
        return result;
      });
      return created as TReviewComment | null;
    },
    say: (id: string, text: string) => run(() => addMessage(path, id, text)),
    setStatus: (id: string, status: TCommentStatus) => run(() => setCommentStatus(path, id, status)),
    remove: (id: string) => run(() => deleteComment(path, id)),
  };
}
