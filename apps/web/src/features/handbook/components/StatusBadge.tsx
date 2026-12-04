import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { statusStyles } from "../lib/status";
import type { TStatus } from "../types";

type StatusBadgeProps = {
  status: TStatus;
  className?: string;
};

/** DESIGN.md status badge: icon and label, never colour alone. */
export function StatusBadge({ status, className }: StatusBadgeProps) {
  const style = statusStyles[status];
  const Icon = style.icon;
  return (
    <Badge className={cn("h-6 gap-1.5 rounded-full px-2 text-label-md font-medium", style.badgeClass, className)}>
      <Icon aria-hidden />
      {style.label}
    </Badge>
  );
}
