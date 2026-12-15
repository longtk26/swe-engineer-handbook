"use client";

import { MessageSquarePlus } from "lucide-react";
import { type ReactNode, useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { useCommentUi } from "../hooks/use-comment-ui";
import { useFixer } from "../hooks/use-fixer";
import { useReview } from "../hooks/use-review";
import { CommentCard } from "./CommentCard";
import { CommentComposer } from "./CommentComposer";
import { Floating } from "./Floating";
import { ReviewBar } from "./ReviewBar";

type ReviewLayerProps = {
  /** The page's Markdown file, as the API names it: concepts/<track>/<section>/<page>.md */
  path: string;
  /** The rendered article. */
  children: ReactNode;
};

/**
 * Local review (F10) around an article: the review bar above it, the Comment button on a selection,
 * marked text for open comments, and their cards. Rendered only when REVIEW_ENABLED is on.
 */
export function ReviewLayer({ path, children }: ReviewLayerProps) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const holder = useCallback((el: HTMLDivElement | null) => setRoot(el?.querySelector("article") ?? null), []);
  const review = useReview(path);
  const fixer = useFixer(path, review.refresh);
  const ui = useCommentUi(root, review, fixer);
  const busy = review.busy || fixer.busyHere;
  const byId = new Map((review.state?.comments ?? []).map((c) => [c.id, c]));

  return (
    <>
      <ReviewBar review={review} fixer={fixer} missing={ui.missing} onShow={ui.show} />
      <div ref={holder}>{children}</div>
      {ui.selection && (
        <Floating x={ui.selection.x - 60} y={ui.selection.y + 8} width={120} className="border-0 bg-transparent shadow-none">
          <Button size="sm" className="shadow-md" onMouseDown={(e) => e.preventDefault()} onClick={ui.startDraft}>
            <MessageSquarePlus aria-hidden /> Comment
          </Button>
        </Floating>
      )}
      {ui.draft && (
        <CommentComposer
          key={`${ui.draft.x},${ui.draft.y}`}
          draft={ui.draft}
          busy={busy}
          brain={fixer.available.length > 0 ? fixer.brain : null}
          brains={fixer.available}
          onBrain={fixer.setBrain}
          onSave={ui.saveDraft}
          onCancel={ui.cancelDraft}
        />
      )}
      {ui.popover && (
        <Floating x={ui.popover.x - 40} y={ui.popover.y} width={400} role="dialog" aria-label="Review comments" className="space-y-4 p-3">
          {ui.popover.ids.map((id) => {
            const comment = byId.get(id);
            return comment && <CommentCard key={id} comment={comment} review={review} fixer={fixer} showQuote={false} onDone={ui.close} />;
          })}
        </Floating>
      )}
    </>
  );
}
