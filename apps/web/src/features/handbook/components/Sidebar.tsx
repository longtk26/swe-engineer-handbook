import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { conceptHref, coveredInHref, sectionHref, trackHref } from "../lib/routes";
import { hasVisibleStatus, statusStyles } from "../lib/status";
import type { TConceptSummary, TTrack } from "../types";

type SidebarProps = {
  track: TTrack;
  currentSection?: string;
  currentSlug?: string;
};

const linkBase =
  "flex items-center gap-2 rounded-md px-3 py-1.5 text-body-md touch-target transition-colors duration-[120ms]";
const linkIdle = "text-muted-foreground hover:bg-muted hover:text-foreground";
const linkActive = "bg-accent font-medium text-accent-foreground";

/**
 * DESIGN.md sidebar: the track's sections in roadmap order with written/total counts.
 * Sections are native <details>, so the navigation works without JavaScript; the current section starts open.
 */
export function Sidebar({ track, currentSection, currentSlug }: SidebarProps) {
  const onTrackPage = !currentSection;
  return (
    <nav aria-label={`${track.title} sections`} data-sidebar className="text-body-md">
      <Link
        href={trackHref(track.slug)}
        aria-current={onTrackPage ? "page" : undefined}
        className={cn(linkBase, "mb-3 font-sans text-title-md font-semibold tracking-tight", onTrackPage ? linkActive : "text-foreground hover:bg-muted")}
      >
        {track.title}
      </Link>
      {track.sections.length === 0 && <p className="px-3 text-muted-foreground">No pages yet.</p>}
      <ul className="space-y-0.5">
        {track.sections.map((section) => {
          const isCurrent = section.slug === currentSection;
          const onOverview = isCurrent && !currentSlug;
          const written = section.progress.approved + section.progress.draft + section.progress.needsRewrite;
          const total = section.progress.total;
          return (
            <li key={section.slug}>
              <details open={isCurrent} className="group">
                <summary
                  className={cn(
                    linkBase,
                    "cursor-pointer list-none text-foreground hover:bg-muted [&::-webkit-details-marker]:hidden",
                  )}
                >
                  <ChevronRight
                    aria-hidden
                    className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-90"
                  />
                  <span className="tabular-nums text-muted-foreground">{section.number}</span>
                  <span className={cn("min-w-0 flex-1 truncate", isCurrent && "font-medium")}>{section.title}</span>
                  {total > 0 && (
                    <span
                      className={cn(
                        "shrink-0 text-label-md tabular-nums",
                        written > 0 ? "text-muted-foreground" : "text-muted-foreground/60",
                      )}
                      title={`${written} of ${total} written`}
                    >
                      {written}/{total}
                    </span>
                  )}
                </summary>
                <ul className="mt-0.5 mb-2 ml-5 space-y-0.5 border-l border-border pl-2">
                  {section.hasOverview && (
                    <li>
                      <Link
                        href={sectionHref(track.slug, section.slug)}
                        aria-current={onOverview ? "page" : undefined}
                        className={cn(linkBase, onOverview ? linkActive : linkIdle)}
                      >
                        Overview
                      </Link>
                    </li>
                  )}
                  {section.concepts.map((concept) => (
                    <li key={concept.slug}>
                      <ConceptLink
                        concept={concept}
                        href={conceptLinkHref(track.slug, section.slug, concept)}
                        current={isCurrent && concept.slug === currentSlug}
                      />
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function conceptLinkHref(track: string, section: string, concept: TConceptSummary) {
  if (concept.status === "covered-elsewhere") {
    return concept.coveredIn ? coveredInHref(concept.coveredIn) : null;
  }
  return conceptHref(track, section, concept.slug);
}

type ConceptLinkProps = {
  concept: TConceptSummary;
  href: string | null;
  current: boolean;
};

function ConceptLink({ concept, href, current }: ConceptLinkProps) {
  // Approved is the normal state and gets no icon (DESIGN.md Components: sidebar).
  const showIcon = hasVisibleStatus(concept.status);
  const style = statusStyles[concept.status];
  const Icon = style.icon;
  const content = (
    <>
      <span className="min-w-0 flex-1">{concept.title}</span>
      {showIcon && (
        <span title={style.label} className="shrink-0 text-muted-foreground">
          <Icon aria-hidden className="size-4" />
          <span className="sr-only">{style.label}</span>
        </span>
      )}
    </>
  );
  const className = cn(linkBase, current ? linkActive : linkIdle);
  if (!href) return <span className={className}>{content}</span>;
  return (
    <Link href={href} aria-current={current ? "page" : undefined} className={className}>
      {content}
    </Link>
  );
}
