"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type TTrackFilterMode = "all" | "written" | "review";

type TrackFilterProps = {
  totalCount: number;
  writtenCount: number;
  reviewCount: number;
  children: ReactNode;
};

/**
 * Progressive-enhancement filter for Track Overview sections: lets readers hide not-started rows
 * or focus on drafts/needs-rewrite pages. Without JavaScript, all sections render normally.
 */
export function TrackFilter({ totalCount, writtenCount, reviewCount, children }: TrackFilterProps) {
  const [mode, setMode] = useState<TTrackFilterMode>("all");

  const options: { id: TTrackFilterMode; label: string; count: number; show: boolean }[] = [
    { id: "all", label: "All concepts", count: totalCount, show: true },
    { id: "written", label: "Written", count: writtenCount, show: writtenCount > 0 && writtenCount < totalCount },
    { id: "review", label: "Needs review", count: reviewCount, show: reviewCount > 0 },
  ];

  const visibleOptions = options.filter((o) => o.show);

  return (
    <div data-track-filter={mode} className="track-filter-scope mx-auto w-full max-w-[82ch]">
      {visibleOptions.length > 1 && (
        <div
          role="group"
          aria-label="Filter concepts by status"
          className="js-only mb-8 inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-card p-1"
        >
          {visibleOptions.map((option) => {
            const active = mode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(option.id)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-label-md font-medium touch-target transition-colors duration-[120ms]",
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <span>{option.label}</span>
                <span className="tabular-nums text-muted-foreground">{option.count}</span>
              </button>
            );
          })}
        </div>
      )}
      {children}
    </div>
  );
}
