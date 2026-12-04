"use client";

import { useCallback, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent, PointerEvent } from "react";

export type TView = { scale: number; x: number; y: number };

const FIT: TView = { scale: 1, x: 0, y: 0 };
const MIN_SCALE = 0.5;
const MAX_SCALE = 8;
const STEP = 1.25;
const PAN_STEP = 48;

const clamp = (scale: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));

/**
 * Zoom and pan for one image inside a canvas element. The image is centred in the canvas and
 * transformed with translate(x, y) scale(scale) around its centre, so a point p (relative to the
 * canvas centre) stays under the cursor when zooming if the translation becomes p - (p - t) * k.
 * Mouse wheel and trackpad pinch zoom at the cursor, one pointer drags, two pointers pinch,
 * double-click zooms in or back to fit, and the keyboard uses + - 0 and the arrow keys.
 */
export function useZoomPan() {
  const [view, setView] = useState<TView>(FIT);
  const canvas = useRef<HTMLDivElement | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistance = useRef<number | null>(null);

  const toCanvas = useCallback((clientX: number, clientY: number) => {
    const rect = canvas.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: clientX - rect.left - rect.width / 2, y: clientY - rect.top - rect.height / 2 };
  }, []);

  const zoomAt = useCallback((factor: number, px = 0, py = 0) => {
    setView((v) => {
      const scale = clamp(v.scale * factor);
      const k = scale / v.scale;
      return { scale, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
    });
  }, []);

  const reset = useCallback(() => setView(FIT), []);
  const zoomIn = useCallback(() => zoomAt(STEP), [zoomAt]);
  const zoomOut = useCallback(() => zoomAt(1 / STEP), [zoomAt]);

  // React's wheel listener is passive, so preventDefault (to stop the page scrolling) needs a native one.
  const canvasRef = useCallback(
    (node: HTMLDivElement | null) => {
      canvas.current = node;
      if (!node) return;
      const onWheel = (event: WheelEvent) => {
        event.preventDefault();
        const p = toCanvas(event.clientX, event.clientY);
        zoomAt(Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0015)), p.x, p.y);
      };
      node.addEventListener("wheel", onWheel, { passive: false });
      return () => node.removeEventListener("wheel", onWheel);
    },
    [toCanvas, zoomAt],
  );

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    const all = [...pointers.current.values()];
    if (all.length === 1) {
      const dx = event.clientX - previous.x;
      const dy = event.clientY - previous.y;
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    } else if (all.length === 2) {
      const [a, b] = all;
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDistance.current) {
        const mid = toCanvas((a.x + b.x) / 2, (a.y + b.y) / 2);
        zoomAt(distance / pinchDistance.current, mid.x, mid.y);
      }
      pinchDistance.current = distance;
    }
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinchDistance.current = null;
  }

  function onDoubleClick(event: MouseEvent<HTMLDivElement>) {
    if (view.scale > 1) return reset();
    const p = toCanvas(event.clientX, event.clientY);
    zoomAt(2, p.x, p.y);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const pans: Record<string, [number, number]> = {
      ArrowLeft: [PAN_STEP, 0],
      ArrowRight: [-PAN_STEP, 0],
      ArrowUp: [0, PAN_STEP],
      ArrowDown: [0, -PAN_STEP],
    };
    if (event.key === "+" || event.key === "=") zoomIn();
    else if (event.key === "-") zoomOut();
    else if (event.key === "0") reset();
    else if (pans[event.key]) {
      const [dx, dy] = pans[event.key];
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    } else return;
    event.preventDefault();
  }

  return {
    view,
    canZoomOut: view.scale > MIN_SCALE,
    canZoomIn: view.scale < MAX_SCALE,
    zoomIn,
    zoomOut,
    reset,
    canvasRef,
    canvasHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onDoubleClick,
      onKeyDown,
    },
  };
}
