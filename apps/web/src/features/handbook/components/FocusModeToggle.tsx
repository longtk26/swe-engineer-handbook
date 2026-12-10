"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFocusMode } from "../hooks/use-focus-mode";

/** Desktop Focus mode toggle: collapses the sidebar for distraction-free reading. */
export function FocusModeToggle() {
  const { focused, toggle } = useFocusMode();
  const label = focused ? "Show navigation sidebar ([)" : "Hide navigation sidebar ([)";

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-pressed={focused}
      aria-label={label}
      title={label}
      className="js-only hidden size-9 text-muted-foreground hover:bg-muted hover:text-foreground lg:inline-flex [&_svg]:size-5"
    >
      {focused ? <PanelLeftOpen aria-hidden /> : <PanelLeftClose aria-hidden />}
    </Button>
  );
}
