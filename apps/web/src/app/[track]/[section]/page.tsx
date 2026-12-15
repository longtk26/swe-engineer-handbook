import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSectionPage, getTrack, getTracks } from "@/features/handbook/api/handbook-api";
import { Article } from "@/features/handbook/components/Article";
import { DocsShell } from "@/features/handbook/components/DocsShell";
import { MobileToc } from "@/features/handbook/components/MobileToc";
import { OnThisPage } from "@/features/handbook/components/OnThisPage";
import { PageHeader } from "@/features/handbook/components/PageHeader";
import { Pager } from "@/features/handbook/components/Pager";
import { SectionTable } from "@/features/handbook/components/SectionTable";
import { renderMarkdown } from "@/features/handbook/lib/markdown/render";
import { trackHref } from "@/features/handbook/lib/routes";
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
  return all.flatMap((track) => track?.sections.map((s) => ({ track: track.slug, section: s.slug })) ?? []);
}

export async function generateMetadata({ params }: PageProps<"/[track]/[section]">): Promise<Metadata> {
  const { track, section } = await params;
  const page = await getSectionPage(track, section);
  return { title: page ? `${page.title} (${page.track.title})` : "Not found" };
}

/** Section overview: the section README, or its concept list when the section has no folder yet. */
export default async function SectionPage({ params }: PageProps<"/[track]/[section]">) {
  const { track: trackSlug, section: sectionSlug } = await params;
  const [tracks, track, page] = await Promise.all([getTracks(), getTrack(trackSlug), getSectionPage(trackSlug, sectionSlug)]);
  if (!track || !page) notFound();

  const rendered = page.body ? await renderMarkdown(page.body, page.sourcePath) : null;
  const section = track.sections.find((s) => s.slug === sectionSlug);

  return (
    <DocsShell
      tracks={tracks}
      track={track}
      currentSection={sectionSlug}
      toc={rendered && <OnThisPage headings={rendered.headings} />}
      showProgress={Boolean(rendered)}
    >
      <PageHeader
        breadcrumbs={[{ label: track.title, href: trackHref(track.slug) }]}
        title={page.title}
        readingMinutes={rendered?.readingMinutes}
        width={rendered ? "prose" : "wide"}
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
        <div className="mx-auto w-full max-w-[82ch]">
          <p className="mb-6 max-w-[66ch] text-body-lg text-muted-foreground">
            {section?.description ? `${section.description}. ` : ""}This section has no overview page yet.
          </p>
          {section && <SectionTable track={track.slug} section={section.slug} concepts={section.concepts} />}
        </div>
      )}
      <Pager previous={page.previous} next={page.next} />
    </DocsShell>
  );
}
