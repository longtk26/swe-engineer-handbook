import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";

type BreadcrumbsProps = {
  items: { label: string; href: string }[];
};

/** DESIGN.md breadcrumbs: track › section, in muted label text. */
export function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex flex-wrap items-center gap-1 text-label-md text-muted-foreground">
        {items.map((item, i) => (
          <Fragment key={item.href}>
            {i > 0 && <ChevronRight aria-hidden className="size-3.5" />}
            <li>
              <Link href={item.href} className="inline-flex items-center rounded-sm touch-target hover:text-primary hover:underline">
                {item.label}
              </Link>
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
