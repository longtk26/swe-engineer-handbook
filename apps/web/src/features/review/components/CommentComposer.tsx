"use client";

import { MessageCircleQuestion, PencilLine } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { TDraft } from "../hooks/use-comment-ui";
import type { TFixMode } from "../types";
import { BrainPicker } from "./BrainPicker";
import { Floating } from "./Floating";

type CommentComposerProps = {
  draft: TDraft;
  busy: boolean;
  /** The CLI Ask and Fix page use, or null when the comment agent isn't running. */
  brain: string | null;
  /** The CLIs the comment agent can run, to choose from. */
  brains: string[];
  onBrain: (brain: string) => void;
  onSave: (body: string, mode?: TFixMode) => void;
  onCancel: () => void;
};

/**
 * The box for a new comment, under the text it is about. Ask: save it and let claude or agy answer here.
 * Fix page: save it and let them change the page. Save: just keep it. Ctrl or ⌘ + Enter asks; Escape cancels.
 */
export function CommentComposer({ draft, busy, brain, brains, onBrain, onSave, onCancel }: CommentComposerProps) {
  const [body, setBody] = useState("");
  const ready = body.trim().length > 0 && !busy;
  const save = (mode?: TFixMode) => ready && onSave(body.trim(), mode);

  return (
    <Floating x={draft.x - 160} y={draft.y + 8} width={400} role="dialog" aria-label="New review comment" className="p-3">
      <p className="mb-2 line-clamp-2 border-l-3 border-warning/60 pl-2 text-label-md text-muted-foreground">{draft.anchor.quote}</p>
      <textarea
        autoFocus
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            save(brain ? "answer" : undefined);
          }
        }}
        rows={3}
        maxLength={4000}
        placeholder="Ask a question, or say what should change"
        aria-label="Comment"
        className="w-full resize-y rounded-md border border-input bg-background px-2.5 py-2 text-body-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      {brain && brains.length > 1 && (
        <div className="mt-2 flex items-center gap-2 text-label-md text-muted-foreground">
          Who answers
          <BrainPicker brains={brains} value={brain} onChange={onBrain} />
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {brain && (
          <>
            <Button size="sm" disabled={!ready} onClick={() => save("answer")} title={`${brain} answers here; the page stays as it is (Ctrl or ⌘ + Enter)`}>
              <MessageCircleQuestion aria-hidden /> Ask {brain}
            </Button>
            <Button size="sm" variant="secondary" disabled={!ready} onClick={() => save("fix")} title={`${brain} changes the page as you ask`}>
              <PencilLine aria-hidden /> Fix page
            </Button>
          </>
        )}
        <Button size="sm" variant={brain ? "ghost" : "default"} disabled={!ready} onClick={() => save()}>
          Save
        </Button>
        <Button variant="ghost" size="sm" className="ml-auto" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </Floating>
  );
}
