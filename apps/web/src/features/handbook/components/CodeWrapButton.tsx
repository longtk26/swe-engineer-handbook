"use client";

import { WrapText } from "lucide-react";
import { useState, type MouseEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Toggles soft line wrapping on the surrounding code block. Hidden when JavaScript is off. */
export function CodeWrapButton() {
  const [wrapped, setWrapped] = useState(false);

  function toggleWrap(event: MouseEvent<HTMLButtonElement>) {
    const figure = event.currentTarget.closest("figure");
    if (!figure) return;
    const next = !wrapped;
    if (next) {
      figure.dataset.wrap = "true";
    } else {
      delete figure.dataset.wrap;
    }
    setWrapped(next);
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={toggleWrap}
      aria-pressed={wrapped}
      className={cn(
        "js-only h-7 gap-1.5 px-2 text-label-md hover:bg-background hover:text-foreground",
        wrapped ? "bg-background text-primary" : "text-muted-foreground",
      )}
    >
      <WrapText className="size-3.5" aria-hidden />
      <span>Wrap</span>
    </Button>
  );
}
