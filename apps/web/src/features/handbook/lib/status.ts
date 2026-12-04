import { CircleCheck, CircleDashed, CornerDownRight, PencilLine, RotateCcw, type LucideIcon } from "lucide-react";
import type { TProgress, TStatus } from "../types";

type TStatusStyle = {
  label: string;
  icon: LucideIcon;
  badgeClass: string;
};

// DESIGN.md Shapes (status icons) and Components (status badge).
export const statusStyles: Record<TStatus, TStatusStyle> = {
  approved: { label: "Approved", icon: CircleCheck, badgeClass: "bg-success-soft text-success" },
  draft: { label: "Draft", icon: PencilLine, badgeClass: "bg-secondary text-secondary-foreground" },
  "needs-rewrite": { label: "Needs rewrite", icon: RotateCcw, badgeClass: "bg-warning-soft text-warning" },
  "not-started": { label: "Not started", icon: CircleDashed, badgeClass: "bg-muted text-muted-foreground" },
  "covered-elsewhere": { label: "Covered elsewhere", icon: CornerDownRight, badgeClass: "bg-muted text-muted-foreground" },
};

/** "10 draft, 84 not started, 94 pages" (DESIGN.md Voice: a plain list, zero counts left out). */
export function formatProgress(progress: TProgress): string {
  const parts = [
    progress.approved && `${progress.approved} approved`,
    progress.draft && `${progress.draft} draft`,
    progress.needsRewrite && `${progress.needsRewrite} needs rewrite`,
    progress.notStarted && `${progress.notStarted} not started`,
  ].filter(Boolean);
  parts.push(`${progress.total} ${progress.total === 1 ? "page" : "pages"}`);
  return parts.join(", ");
}
