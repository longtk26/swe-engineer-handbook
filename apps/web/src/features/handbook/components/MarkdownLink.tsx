import type { ComponentProps } from "react";
import { DiagramViewer } from "./DiagramViewer";

type TMarkdownLinkProps = ComponentProps<"a"> & { "data-diagram"?: string };

/**
 * Links in rendered Markdown. A diagram's link (class `figure-surface`, set by rehypeHandbook)
 * becomes the zoom viewer; every other link renders as written.
 */
export function MarkdownLink({ "data-diagram": diagram, ...props }: TMarkdownLinkProps) {
  if (diagram !== undefined && props.href) {
    return (
      <DiagramViewer href={props.href} alt={diagram}>
        {props.children}
      </DiagramViewer>
    );
  }
  return <a {...props} />;
}
