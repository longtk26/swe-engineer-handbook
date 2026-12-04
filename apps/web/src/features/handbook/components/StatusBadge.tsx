import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { hasVisibleStatus, statusStyles } from "../lib/status";
import type { TStatus } from "../types";

type StatusBadgeProps = {
  status: TStatus;
  className?: string;
};

/**
 * DESIGN.md status badge: icon and label, never colour alone. Approved is the normal state of a
 * page and means nothing to a visitor, so it has no badge; only unfinished states are labelled.
 */
export function StatusBadge({ status, className }: StatusBadgeProps) {
  if (!hasVisibleStatus(status)) return null;
  const style = statusStyles[status];
  const Icon = style.icon;
  return (
    <Badge className={cn("h-6 gap-1.5 rounded-full px-2 text-label-md font-medium", style.badgeClass, className)}>
      <Icon aria-hidden />
      {style.label}
    </Badge>
  );
}
