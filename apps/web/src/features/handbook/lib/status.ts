import { CircleCheck, CircleDashed, CornerDownRight, PencilLine, RotateCcw, type LucideIcon } from "lucide-react";
import type { TProgress, TStatus } from "../types";

type TStatusStyle = {
  label: string;
  icon: LucideIcon;
  badgeClass: string;
};

// DESIGN.md Shapes (status icons) and Components (status badge).
export const statusStyles: Record<TStatus, TStatusStyle> = {
  // Never shown: approved is the normal state (see hasVisibleStatus).
  approved: { label: "Approved", icon: CircleCheck, badgeClass: "" },
  draft: { label: "Draft", icon: PencilLine, badgeClass: "bg-secondary text-secondary-foreground" },
  "needs-rewrite": { label: "Needs rewrite", icon: RotateCcw, badgeClass: "bg-warning-soft text-warning" },
  "not-started": { label: "Not started", icon: CircleDashed, badgeClass: "bg-muted text-muted-foreground" },
  "covered-elsewhere": { label: "Covered elsewhere", icon: CornerDownRight, badgeClass: "bg-muted text-muted-foreground" },
};

/** Whether a status is shown to readers: every state except approved, the normal one. */
export function hasVisibleStatus(status: TStatus): boolean {
  return status !== "approved";
}

/** "18 of 92 pages written" (DESIGN.md Voice). Review states stay out: they are the owner's. */
export function formatProgress(progress: TProgress): string {
  const written = progress.approved + progress.draft + progress.needsRewrite;
  return `${written} of ${progress.total} ${progress.total === 1 ? "page" : "pages"} written`;
}
