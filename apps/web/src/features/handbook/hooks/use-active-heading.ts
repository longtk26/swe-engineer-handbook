"use client";

import { useEffect, useState } from "react";

/**
 * Returns the id of the heading the reader is in: the last heading above the top fifth of the viewport.
 * Without JavaScript the list still works as plain links; only the highlight is missing.
 */
export function useActiveHeading(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (ids.length === 0) return;
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    function update() {
      const line = window.innerHeight * 0.2;
      let current: string | null = null;
      for (const el of elements) {
        if (el.getBoundingClientRect().top <= line) current = el.id;
        else break;
      }
      setActive(current ?? elements[0]?.id ?? null);
    }

    const observer = new IntersectionObserver(update, { rootMargin: "0px 0px -80% 0px" });
    elements.forEach((el) => observer.observe(el));
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, [ids]);

  return active;
}
