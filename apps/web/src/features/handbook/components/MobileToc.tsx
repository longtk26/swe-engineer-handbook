import { ChevronDown, List } from "lucide-react";
import { cn } from "@/lib/utils";
import type { THeading } from "../lib/markdown/types";

type MobileTocProps = {
  headings: THeading[];
};

/**
 * Native collapsible "On this page" outline for viewports under 1280px where the right TOC column
 * is hidden. Works without JavaScript.
 */
export function MobileToc({ headings }: MobileTocProps) {
  if (headings.length < 3) return null;

  return (
    <nav aria-label="On this page" className="mx-auto mb-6 max-w-[66ch] xl:hidden">
      <details className="group rounded-lg border border-border bg-card">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-label-md font-medium text-foreground touch-target [&::-webkit-details-marker]:hidden">
          <List className="size-4 text-muted-foreground" aria-hidden />
          <span className="flex-1">On this page</span>
          <span className="tabular-nums text-muted-foreground">{headings.length}</span>
          <ChevronDown
            aria-hidden
            className="size-4 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
          />
        </summary>
        <ul className="space-y-1 border-t border-border px-4 py-3">
          {headings.map((heading) => (
            <li key={heading.id}>
              <a
                href={`#${heading.id}`}
                className={cn(
                  "block rounded-sm py-1 text-body-md transition-colors duration-[120ms] touch-target hover:text-primary",
                  heading.depth === 3 ? "pl-4 text-label-md text-muted-foreground" : "font-medium text-foreground",
                )}
              >
                {heading.text}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </nav>
  );
}
