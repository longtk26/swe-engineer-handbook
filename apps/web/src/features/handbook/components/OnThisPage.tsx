"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { useActiveHeading } from "../hooks/use-active-heading";
import type { THeading } from "../lib/markdown/types";

type OnThisPageProps = {
  headings: THeading[];
};

/** DESIGN.md on-this-page: ## and ### headings with level hierarchy; active heading is marked. */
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
          const isSub = heading.depth === 3;
          return (
            <li key={heading.id}>
              <a
                href={`#${heading.id}`}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "-ml-px block border-l-2 py-1 transition-colors duration-[120ms]",
                  isSub ? "pl-5 text-[12.5px] leading-[1.35]" : "pl-3 text-label-md",
                  isActive
                    ? "border-primary font-medium text-primary"
                    : isSub
                      ? "border-transparent text-muted-foreground/85 hover:text-foreground"
                      : "border-transparent font-medium text-muted-foreground hover:text-foreground",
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
