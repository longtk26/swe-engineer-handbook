"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

type FloatingProps = {
  /** Page coordinates of the top-left corner; kept inside the window. */
  x: number;
  y: number;
  width: number;
  className?: string;
  children: ReactNode;
} & Pick<HTMLAttributes<HTMLDivElement>, "role" | "aria-label" | "onMouseDown">;

/** A box placed over the article at a point in the page, such as under a selection. */
export function Floating({ x, y, width, className, children, ...rest }: FloatingProps) {
  const left = Math.max(window.scrollX + 8, Math.min(x, window.scrollX + document.documentElement.clientWidth - width - 8));
  return createPortal(
    <div
      {...rest}
      data-review-ignore
      style={{ position: "absolute", left, top: y, width }}
      className={cn("z-50 rounded-lg border border-border bg-popover text-popover-foreground shadow-md", className)}
    >
      {children}
    </div>,
    document.body,
  );
}
