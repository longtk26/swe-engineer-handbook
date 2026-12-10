import type { ReactNode } from "react";
import { sourceHref } from "../lib/routes";

type ArticleProps = {
  sourcePath: string;
  children: ReactNode;
};

/** The rendered Markdown, plus "Edit on GitHub" once the repository URL is configured. */
export function Article({ sourcePath, children }: ArticleProps) {
  const editHref = sourcePath ? sourceHref(sourcePath) : null;
  return (
    <>
      <article className="prose-handbook">{children}</article>
      {editHref && (
        <p className="mx-auto mt-12 w-full max-w-[66ch] text-label-md">
          <a href={editHref} className="text-primary underline underline-offset-3">
            Edit on GitHub
          </a>
        </p>
      )}
    </>
  );
}
