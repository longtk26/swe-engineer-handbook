import { Clock } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { hasVisibleStatus } from "../lib/status";
import type { TStatus } from "../types";
import { Breadcrumbs } from "./Breadcrumbs";
import { StatusBadge } from "./StatusBadge";

type TQuickLink = {
  label: string;
  href: string;
};

type PageHeaderProps = {
  breadcrumbs: { label: string; href: string }[];
  title: string;
  status?: TStatus;
  group?: string;
  readingMinutes?: number;
  position?: { current: number; total: number };
  quickLinks?: TQuickLink[];
  width?: "prose" | "wide";
  children?: ReactNode;
};

/** DESIGN.md article top: breadcrumbs, title, quiet study metadata and optional section jump links. */
export function PageHeader({
  breadcrumbs,
  title,
  status,
  group,
  readingMinutes,
  position,
  quickLinks,
  width = "prose",
  children,
}: PageHeaderProps) {
  const showStatus = status !== undefined && hasVisibleStatus(status);
  const hasMeta = showStatus || Boolean(group) || readingMinutes !== undefined || position !== undefined;
  const hasQuickLinks = Boolean(quickLinks && quickLinks.length > 0);

  return (
    <header className={cn("mb-8", width === "wide" ? "mx-auto w-full max-w-[82ch]" : "reading-column")}>
      {breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
      <h1 className="font-heading text-display-lg font-semibold text-balance">{title}</h1>
      {(hasMeta || hasQuickLinks) && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-label-md text-muted-foreground">
          {showStatus && <StatusBadge status={status} />}
          {group && <span>{group}</span>}
          {position && (
            <span className="tabular-nums">
              Concept {position.current} of {position.total}
            </span>
          )}
          {readingMinutes !== undefined && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="size-3.5" aria-hidden />
              {readingMinutes} min read
            </span>
          )}
          {hasQuickLinks && (
            <span className="inline-flex flex-wrap items-center gap-2 sm:ml-auto">
              {quickLinks!.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="rounded-md border border-border bg-card px-2 py-0.5 text-label-md font-medium text-muted-foreground transition-colors duration-[120ms] hover:border-primary/40 hover:bg-muted hover:text-primary"
                >
                  {link.label}
                </a>
              ))}
            </span>
          )}
        </div>
      )}
      {children}
    </header>
  );
}
