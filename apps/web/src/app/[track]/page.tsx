import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Stack } from "@/components/layout/Stack";
import { getTrack, getTracks } from "@/features/handbook/api/handbook-api";
import { DocsShell } from "@/features/handbook/components/DocsShell";
import { PageHeader } from "@/features/handbook/components/PageHeader";
import { SectionTable } from "@/features/handbook/components/SectionTable";
import { TrackFilter } from "@/features/handbook/components/TrackFilter";
import { sectionHref } from "@/features/handbook/lib/routes";
import { formatProgress } from "@/features/handbook/lib/status";

/**
 * Reading must work without JavaScript (DESIGN.md Floor, PRODUCT.md principle 5). A Suspense
 * boundary around the page would let React stream the article into a hidden segment that only
 * JavaScript swaps in, so the page awaits its params at the top and opts out of instant
 * navigation validation instead. Every known page is prerendered by generateStaticParams.
 */
export const instant = false;

export async function generateStaticParams() {
  const tracks = await getTracks();
  return tracks.map((t) => ({ track: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[track]">): Promise<Metadata> {
  const track = await getTrack((await params).track);
  return { title: track?.title ?? "Not found", description: track?.description };
}

/** Track overview: every section and concept with its status (F05 on the web). */
export default async function TrackPage({ params }: PageProps<"/[track]">) {
  const { track: trackSlug } = await params;
  const [tracks, track] = await Promise.all([getTracks(), getTrack(trackSlug)]);
  if (!track) notFound();

  const writtenCount = track.progress.approved + track.progress.draft + track.progress.needsRewrite;
  const reviewCount = track.progress.draft + track.progress.needsRewrite;

  return (
    <DocsShell tracks={tracks} track={track}>
      <PageHeader breadcrumbs={[]} title={track.title} width="wide">
        {track.description && <p className="mt-3 text-body-lg text-muted-foreground">{track.description}</p>}
        <p className="mt-3 text-label-md tabular-nums text-muted-foreground">
          {track.sections.length === 0 ? "No pages yet" : formatProgress(track.progress)}
          {track.roadmapUrl && (
            <>
              {". Based on "}
              <a href={track.roadmapUrl} className="text-primary underline underline-offset-3">
                {track.roadmapUrl.replace(/^https?:\/\//, "")}
              </a>
            </>
          )}
        </p>
      </PageHeader>

      {track.sections.length === 0 ? (
        <p className="mx-auto max-w-[82ch] text-body-lg text-muted-foreground">
          No pages yet. This track starts after the others.
        </p>
      ) : (
        <TrackFilter totalCount={track.progress.total} writtenCount={writtenCount} reviewCount={reviewCount}>
          <Stack gap="2xl">
            {track.sections.map((section) => {
              const sectionWritten = section.progress.approved + section.progress.draft + section.progress.needsRewrite;
              const sectionReview = section.progress.draft + section.progress.needsRewrite;
              return (
                <section
                  key={section.slug}
                  aria-labelledby={`section-${section.slug}`}
                  data-has-written={sectionWritten > 0 ? "true" : "false"}
                  data-has-review={sectionReview > 0 ? "true" : "false"}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 id={`section-${section.slug}`} className="font-heading text-headline-md font-semibold">
                      <Link href={sectionHref(track.slug, section.slug)} className="hover:text-primary hover:underline">
                        <span className="tabular-nums text-muted-foreground">{section.number}</span> {section.title}
                      </Link>
                    </h2>
                    {section.progress.total > 0 && (
                      <span className="shrink-0 text-label-md tabular-nums text-muted-foreground">
                        {sectionWritten} of {section.progress.total} written
                      </span>
                    )}
                  </div>
                  {section.description && <p className="mt-1 mb-3 text-body-md text-muted-foreground">{section.description}</p>}
                  <SectionTable track={track.slug} section={section.slug} concepts={section.concepts} />
                </section>
              );
            })}
          </Stack>
        </TrackFilter>
      )}
    </DocsShell>
  );
}
