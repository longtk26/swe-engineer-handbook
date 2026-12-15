"use client";

import { Check, LoaderCircle, LocateFixed, MessageCircleQuestion, PencilLine, RotateCcw, Send, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { useFixer } from "../hooks/use-fixer";
import type { useReview } from "../hooks/use-review";
import type { TFixMode, TMessage, TReviewComment } from "../types";
import { BrainPicker } from "./BrainPicker";

type CommentCardProps = {
  comment: TReviewComment;
  review: ReturnType<typeof useReview>;
  fixer: ReturnType<typeof useFixer>;
  /** The quoted text is no longer in the page (it was rewritten). */
  missing?: boolean;
  showQuote?: boolean;
  onShow?: (id: string) => void;
  /** Called after Resolve or Delete, for example to close the card. */
  onDone?: () => void;
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function Bubble({ by, text }: Pick<TMessage, "by" | "text">) {
  const agent = by !== "owner";
  return (
    <div className={agent ? "rounded-md bg-muted px-2.5 py-1.5" : "px-0.5"}>
      <p className="text-label-md font-semibold text-muted-foreground">{agent ? by : "You"}</p>
      <p className="whitespace-pre-wrap text-body-md">{text}</p>
    </div>
  );
}

/**
 * DESIGN.md comment-card: a conversation about one quoted passage. Reply, then Ask (claude or agy answers in the
 * thread and leaves the page alone) or Fix page (it changes the page and says what changed).
 */
export function CommentCard({ comment, review, fixer, missing, showQuote = true, onShow, onDone }: CommentCardProps) {
  const [draft, setDraft] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const open = comment.status === "open";
  const working = fixer.workingOn(comment.id);
  const locked = review.busy || fixer.busyHere;
  const canRun = fixer.available.length > 0 && !fixer.running && !review.busy;

  // Keep the newest message in view as the conversation grows.
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [comment.thread.length, working]);

  const send = async (mode?: TFixMode) => {
    const text = draft.trim();
    if (text && !(await review.say(comment.id, text))) return;
    setDraft("");
    if (mode) await fixer.start(mode, comment.id);
  };

  return (
    <div className="text-body-md">
      {comment.heading && <p className="text-label-md text-muted-foreground">{comment.heading}</p>}
      {showQuote && (
        <p className="mt-1 line-clamp-2 border-l-3 border-warning/60 pl-2 text-label-md text-muted-foreground">{comment.quote}</p>
      )}
      <div ref={log} aria-live="polite" className="mt-2 max-h-72 space-y-2 overflow-y-auto">
        <Bubble by="owner" text={comment.body} />
        {comment.thread.map((m, i) => (
          <Bubble key={i} by={m.by} text={m.text} />
        ))}
        {working && (
          <p role="status" className="flex items-center gap-2 rounded-md bg-muted px-2.5 py-1.5 text-label-md text-muted-foreground">
            <LoaderCircle className="size-3.5 animate-spin text-primary motion-reduce:animate-none" aria-hidden />
            {fixer.job?.brain} is {fixer.job?.mode === "fix" ? "changing the page" : "thinking"}
            <span className="tabular-nums">{clock(fixer.elapsed)}</span>
          </p>
        )}
      </div>
      {open && missing && (
        <p className="mt-1.5 text-label-md text-warning">This text is no longer on the page. Resolve the comment if the change covers it.</p>
      )}
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && canRun) {
            e.preventDefault();
            void send("answer");
          }
        }}
        rows={2}
        maxLength={8000}
        placeholder={comment.thread.length ? "Reply or ask a follow-up…" : "Add more, or just press Ask"}
        aria-label="Reply"
        disabled={locked}
        className="mt-2 w-full resize-y rounded-md border border-input bg-background px-2.5 py-1.5 text-body-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
      />
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        <BrainPicker brains={fixer.available} value={fixer.brain} onChange={fixer.setBrain} disabled={fixer.running} compact />
        <Button size="xs" disabled={!canRun} onClick={() => send("answer")} title={`${fixer.brain} answers here; the page stays as it is (Ctrl or ⌘ + Enter)`}>
          <MessageCircleQuestion aria-hidden /> Ask {fixer.brain}
        </Button>
        <Button size="xs" variant="secondary" disabled={!canRun} onClick={() => send("fix")} title={`${fixer.brain} changes the page as this conversation asks`}>
          <PencilLine aria-hidden /> Fix page
        </Button>
        {draft.trim() && (
          <Button size="xs" variant="ghost" disabled={locked} onClick={() => send()} title="Save your message without asking">
            <Send aria-hidden /> Send
          </Button>
        )}
        <span className="ml-auto inline-flex gap-1">
          {onShow && open && !missing && (
            <Button variant="ghost" size="icon-xs" aria-label="Show in page" title="Show in page" onClick={() => onShow(comment.id)}>
              <LocateFixed aria-hidden />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-xs"
            disabled={locked}
            aria-label={open ? "Resolve" : "Reopen"}
            title={open ? "Resolve" : "Reopen"}
            onClick={async () => (await review.setStatus(comment.id, open ? "resolved" : "open")) && onDone?.()}
          >
            {open ? <Check aria-hidden /> : <RotateCcw aria-hidden />}
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            disabled={locked}
            aria-label="Delete"
            title="Delete"
            onClick={async () => (await review.remove(comment.id)) && onDone?.()}
          >
            <Trash2 aria-hidden />
          </Button>
        </span>
      </div>
      {fixer.error && !fixer.running && <p className="mt-1.5 text-label-md text-muted-foreground">{fixer.error}</p>}
    </div>
  );
}
