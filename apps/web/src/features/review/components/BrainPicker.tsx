"use client";

import { cn } from "@/lib/utils";

type BrainPickerProps = {
  brains: string[];
  value: string;
  onChange: (brain: string) => void;
  disabled?: boolean;
  /** Matches the extra-small buttons of the comment card. */
  compact?: boolean;
  className?: string;
};

/**
 * DESIGN.md brain-picker: a two-way toggle for which CLI answers (claude or agy), shared by the comment box, the
 * comment card and the review bar. Hidden when only one CLI is installed: the Ask button already names it.
 */
export function BrainPicker({ brains, value, onChange, disabled, compact, className }: BrainPickerProps) {
  if (brains.length < 2) return null;
  return (
    <div role="radiogroup" aria-label="Who answers" className={cn("inline-flex rounded-md border border-input p-0.5", compact ? "text-xs leading-5" : "text-label-md", className)}>
      {brains.map((b) => (
        <button
          key={b}
          type="button"
          role="radio"
          aria-checked={b === value}
          disabled={disabled}
          onClick={() => onChange(b)}
          className={cn(
            // The size sits on the group: tailwind-merge would read text-label-md as a colour and drop it here.
            compact ? "rounded-sm px-1.5" : "rounded-sm px-2 py-0.5",
            "transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60 motion-reduce:transition-none",
            b === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {b}
        </button>
      ))}
    </div>
  );
}
