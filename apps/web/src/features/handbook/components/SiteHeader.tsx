import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { trackHref } from "../lib/routes";
import type { TTrackSummary } from "../types";
import { ThemeSwitch } from "./ThemeSwitch";

type SiteHeaderProps = {
  tracks: TTrackSummary[];
  currentTrack?: string;
  /** The mobile navigation sheet, shown under 1024px. */
  menu?: ReactNode;
};

export const SITE_NAME = "SWE Engineer Handbook";

/** DESIGN.md site-header: site name, track switcher, theme switch. */
export function SiteHeader({ tracks, currentTrack, menu }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded-md focus:bg-card focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-2 px-4 sm:px-6">
        {menu && <div className="lg:hidden">{menu}</div>}
        <Link href="/" className="mr-4 flex items-center font-heading text-title-md font-semibold whitespace-nowrap touch-target">
          {SITE_NAME}
        </Link>
        <nav aria-label="Tracks" className="hidden flex-1 items-center gap-1 md:flex">
          {tracks.map((track) => {
            const current = track.slug === currentTrack;
            return (
              <Link
                key={track.slug}
                href={trackHref(track.slug)}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex h-14 items-center border-b-2 px-3 text-body-md transition-colors duration-[120ms]",
                  current
                    ? "border-primary font-medium text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {track.title}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto">
          <ThemeSwitch />
        </div>
      </div>
    </header>
  );
}
