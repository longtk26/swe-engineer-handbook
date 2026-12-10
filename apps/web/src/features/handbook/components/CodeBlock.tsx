import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { CodeWrapButton } from "./CodeWrapButton";
import { CopyButton } from "./CopyButton";

type CodeBlockProps = ComponentProps<"pre"> & { "data-language"?: string };

/** DESIGN.md code-block: bordered muted box, top bar with language label, wrap toggle and copy button. */
export function CodeBlock({ className, children, "data-language": language, ...props }: CodeBlockProps) {
  const label = language && language !== "text" ? language : null;
  return (
    <figure className="code-block overflow-hidden rounded-lg border border-border bg-muted">
      <div className="flex items-center justify-between gap-2 border-b border-border/70 bg-card/50 px-3.5 py-1.5 text-label-md text-muted-foreground">
        <span className="font-mono text-[12px] tracking-wide uppercase">{label ?? "code"}</span>
        <div className="flex items-center gap-1">
          <CodeWrapButton />
          <CopyButton />
        </div>
      </div>
      <pre
        {...props}
        className={cn(className, "overflow-x-auto px-4 py-3.5 font-mono text-code-md")}
        tabIndex={0}
      >
        {children}
      </pre>
    </figure>
  );
}
