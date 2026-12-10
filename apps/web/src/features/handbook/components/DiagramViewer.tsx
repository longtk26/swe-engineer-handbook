"use client";

import { ExternalLink, Maximize, Maximize2, X, ZoomIn, ZoomOut } from "lucide-react";
import { useState, type MouseEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useZoomPan } from "../hooks/use-zoom-pan";

type DiagramViewerProps = {
  href: string;
  alt: string;
  children: ReactNode;
};

const toolButton = "text-muted-foreground hover:text-foreground pointer-coarse:size-12";

/**
 * A diagram in an article. Clicking opens it in a dialog where it can be zoomed and moved.
 * Without JavaScript (or with a modifier key) the link opens the SVG in a new tab instead.
 */
export function DiagramViewer({ href, alt, children }: DiagramViewerProps) {
  const [open, setOpen] = useState(false);
  const { view, canZoomIn, canZoomOut, zoomIn, zoomOut, reset, canvasRef, canvasHandlers } = useZoomPan();

  function openViewer(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    reset();
    setOpen(true);
  }

  return (
    <>
      <a
        href={href}
        target="_blank"
        rel="noopener"
        className="figure-surface group relative cursor-zoom-in"
        onClick={openViewer}
        aria-haspopup="dialog"
      >
        {children}
        <span aria-hidden className="figure-zoom-hint">
          <Maximize2 className="size-3.5" />
          <span>Zoom</span>
        </span>
        <span className="sr-only"> (opens a zoomable view)</span>
      </a>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="flex h-[min(92dvh,960px)] w-[min(96vw,1400px)] max-w-none flex-col gap-0 overflow-hidden p-0 sm:max-w-none"
        >
          <div className="flex items-center gap-1 border-b border-border py-1.5 pr-1.5 pl-4">
            <DialogTitle className="min-w-0 flex-1 truncate text-body-md font-semibold">{alt}</DialogTitle>
            <Button variant="ghost" size="icon" className={toolButton} onClick={zoomOut} disabled={!canZoomOut} aria-label="Zoom out">
              <ZoomOut aria-hidden />
            </Button>
            <span className="w-12 text-center text-label-md text-muted-foreground tabular-nums" aria-live="polite">
              {Math.round(view.scale * 100)}%
            </span>
            <Button variant="ghost" size="icon" className={toolButton} onClick={zoomIn} disabled={!canZoomIn} aria-label="Zoom in">
              <ZoomIn aria-hidden />
            </Button>
            <Button variant="ghost" size="icon" className={toolButton} onClick={reset} aria-label="Fit to screen">
              <Maximize aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={toolButton}
              render={<a href={href} target="_blank" rel="noopener" />}
              nativeButton={false}
              aria-label="Open in a new tab"
            >
              <ExternalLink aria-hidden />
            </Button>
            <DialogClose render={<Button variant="ghost" size="icon" className={toolButton} aria-label="Close" />}>
              <X aria-hidden />
            </DialogClose>
          </div>

          <div
            ref={canvasRef}
            {...canvasHandlers}
            tabIndex={0}
            aria-label="Diagram canvas"
            aria-describedby="diagram-viewer-help"
            className="relative flex min-h-0 flex-1 cursor-grab touch-none items-center justify-center overflow-hidden bg-figure p-4 select-none active:cursor-grabbing scheme-light"
          >
            {/* An SVG asset from the API: next/image adds nothing for SVG, so a plain img is used. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={href}
              alt={alt}
              draggable={false}
              className="h-full w-full object-contain"
              style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
            />
          </div>

          <DialogDescription id="diagram-viewer-help" className="border-t border-border px-4 py-2 text-label-md text-muted-foreground">
            Scroll or pinch to zoom, drag to move, double-click to zoom in. Keys: + and - zoom, 0 fits, arrows move.
          </DialogDescription>
        </DialogContent>
      </Dialog>
    </>
  );
}
