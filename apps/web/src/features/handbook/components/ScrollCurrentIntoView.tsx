"use client";

import { useEffect } from "react";

/** Keeps the current page visible in the desktop sidebar (DESIGN.md Finish rule). */
export function ScrollCurrentIntoView() {
  useEffect(() => {
    document.querySelector("[data-desktop-sidebar] [aria-current='page']")?.scrollIntoView({ block: "nearest" });
  }, []);
  return null;
}
