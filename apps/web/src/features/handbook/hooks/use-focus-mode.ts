"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

const STORAGE_KEY = "handbook-focus-mode";
const FOCUS_EVENT = "handbook-focus-change";

function readStoredFocus(): boolean {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribeFocus(callback: () => void): () => void {
  window.addEventListener(FOCUS_EVENT, callback);
  return () => window.removeEventListener(FOCUS_EVENT, callback);
}

function getServerFocus(): boolean {
  return false;
}

/**
 * Manages desktop Focus mode (collapses the left sidebar via html[data-focus-mode="true"]).
 * Persists for the current browser session and binds the `[` keyboard shortcut.
 */
export function useFocusMode() {
  const focused = useSyncExternalStore(subscribeFocus, readStoredFocus, getServerFocus);

  const toggle = useCallback(() => {
    const next = !readStoredFocus();
    try {
      sessionStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // Private browsing or blocked storage: still apply to the DOM directly.
      if (next) document.documentElement.dataset.focusMode = "true";
      else delete document.documentElement.dataset.focusMode;
    }
    window.dispatchEvent(new Event(FOCUS_EVENT));
  }, []);

  useEffect(() => {
    if (focused) {
      document.documentElement.dataset.focusMode = "true";
    } else {
      delete document.documentElement.dataset.focusMode;
    }
  }, [focused]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "[" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      toggle();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggle]);

  return { focused, toggle };
}
