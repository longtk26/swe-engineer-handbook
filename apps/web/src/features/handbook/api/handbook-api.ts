import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { TPage, TTrack, TTrackSummary } from "../types";

// The browser never calls the API: pages fetch on the server, and /assets is a rewrite.
export const API_URL = process.env.HANDBOOK_API_URL ?? "http://127.0.0.1:8090";

/** Tags every cached read, so local review (F10) can refresh pages the moment the Markdown changes. */
export const HANDBOOK_TAG = "handbook";

export class HandbookApiError extends Error {
  constructor(
    readonly status: number,
    path: string,
  ) {
    super(`Handbook API ${path} answered ${status}`);
  }
}

/** Fetches JSON from the API; a 404 becomes null so pages can call notFound(). */
async function getJson<T>(path: string): Promise<T | null> {
  const response = await fetch(`${API_URL}/api/v1${path}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new HandbookApiError(response.status, path);
  return (await response.json()) as T;
}

// Content changes only when the API redeploys, so ten minutes of staleness is fine. In local review
// mode (F10) the review actions expire HANDBOOK_TAG as soon as a page changes.
const contentLife = { stale: 300, revalidate: 600, expire: 86_400 };

export async function getTracks(): Promise<TTrackSummary[]> {
  "use cache";
  cacheLife(contentLife);
  cacheTag(HANDBOOK_TAG);
  const data = await getJson<{ tracks: TTrackSummary[] }>("/tracks");
  return data?.tracks ?? [];
}

export async function getTrack(track: string): Promise<TTrack | null> {
  "use cache";
  cacheLife(contentLife);
  cacheTag(HANDBOOK_TAG);
  return getJson<TTrack>(`/tracks/${encodeURIComponent(track)}`);
}

export async function getSectionPage(track: string, section: string): Promise<TPage | null> {
  "use cache";
  cacheLife(contentLife);
  cacheTag(HANDBOOK_TAG);
  return getJson<TPage>(`/pages/${encodeURIComponent(track)}/${encodeURIComponent(section)}`);
}

export async function getConceptPage(track: string, section: string, slug: string): Promise<TPage | null> {
  "use cache";
  cacheLife(contentLife);
  cacheTag(HANDBOOK_TAG);
  return getJson<TPage>(
    `/pages/${encodeURIComponent(track)}/${encodeURIComponent(section)}/${encodeURIComponent(slug)}`,
  );
}
