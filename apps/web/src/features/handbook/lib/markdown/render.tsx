import "server-only";
import { cacheLife } from "next/cache";
import rehypeShiki from "@shikijs/rehype";
import type { Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { toString } from "hast-util-to-string";
import type { ReactNode } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { Callout } from "../../components/Callout";
import { CodeBlock } from "../../components/CodeBlock";
import { MarkdownDiv } from "../../components/MarkdownDiv";
import { MarkdownLink } from "../../components/MarkdownLink";
import { MarkdownSpan } from "../../components/MarkdownSpan";
import { rehypeHandbook } from "./rehype-handbook";
import { shikiContrastTransformer } from "./shiki-contrast";
import type { THeading } from "./types";

export type TRenderedMarkdown = {
  content: ReactNode;
  headings: THeading[];
  readingMinutes: number;
};

/**
 * Parses and highlights a page body into a hast tree. Cached: it is the expensive part, and the
 * tree is plain data, so it can be stored and reused across renders.
 */
async function toHast(
  markdown: string,
  sourcePath: string,
): Promise<{ tree: Root; headings: THeading[]; readingMinutes: number }> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 600, expire: 86_400 });
  const headings: THeading[] = [];
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    // The handbook is the owner's own Markdown, but the site is public: raw HTML (used for the
    // <details> answers) goes through the default GitHub-style sanitizer.
    .use(rehypeSanitize)
    .use(rehypeShiki, {
      themes: { light: "github-light", dark: "github-dark-dimmed" },
      defaultColor: false,
      defaultLanguage: "text",
      fallbackLanguage: "text",
      transformers: [shikiContrastTransformer],
    })
    .use(rehypeSlug)
    .use(rehypeHandbook, { sourcePath, headings });

  const tree = (await processor.run(processor.parse(markdown))) as Root;
  const words = toString(tree).trim().split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.round(words / 220));
  return { tree, headings, readingMinutes };
}

/** Renders a page body on the server: GFM, sanitized HTML, highlighted code, handbook components. */
export async function renderMarkdown(markdown: string, sourcePath: string): Promise<TRenderedMarkdown> {
  const { tree, headings, readingMinutes } = await toHast(markdown, sourcePath);
  const content = toJsxRuntime(tree, {
    Fragment,
    jsx,
    jsxs,
    components: { a: MarkdownLink, div: MarkdownDiv, pre: CodeBlock, aside: Callout, span: MarkdownSpan },
  });
  return { content, headings, readingMinutes };
}
