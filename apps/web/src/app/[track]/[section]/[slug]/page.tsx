import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getConceptPage, getTrack, getTracks } from "@/features/handbook/api/handbook-api";
import { Article } from "@/features/handbook/components/Article";
import { DocsShell } from "@/features/handbook/components/DocsShell";
import { MobileToc } from "@/features/handbook/components/MobileToc";
import { OnThisPage } from "@/features/handbook/components/OnThisPage";
import { PageHeader } from "@/features/handbook/components/PageHeader";
import { Pager } from "@/features/handbook/components/Pager";
import { renderMarkdown } from "@/features/handbook/lib/markdown/render";
import { sectionHref, trackHref } from "@/features/handbook/lib/routes";
import { ReviewLayer } from "@/features/review/components/ReviewLayer";
import { isReviewEnabled } from "@/features/review/lib/review-enabled";

/**
 * Reading must work without JavaScript (DESIGN.md Floor, PRODUCT.md principle 5). A Suspense
 * boundary around the page would let React stream the article into a hidden segment that only
 * JavaScript swaps in, so the page awaits its params at the top and opts out of instant
 * navigation validation instead. Every known page is prerendered by generateStaticParams.
 */
export const instant = false;

export async function generateStaticParams() {
  const tracks = await getTracks();
  const all = await Promise.all(tracks.map((t) => getTrack(t.slug)));
  return all.flatMap(
    (track) =>
      track?.sections.flatMap((s) =>
        s.concepts
          .filter((c) => c.status !== "covered-elsewhere")
          .map((c) => ({ track: track.slug, section: s.slug, slug: c.slug })),
      ) ?? [],
  );
}

export async function generateMetadata({ params }: PageProps<"/[track]/[section]/[slug]">): Promise<Metadata> {
  const { track, section, slug } = await params;
  const page = await getConceptPage(track, section, slug);
  return { title: page ? `${page.title} (${page.track.title})` : "Not found" };
}

/** A concept page, or an honest "not written yet" page for a planned concept. */
export default async function ConceptPage({ params }: PageProps<"/[track]/[section]/[slug]">) {
  const { track: trackSlug, section: sectionSlug, slug } = await params;
  const [tracks, track, page] = await Promise.all([
    getTracks(),
    getTrack(trackSlug),
    getConceptPage(trackSlug, sectionSlug, slug),
  ]);
  if (!track || !page) notFound();

  const rendered = page.body ? await renderMarkdown(page.body, page.sourcePath) : null;
  const sectionLabel = `${page.section.number} ${page.section.title}`;
  const breadcrumbs = [
    { label: track.title, href: trackHref(track.slug) },
    { label: sectionLabel, href: sectionHref(track.slug, sectionSlug) },
  ];

  const section = track.sections.find((s) => s.slug === sectionSlug);
  const sectionConcepts = section?.concepts.filter((c) => c.status !== "covered-elsewhere") ?? [];
  const conceptIndex = sectionConcepts.findIndex((c) => c.slug === slug);
  const position =
    conceptIndex >= 0 && sectionConcepts.length > 1
      ? { current: conceptIndex + 1, total: sectionConcepts.length }
      : undefined;

  const quickLinks = rendered
    ? (["pitfalls", "self-check"] as const)
        .map((id) => rendered.headings.find((h) => h.depth === 2 && h.id === id))
        .filter((h): h is NonNullable<typeof h> => h !== undefined)
        .map((h) => ({ label: h.text, href: `#${h.id}` }))
    : undefined;

  return (
    <DocsShell
      tracks={tracks}
      track={track}
      currentSection={sectionSlug}
      currentSlug={slug}
      toc={rendered && <OnThisPage headings={rendered.headings} />}
      showProgress={Boolean(rendered)}
    >
      <PageHeader
        breadcrumbs={breadcrumbs}
        title={page.title}
        status={page.status}
        group={page.group}
        readingMinutes={rendered?.readingMinutes}
        position={position}
        quickLinks={quickLinks}
      />
      {rendered ? (
        <>
          <MobileToc headings={rendered.headings} />
          {isReviewEnabled() && page.sourcePath ? (
            <ReviewLayer path={page.sourcePath}>
              <Article sourcePath={page.sourcePath}>{rendered.content}</Article>
            </ReviewLayer>
          ) : (
            <Article sourcePath={page.sourcePath}>{rendered.content}</Article>
          )}
        </>
      ) : (
        <p className="mx-auto max-w-[66ch] text-body-lg">
          Not written yet.{" "}
          <Link href={sectionHref(track.slug, sectionSlug)} className="text-primary underline underline-offset-3">
            Back to {sectionLabel}
          </Link>
        </p>
      )}
      <Pager previous={page.previous} next={page.next} />
    </DocsShell>
  );
}
