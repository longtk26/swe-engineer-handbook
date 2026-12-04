import { MessageSquare } from "lucide-react";
import type { ComponentProps } from "react";

type CalloutProps = ComponentProps<"aside"> & { "data-callout"?: string };

/** DESIGN.md callout-note: an owner review note (`> [!NOTE]` in the Markdown). */
export function Callout({ children, "data-callout": kind, ...props }: CalloutProps) {
  if (kind !== "note") return <aside {...props}>{children}</aside>;
  return (
    <aside {...props} role="note">
      <p className="callout-label">
        <MessageSquare className="size-4" aria-hidden />
        Review note
      </p>
      {children}
    </aside>
  );
}
