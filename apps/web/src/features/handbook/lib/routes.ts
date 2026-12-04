import type { TCoveredIn, TPageRef } from "../types";

// URL scheme: /<track>, /<track>/<section>, /<track>/<section>/<concept>.

export function trackHref(track: string) {
  return `/${track}`;
}

export function sectionHref(track: string, section: string) {
  return `/${track}/${section}`;
}

export function conceptHref(track: string, section: string, slug: string) {
  return `/${track}/${section}/${slug}`;
}

export function pageRefHref(ref: TPageRef) {
  return ref.slug ? conceptHref(ref.track, ref.section, ref.slug) : sectionHref(ref.track, ref.section);
}

export function coveredInHref(coveredIn: TCoveredIn): string | null {
  if (!coveredIn.track || !coveredIn.section) return null;
  return coveredIn.slug
    ? conceptHref(coveredIn.track, coveredIn.section, coveredIn.slug)
    : sectionHref(coveredIn.track, coveredIn.section);
}

/** The repository on GitHub, set once the repo is published (F06 W4). Links to it are hidden until then. */
export const repoUrl = process.env.HANDBOOK_REPO_URL?.replace(/\/$/, "") ?? null;

export function sourceHref(path: string) {
  return repoUrl ? `${repoUrl}/blob/main/${path}` : null;
}
