import type { ComponentProps } from "react";
import type { TStatus } from "../types";
import { StatusBadge } from "./StatusBadge";

type MarkdownSpanProps = ComponentProps<"span"> & { "data-status"?: TStatus };

/** Spans in rendered Markdown; a README status cell becomes a status badge. */
export function MarkdownSpan({ "data-status": status, ...props }: MarkdownSpanProps) {
  if (status) return <StatusBadge status={status} />;
  return <span {...props} />;
}
