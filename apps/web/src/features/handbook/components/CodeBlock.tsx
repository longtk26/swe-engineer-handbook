import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { CopyButton } from "./CopyButton";

type CodeBlockProps = ComponentProps<"pre"> & { "data-language"?: string };

/** DESIGN.md code-block: muted box, language label and copy button, scrolls inside itself. */
export function CodeBlock({ className, children, "data-language": language, ...props }: CodeBlockProps) {
  const label = language && language !== "text" ? language : null;
  return (
    <figure className="code-block overflow-hidden rounded-lg bg-muted">
      <div className="flex items-center justify-end gap-2 px-3 pt-2 text-label-md text-muted-foreground">
        {label && <span className="font-mono">{label}</span>}
        <CopyButton />
      </div>
      <pre
        {...props}
        className={cn(className, "overflow-x-auto px-4 pt-1 pb-4 font-mono text-code-md")}
        tabIndex={0}
      >
        {children}
      </pre>
    </figure>
  );
}
