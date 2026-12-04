import { Container } from "@/components/layout/Container";
import { Stack } from "@/components/layout/Stack";
import { getTracks } from "@/features/handbook/api/handbook-api";
import { SiteHeader, SITE_NAME } from "@/features/handbook/components/SiteHeader";
import { TrackRow } from "@/features/handbook/components/TrackRow";

/** Home: the table of contents, one row per track (PRODUCT.md section 5). */
export default async function HomePage() {
  const tracks = await getTracks();
  return (
    <>
      <SiteHeader tracks={tracks} />
      <main id="content" className="flex-1 py-12 sm:py-16">
        <Container size="prose">
          <h1 className="font-heading text-display-lg font-semibold">{SITE_NAME}</h1>
          <p className="mt-3 max-w-[60ch] text-body-lg text-muted-foreground">
            My personal handbook of software engineering knowledge: the concepts I&apos;ve learned, how they work, and
            what I&apos;ve seen in practice. Each track follows a roadmap.sh roadmap.
          </p>
          <Stack gap="md" className="mt-10">
            {tracks.map((track) => (
              <TrackRow key={track.slug} track={track} />
            ))}
          </Stack>
        </Container>
      </main>
    </>
  );
}
