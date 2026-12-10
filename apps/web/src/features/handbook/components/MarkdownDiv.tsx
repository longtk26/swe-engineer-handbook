import type { ComponentProps } from "react";
import { SelfCheckControls } from "./SelfCheckControls";

type MarkdownDivProps = ComponentProps<"div"> & { "data-self-check-controls"?: string };

/** Divs in rendered Markdown; a self-check controls placeholder becomes the reveal/hide toolbar. */
export function MarkdownDiv({ "data-self-check-controls": controls, ...props }: MarkdownDivProps) {
  if (controls !== undefined) return <SelfCheckControls />;
  return <div {...props} />;
}
