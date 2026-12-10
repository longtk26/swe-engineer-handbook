"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useState, type MouseEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { trackHref } from "../lib/routes";
import type { TTrackSummary } from "../types";

type SidebarSheetProps = {
  title: string;
  tracks: TTrackSummary[];
  currentTrack: string;
  children: ReactNode;
};

/** The sidebar in a sheet under 1024px, with a mobile track switcher at the top. */
export function SidebarSheet({ title, tracks, currentTrack, children }: SidebarSheetProps) {
  const [open, setOpen] = useState(false);

  function closeOnLink(event: MouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("a")) setOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="ghost" size="icon" className="size-9 touch-target hover:bg-muted [&_svg]:size-5">
            <Menu aria-hidden />
            <span className="sr-only">Open navigation</span>
          </Button>
        }
      />
      <SheetContent side="left" className="w-[85vw] max-w-sm overflow-y-auto p-4">
        <SheetTitle className="sr-only">{title}</SheetTitle>
        <div onClick={closeOnLink}>
          <nav aria-label="Switch track" className="mb-4 border-b border-border pb-4 md:hidden">
            <p className="mb-2 px-1 text-label-md font-semibold text-muted-foreground">Tracks</p>
            <div className="flex flex-wrap gap-1.5">
              {tracks.map((track) => {
                const isCurrent = track.slug === currentTrack;
                return (
                  <Link
                    key={track.slug}
                    href={trackHref(track.slug)}
                    aria-current={isCurrent ? "page" : undefined}
                    className={cn(
                      "inline-flex items-center rounded-md border px-3 py-1.5 text-label-md font-medium touch-target transition-colors duration-[120ms]",
                      isCurrent
                        ? "border-primary bg-secondary text-secondary-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {track.title}
                  </Link>
                );
              })}
            </div>
          </nav>
          {children}
        </div>
      </SheetContent>
    </Sheet>
  );
}
