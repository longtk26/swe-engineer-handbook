import { posix } from "node:path";
import { conceptHref, sectionHref, sourceHref, trackHref } from "../routes";

const external = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

/** Resolves a link written in a Markdown file (relative to sourcePath) to a repository path. */
function resolveRepoPath(href: string, sourcePath: string): { path: string; isDir: boolean; hash: string } | null {
  const hashIndex = href.indexOf("#");
  const pathPart = hashIndex >= 0 ? href.slice(0, hashIndex) : href;
  const hash = hashIndex >= 0 ? href.slice(hashIndex) : "";
  const resolved = posix.normalize(posix.join(posix.dirname(sourcePath), pathPart));
  if (resolved.startsWith("..")) return null;
  return { path: resolved.replace(/\/$/, ""), isDir: pathPart.endsWith("/") || pathPart === "", hash };
}

/** The site route for a repository path, a GitHub link for files outside concepts/, or null. */
function routeFor(path: string, isDir: boolean): string | null {
  if (path === "README.md" || path === ".") return "/";
  const segments = path.split("/");
  if (segments[0] !== "concepts" || segments.length < 2) return sourceHref(path);

  const [, track, section, file] = segments;
  const isReadme = (name?: string) => name === undefined || name === "README.md";
  if (segments.length === 2 || (segments.length === 3 && section === "README.md")) return trackHref(track);
  if (segments.length === 3 && isDir) return sectionHref(track, section);
  if (segments.length === 4 && isReadme(file)) return sectionHref(track, section);
  if (segments.length === 4 && file.endsWith(".md")) return conceptHref(track, section, file.slice(0, -3));
  return sourceHref(path);
}

/** Rewrites a Markdown link for the site. Returns null when the link has nowhere to go. */
export function rewriteHref(href: string, sourcePath: string): string | null {
  if (external.test(href) || href.startsWith("#")) return href;
  const target = resolveRepoPath(href, sourcePath);
  if (!target) return null;
  if (target.path === posix.normalize(sourcePath) && target.hash) return target.hash;
  const route = routeFor(target.path, target.isDir);
  return route ? route + target.hash : null;
}

/** Rewrites an image path to the /assets proxy (which forwards to the API). */
export function rewriteImageSrc(src: string, sourcePath: string): string | null {
  if (external.test(src)) return src;
  const target = resolveRepoPath(src, sourcePath);
  if (!target || !target.path.startsWith("concepts/")) return null;
  return `/assets/${target.path.slice("concepts/".length)}`;
}
