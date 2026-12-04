import Link from "next/link";
import { trackHref } from "../lib/routes";
import { formatProgress } from "../lib/status";
import type { TTrackSummary } from "../types";

type TrackRowProps = {
  track: TTrackSummary;
};

/** DESIGN.md track-row: name, description and page counts. No progress bar. */
export function TrackRow({ track }: TrackRowProps) {
  const empty = track.progress.total === 0;
  return (
    <Link
      href={trackHref(track.slug)}
      className="group block rounded-lg border border-border bg-card px-5 py-4 transition-colors duration-[120ms] hover:bg-muted"
    >
      <h2 className="font-heading text-headline-md font-semibold text-card-foreground group-hover:text-primary">
        {track.title}
      </h2>
      {track.description && <p className="mt-1 text-body-md text-card-foreground">{track.description}</p>}
      <p className="mt-3 text-label-md tabular-nums text-muted-foreground">
        {empty ? "No pages yet" : `${track.sectionCount} sections, ${formatProgress(track.progress)}`}
      </p>
    </Link>
  );
}
