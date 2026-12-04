"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { useActiveHeading } from "../hooks/use-active-heading";
import type { THeading } from "../lib/markdown/types";

type OnThisPageProps = {
  headings: THeading[];
};

/** DESIGN.md on-this-page: ## and ### headings; the one in view is marked. Hidden under three headings. */
export function OnThisPage({ headings }: OnThisPageProps) {
  const ids = useMemo(() => headings.map((h) => h.id), [headings]);
  const active = useActiveHeading(ids);
  if (headings.length < 3) return null;

  return (
    <nav aria-label="On this page">
      <p className="mb-3 text-label-md font-semibold text-foreground">On this page</p>
      <ul className="space-y-1 border-l border-border">
        {headings.map((heading) => {
          const isActive = heading.id === active;
          return (
            <li key={heading.id}>
              <a
                href={`#${heading.id}`}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "-ml-px block border-l-2 py-1 text-label-md transition-colors duration-[120ms]",
                  heading.depth === 3 ? "pl-6" : "pl-3",
                  isActive
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {heading.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
