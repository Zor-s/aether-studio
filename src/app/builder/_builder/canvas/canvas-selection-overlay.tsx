"use client";

import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { ButtonHTMLAttributes, RefObject } from "react";
import { getBlockLabel } from "../state/builder-labels";
import { CanvasElement } from "@/types/builder";

interface CanvasSelectionOverlayProps {
  layoutKey?: string;
  dragHandleProps?: ButtonHTMLAttributes<HTMLButtonElement>;
  element: CanvasElement;
  anchorRef: RefObject<HTMLDivElement | null>;
  onMoveElement: (id: string, direction: "up" | "down") => void;
  onDuplicateElement: (id: string) => void;
  onDeleteElement: (id: string) => void;
  setSelectedElementId: (id: string | null) => void;
  marginDisplay: string;
  paddingDisplay: string;
}

export default function CanvasSelectionOverlay({
  layoutKey, dragHandleProps, element, anchorRef, onMoveElement, onDuplicateElement,
  onDeleteElement, setSelectedElementId, marginDisplay, paddingDisplay,
}: CanvasSelectionOverlayProps) {
  const toolbarRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const toolbar = toolbarRef.current;
    if (!anchor || !toolbar) return;
    let frame = 0;
    const position = () => {
      const rect = anchor.getBoundingClientRect();
      const scrollArea = anchor.closest('[data-canvas-scroll]')?.getBoundingClientRect();
      const top = Math.max(8, scrollArea?.top ?? 8);
      const bottom = Math.min(window.innerHeight - 8, scrollArea?.bottom ?? window.innerHeight - 8);
      const left = Math.max(0, scrollArea?.left ?? 0);
      const right = Math.min(window.innerWidth, scrollArea?.right ?? window.innerWidth);
      const visible = rect.bottom > top && rect.top < bottom && rect.right > left && rect.left < right;
      toolbar.style.visibility = visible ? "visible" : "hidden";
      if (!visible) return;
      const size = toolbar.getBoundingClientRect();
      const safeTop = Math.max(8, (document.querySelector("header")?.getBoundingClientRect().bottom ?? 0) + 8);
      let y = rect.top - size.height - 8;
      if (y < safeTop) y = Math.max(rect.top, top) + 8;
      toolbar.style.top = `${Math.max(safeTop, Math.min(y, window.innerHeight - size.height - 8))}px`;
      toolbar.style.left = `${Math.max(8, Math.min(rect.right - size.width, window.innerWidth - size.width - 8))}px`;
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(position); };
    position();
    const observer = new ResizeObserver(schedule);
    observer.observe(anchor);
    observer.observe(toolbar);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
    };
  }, [anchorRef, element.id, layoutKey]);

  if (typeof document === "undefined") return null;
  const buttonClass = "w-8 h-8 flex items-center justify-center shrink-0 rounded-md text-text-muted hover:bg-accent-soft hover:text-foreground";
  return createPortal(
    <div data-editor-controls ref={toolbarRef} role="toolbar" aria-label={`${getBlockLabel(element.type)} actions`}
      style={{ position: "fixed", visibility: "hidden" }}
      className="builder-ui z-(--layer-selection) flex items-center gap-xs max-w-full rounded-lg border border-panel-border bg-panel p-1 shadow-lg select-none"
      onClick={event => event.stopPropagation()} onPointerDown={event => event.stopPropagation()}>
      <span className="ml-1 rounded bg-accent-primary px-1.5 py-0.5 text-xs font-semibold text-accent-foreground" title={`Outside space: ${marginDisplay}. Inside space: ${paddingDisplay}.`}>{getBlockLabel(element.type)}</span>
      <button type="button" {...dragHandleProps} className={`${buttonClass} cursor-grab active:cursor-grabbing`}>
        <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">{[8,16].flatMap(x => [5,12,19].map(y => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />))}</svg>
      </button>
      <button type="button" className={buttonClass} title="Move up" aria-label="Move block up" onClick={() => onMoveElement(element.id, "up")}>
        <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 14 6-6 6 6" /></svg>
      </button>
      <button type="button" className={buttonClass} title="Move down" aria-label="Move block down" onClick={() => onMoveElement(element.id, "down")}>
        <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 10 6 6 6-6" /></svg>
      </button>
      <button type="button" className={buttonClass} title="Duplicate" aria-label="Duplicate block" onClick={() => onDuplicateElement(element.id)}>
        <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="8" y="8" width="13" height="13" rx="2" /><path d="M16 8V3H3v13h5" /></svg>
      </button>
      <span className="h-5 border-l border-panel-border mx-xs" aria-hidden="true" />
      <button type="button" className={`${buttonClass} hover:bg-red-500/10 hover:text-red-500`} title="Delete" aria-label="Delete block"
        onClick={() => { onDeleteElement(element.id); setSelectedElementId(null); }}>
        <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M9 6V4h6v2M5 6l1 14h12l1-14M10 10v6M14 10v6" /></svg>
      </button>
    </div>, document.body
  );
}
