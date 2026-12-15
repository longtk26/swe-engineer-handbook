"use client";

import { LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrainPicker } from "./BrainPicker";
import type { useFixer } from "../hooks/use-fixer";

type FixControlsProps = {
  fixer: ReturnType<typeof useFixer>;
  open: number;
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** DESIGN.md review-bar, fix row: ask claude or agy to answer and fix this page's open comments. */
export function FixControls({ fixer, open }: FixControlsProps) {
  const { job, lastRun } = fixer;

  if (fixer.busyHere) {
    return (
      <p role="status" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-label-md text-foreground">
        <LoaderCircle className="size-4 animate-spin text-primary motion-reduce:animate-none" aria-hidden />
        {job?.brain} is {job?.mode === "fix" ? "changing the page for" : "answering"} {job?.comments} {job?.comments === 1 ? "comment" : "comments"}
        <span className="tabular-nums text-muted-foreground">{clock(fixer.elapsed)}</span>
        <span className="text-muted-foreground">· comments are locked until it ends; the page reloads by itself</span>
      </p>
    );
  }

  return (
    <div className="space-y-1.5">
      {open > 0 && fixer.available.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" disabled={Boolean(fixer.busyElsewhere)} onClick={() => fixer.start("fix")}>
            <Sparkles aria-hidden />
            Fix page for all {open} open {open === 1 ? "comment" : "comments"}
          </Button>
          <BrainPicker brains={fixer.available} value={fixer.brain} onChange={fixer.setBrain} disabled={fixer.running} />
          {fixer.busyElsewhere && (
            <span className="text-label-md text-muted-foreground">
              {job?.brain} is busy with {fixer.busyElsewhere}
            </span>
          )}
        </div>
      )}
      {lastRun && (
        <p className={`text-label-md ${lastRun.error ? "text-destructive" : "text-muted-foreground"}`}>
          {lastRun.error ? (
            <>
              {fixer.lastRunBrain} failed: {lastRun.error}
            </>
          ) : (
            <>
              <span className="font-semibold text-foreground">{fixer.lastRunBrain} replied: </span>
              {lastRun.summary}
              {lastRun.stillOpen > 0 && ` ${lastRun.stillOpen} still open.`}
              {lastRun.notes.length > 0 && ` To do: ${lastRun.notes.join("; ")}.`}
            </>
          )}
        </p>
      )}
      {fixer.error && open > 0 && <p className="text-label-md text-muted-foreground">{fixer.error}</p>}
    </div>
  );
}
