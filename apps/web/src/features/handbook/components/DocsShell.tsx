import type { ReactNode } from "react";
import type { TTrack, TTrackSummary } from "../types";
import { FocusModeToggle } from "./FocusModeToggle";
import { ScrollCurrentIntoView } from "./ScrollCurrentIntoView";
import { Sidebar } from "./Sidebar";
import { SidebarSheet } from "./SidebarSheet";
import { SiteHeader } from "./SiteHeader";

type DocsShellProps = {
  tracks: TTrackSummary[];
  track: TTrack;
  currentSection?: string;
  currentSlug?: string;
  /** The "On this page" list, shown at 1280px and wider. */
  toc?: ReactNode;
  /** Show the zero-JS reading progress hairline in the header on long pages. */
  showProgress?: boolean;
  children: ReactNode;
};

/**
 * DESIGN.md Layout: header, sidebar (sheet under 1024px, collapsible in Focus mode),
 * centered article column, and "On this page" at 1280px+.
 */
export function DocsShell({ tracks, track, currentSection, currentSlug, toc, showProgress, children }: DocsShellProps) {
  const sidebar = <Sidebar track={track} currentSection={currentSection} currentSlug={currentSlug} />;
  return (
    <>
      <SiteHeader
        tracks={tracks}
        currentTrack={track.slug}
        focusToggle={<FocusModeToggle />}
        showProgress={showProgress}
        menu={
          <SidebarSheet title={`${track.title} navigation`} tracks={tracks} currentTrack={track.slug}>
            {sidebar}
          </SidebarSheet>
        }
      />
      <div className="mx-auto flex w-full max-w-[1440px] flex-1">
        <aside
          data-desktop-sidebar
          className="docs-sidebar sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-[280px] shrink-0 overflow-y-auto border-r border-border px-3 py-6 lg:block"
        >
          {sidebar}
          <ScrollCurrentIntoView />
        </aside>
        <main id="content" className="min-w-0 flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          {children}
        </main>
        {toc && (
          <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-[228px] shrink-0 overflow-y-auto py-10 pr-6 xl:block">
            {toc}
          </aside>
        )}
      </div>
    </>
  );
}
