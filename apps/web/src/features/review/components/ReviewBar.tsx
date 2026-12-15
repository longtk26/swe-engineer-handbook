"use client";

import { CircleCheck, MessageSquareText } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/features/handbook/components/StatusBadge";
import type { TStatus } from "@/features/handbook/types";
import type { useFixer } from "../hooks/use-fixer";
import type { useReview } from "../hooks/use-review";
import { CommentCard } from "./CommentCard";
import { FixControls } from "./FixControls";

type ReviewBarProps = {
  review: ReturnType<typeof useReview>;
  fixer: ReturnType<typeof useFixer>;
  missing: Set<string>;
  onShow: (id: string) => void;
};

/** DESIGN.md review-bar: the page's review state, Approve, and its comments. Local review only (F10). */
export function ReviewBar({ review, fixer, missing, onShow }: ReviewBarProps) {
  const [confirming, setConfirming] = useState(false);
  const { state, error } = review;
  const busy = review.busy || fixer.busyHere;
  const comments = state?.comments ?? [];
  const open = comments.filter((c) => c.status === "open");
  const sorted = [...open, ...comments.filter((c) => c.status !== "open")];

  const approve = async () => {
    if (await review.approve()) setConfirming(false);
  };

  return (
    <section aria-label="Review" className="reading-column mb-6 rounded-lg border border-border bg-card px-4 py-3">
      <div className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-2">
        <span className="inline-flex items-center gap-1.5 text-label-md font-semibold text-foreground">
          <MessageSquareText className="size-4 text-muted-foreground" aria-hidden />
          Review
        </span>
        {state?.status === "approved" ? (
          <span className="inline-flex items-center gap-1 text-label-md text-muted-foreground">
            <CircleCheck className="size-3.5" aria-hidden /> Approved
          </span>
        ) : (
          state?.status && <StatusBadge status={state.status as TStatus} />
        )}
        <span className="text-label-md tabular-nums text-muted-foreground">
          {open.length} open · {comments.length - open.length} resolved
        </span>
        {state?.canApprove && !confirming && (
          <Button size="sm" className="ml-auto" disabled={busy} onClick={() => setConfirming(true)}>
            <CircleCheck aria-hidden /> Approve
          </Button>
        )}
        {confirming && (
          <span className="ml-auto inline-flex flex-wrap items-center gap-2">
            <span className="text-label-md text-muted-foreground">
              {open.length > 0 ? `${open.length} open ${open.length === 1 ? "comment stays" : "comments stay"} open. ` : ""}
              Approve this page?
            </span>
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button size="sm" disabled={busy} onClick={approve}>
              Approve
            </Button>
          </span>
        )}
      </div>
      <p className="mt-1 text-label-md text-muted-foreground">
        Select text to comment or ask a question. Then let claude or agy answer and fix them.
      </p>
      <div className="mt-2">
        <FixControls fixer={fixer} open={open.length} />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-label-md text-destructive">
          {error}{" "}
          <button type="button" className="underline underline-offset-3" onClick={review.dismissError}>
            Dismiss
          </button>
        </p>
      )}
      {comments.length > 0 && (
        <details className="group mt-2" open={open.length > 0}>
          <summary className="cursor-pointer text-label-md font-medium text-primary">Comments ({comments.length})</summary>
          <ul className="mt-2 space-y-2">
            {sorted.map((c) => (
              <li key={c.id} className={`rounded-md border border-border bg-background px-3 py-2 ${c.status === "open" ? "" : "opacity-75"}`}>
                <CommentCard comment={c} review={review} fixer={fixer} missing={missing.has(c.id)} onShow={onShow} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
