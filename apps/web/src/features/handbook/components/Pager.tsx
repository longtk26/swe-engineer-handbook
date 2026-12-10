import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { pageRefHref } from "../lib/routes";
import type { TPageRef } from "../types";

type PagerProps = {
  previous: TPageRef | null;
  next: TPageRef | null;
};

/** DESIGN.md pager-link: previous and next pages in reading order; a missing side keeps its slot. */
export function Pager({ previous, next }: PagerProps) {
  if (!previous && !next) return null;
  return (
    <nav aria-label="Previous and next page" className="mx-auto mt-16 grid w-full max-w-[66ch] gap-3 sm:grid-cols-2">
      {previous ? <PagerLink label="Previous" page={previous} /> : <span aria-hidden />}
      {next ? <PagerLink label="Next" page={next} align="end" /> : <span aria-hidden />}
    </nav>
  );
}

type PagerLinkProps = {
  label: string;
  page: TPageRef;
  align?: "start" | "end";
};

function PagerLink({ label, page, align = "start" }: PagerLinkProps) {
  const isEnd = align === "end";
  return (
    <Link
      href={pageRefHref(page)}
      className={`group block rounded-lg border border-border bg-card px-4 py-3 touch-target transition-colors duration-[120ms] hover:bg-muted ${
        isEnd ? "sm:text-right" : ""
      }`}
    >
      <span
        className={`inline-flex items-center gap-1.5 text-label-md text-muted-foreground ${
          isEnd ? "sm:flex-row-reverse" : ""
        }`}
      >
        {isEnd ? <ArrowRight className="size-3.5" aria-hidden /> : <ArrowLeft className="size-3.5" aria-hidden />}
        {label}
      </span>
      <span className="mt-0.5 block font-medium text-body-md text-card-foreground group-hover:text-primary">
        {page.slug ? page.title : `Section: ${page.title}`}
      </span>
    </Link>
  );
}
