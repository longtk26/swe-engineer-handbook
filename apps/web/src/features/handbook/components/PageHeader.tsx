import type { ReactNode } from "react";
import { hasVisibleStatus } from "../lib/status";
import type { TStatus } from "../types";
import { Breadcrumbs } from "./Breadcrumbs";
import { StatusBadge } from "./StatusBadge";

type PageHeaderProps = {
  breadcrumbs: { label: string; href: string }[];
  title: string;
  status?: TStatus;
  group?: string;
  children?: ReactNode;
};

/** DESIGN.md article top: breadcrumbs, title, and one meta line. */
export function PageHeader({ breadcrumbs, title, status, group, children }: PageHeaderProps) {
  const hasMeta = (status && hasVisibleStatus(status)) || group;
  return (
    <header className="mb-8 max-w-[72ch]">
      <Breadcrumbs items={breadcrumbs} />
      <h1 className="font-heading text-display-lg font-semibold text-balance">{title}</h1>
      {hasMeta && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-label-md text-muted-foreground">
          {status && <StatusBadge status={status} />}
          {group && <span>{group}</span>}
        </div>
      )}
      {children}
    </header>
  );
}
