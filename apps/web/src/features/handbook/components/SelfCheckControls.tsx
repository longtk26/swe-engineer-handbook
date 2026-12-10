"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type MouseEvent } from "react";
import { Button } from "@/components/ui/button";

/**
 * Progressive-enhancement toggle for a paired Self-check section: expands or collapses every
 * question's answer card at once. Hidden when JavaScript is off (.js-only).
 */
export function SelfCheckControls() {
  const [allOpen, setAllOpen] = useState(false);

  function toggleAll(event: MouseEvent<HTMLButtonElement>) {
    const container = event.currentTarget.closest("[data-self-check]");
    if (!container) return;
    const items = container.querySelectorAll<HTMLDetailsElement>("details.self-check-item");
    const nextOpen = !allOpen;
    items.forEach((item) => {
      item.open = nextOpen;
    });
    setAllOpen(nextOpen);
  }

  return (
    <div className="js-only mb-3 flex items-center justify-between gap-2">
      <p className="text-label-md text-muted-foreground">Try answering each question before opening its answer.</p>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={toggleAll}
        className="h-8 shrink-0 gap-1.5 px-2.5 text-label-md text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        {allOpen ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
        {allOpen ? "Hide all answers" : "Reveal all answers"}
      </Button>
    </div>
  );
}
