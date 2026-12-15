"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadFixer, startFix } from "../actions/review-actions";
import type { TFixer, TFixMode } from "../types";

const POLL_MS = 3000;
const BRAIN_KEY = "review-brain";

/**
 * The Fix button's state: which CLIs can fix comments, and the interview app's current run. Calls onFinished
 * when a run ends, so the page and its comments reload straight away.
 */
export function useFixer(path: string, onFinished: () => void) {
  const [fixer, setFixer] = useState<TFixer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [brain, setBrainState] = useState<string>("");
  const brainLoaded = useRef(false);
  const [now, setNow] = useState(0);
  const finished = useRef(onFinished);
  const lastState = useRef<string | null>(null);

  useEffect(() => {
    finished.current = onFinished;
  }, [onFinished]);

  const poll = useCallback(async () => {
    const result = await loadFixer();
    setNow(Date.now() / 1000);
    if (!result.ok) {
      setFixer(null);
      setError(result.error);
      return;
    }
    if (!brainLoaded.current) {
      brainLoaded.current = true;
      setBrainState(localStorage.getItem(BRAIN_KEY) ?? "");
    }
    setFixer(result.data);
    setError(null);
    const state = result.data.job.state;
    if (lastState.current === "running" && state !== "running") finished.current();
    lastState.current = state;
  }, []);

  useEffect(() => {
    let stopped = false;
    const tick = () => !stopped && !document.hidden && void poll();
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [poll]);

  const job = fixer?.job;
  const running = job?.state === "running";
  const brains = fixer?.brains ?? [];
  const chosen = (brains.includes(brain) && brain) || fixer?.defaultBrain || brains[0] || "claude";

  /** Picks claude or agy for every Ask and Fix on the site; the browser remembers it. */
  const setBrain = useCallback((b: string) => {
    brainLoaded.current = true;
    setBrainState(b);
    localStorage.setItem(BRAIN_KEY, b);
  }, []);

  /** Starts claude or agy on one comment (by id) or on every open comment of the page. */
  const start = async (mode: TFixMode, comment = "") => {
    setError(null);
    const result = await startFix(path, chosen, mode, comment);
    if (!result.ok) {
      setError(result.error);
      return false;
    }
    lastState.current = "running";
    await poll();
    return true;
  };

  return {
    available: brains,
    brain: chosen,
    setBrain,
    job,
    error,
    /** claude or agy is working on this page now: its comments are locked until it ends. */
    busyHere: running && job?.current === path,
    /** Whether the running job is on this comment. */
    workingOn: (id: string) => Boolean(running && job?.current === path && job?.commentIds?.includes(id)),
    running,
    busyElsewhere: running && job?.current !== path ? job?.current : undefined,
    elapsed: running && job?.startedAt ? Math.max(0, Math.round(now - job.startedAt)) : 0,
    /** This page's entry in the last finished run, to show what changed. */
    lastRun: !running ? job?.done?.find((d) => d.path === path) : undefined,
    lastRunBrain: job?.brain,
    start,
  };
}
