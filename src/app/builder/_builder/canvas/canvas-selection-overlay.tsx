"use client";

import BlockIcon from "@/components/icons/block-icon";
import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { ButtonHTMLAttributes, RefObject } from "react";
import { getBlockLabel } from "../state/builder-labels";
import { CanvasElement } from "@/types/builder";

interface CanvasSelectionOverlayProps {
  layoutKey?: string;
  dragHandleProps?: ButtonHTMLAttributes<HTMLButtonElement>;
  element: CanvasElement;
  elements: CanvasElement[];
  anchorRef: RefObject<HTMLDivElement | null>;
  onMoveElement: (id: string, direction: "up" | "down") => void;
  onDuplicateElement: (id: string) => void;
  onDeleteElement: (id: string) => void;
  setSelectedElementId: (id: string | null) => void;
  marginDisplay: string;
  paddingDisplay: string;
}

export default function CanvasSelectionOverlay({
  layoutKey, dragHandleProps, element, elements, anchorRef, onMoveElement, onDuplicateElement,
  onDeleteElement, setSelectedElementId, marginDisplay, paddingDisplay,
}: CanvasSelectionOverlayProps) {
  const nested = Boolean(element.parentId);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const gripRef = useRef<HTMLButtonElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const siblings = elements.filter(item => item.parentId === element.parentId);
  const siblingIndex = siblings.findIndex(item => item.id === element.id);
  useLayoutEffect(() => {
    const toolbar = toolbarRef.current;
    const grip = gripRef.current;
    const rail = railRef.current;
    const label = labelRef.current;
    if (!toolbar || !grip || !rail || !label) return;
    let frame = 0;
    let observer: ResizeObserver | undefined;
    const position = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const scrollArea = anchor.closest('[data-canvas-scroll]')?.getBoundingClientRect();
      const top = Math.max(0, scrollArea?.top ?? 0);
      const bottom = Math.min(window.innerHeight, scrollArea?.bottom ?? window.innerHeight);
      const left = Math.max(0, scrollArea?.left ?? 0);
      const right = Math.min(window.innerWidth, scrollArea?.right ?? window.innerWidth);
      // A selected child may scroll out of a fixed-height ancestor while still
      // intersecting the outer viewport. Keep the portaled controls with it.
      let visibleTop = top, visibleBottom = bottom, visibleLeft = left, visibleRight = right;
      for (let node = anchor.parentElement; node?.hasAttribute("data-canvas-block-id"); node = node.parentElement) {
        if (node.style.overflow !== "auto") continue;
        const clip = node.getBoundingClientRect();
        visibleTop = Math.max(visibleTop, clip.top);
        visibleBottom = Math.min(visibleBottom, clip.bottom);
        visibleLeft = Math.max(visibleLeft, clip.left);
        visibleRight = Math.min(visibleRight, clip.right);
      }
      const visible = Math.min(rect.bottom, visibleBottom) > Math.max(rect.top, visibleTop)
        && Math.min(rect.right, visibleRight) > Math.max(rect.left, visibleLeft);
      toolbar.style.visibility = visible ? "visible" : "hidden";
      if (!visible) return;
      const gap = 4;
      // Use the frame gutter before overlapping the edges of tightly padded pages.
      const gutterLeft = Math.max(4, left - 12);
      const gutterRight = Math.min(window.innerWidth - 4, right + 12);
      const place = (control: HTMLElement, x: number, y: number) => {
        control.style.left = `${Math.max(gutterLeft, Math.min(x, gutterRight - control.offsetWidth))}px`;
        control.style.top = `${Math.max(top, Math.min(y, bottom - control.offsetHeight))}px`;
      };
      if (nested) {
        // Keep the controls together, centered on the visible part of the selection.
        toolbar.style.maxWidth = `${gutterRight - gutterLeft}px`;
        const width = toolbar.offsetWidth;
        const height = toolbar.offsetHeight;
        const center = (Math.max(visibleLeft, rect.left) + Math.min(visibleRight, rect.right)) / 2;
        const x = Math.max(gutterLeft, Math.min(center - width / 2, gutterRight - width));
        const above = rect.top - gap - height;
        const below = rect.bottom + gap;
        const fitsBelow = below + height <= bottom;
        // Prefer the side with room for the toolbar without covering a sibling.
        const siblings = Array.from(anchor.parentElement?.children ?? [])
          .filter(node => node !== anchor && node.hasAttribute("data-canvas-block-id"))
          .map(node => node.getBoundingClientRect())
          .filter(box => box.left < x + width && box.right > x);
        const overlaps = (y: number) => siblings.some(box => box.top < y + height && box.bottom > y);
        const useBelow = rect.top - height < top
          ? fitsBelow || bottom - rect.bottom > rect.top - top
          : fitsBelow && (above < top || overlaps(above)) && !overlaps(below);
        place(toolbar, x, useBelow ? below : above);
        return;
      }
      place(grip, rect.left - gap - grip.offsetWidth, (Math.max(visibleTop, rect.top) + Math.min(visibleBottom, rect.bottom) - grip.offsetHeight) / 2);
      place(rail, rect.right + gap, Math.max(rect.top, visibleTop));
      place(label, Math.max(visibleLeft, rect.left) + 2, Math.max(visibleTop, rect.top) - label.offsetHeight - 1);
    };
    const track = () => {
      frame = 0;
      position();
      if (anchorRef.current?.getAnimations().some(animation => animation.playState === "running")) schedule();
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(track); };
    const observe = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      position();
      observer = new ResizeObserver(schedule);
      observer.observe(anchor);
      for (let parent = anchor.parentElement; parent; parent = parent.parentElement) {
        observer.observe(parent);
        if (parent.hasAttribute("data-canvas-scroll")) break;
      }
      if (nested) observer.observe(toolbar);
      observer.observe(grip);
      observer.observe(rail);
      observer.observe(label);
      window.addEventListener("resize", schedule);
      window.addEventListener("scroll", schedule, true);
      schedule();
    };
    // A newly selected block can attach its enclosing ref after this child effect runs.
    if (anchorRef.current) observe();
    else frame = requestAnimationFrame(() => { frame = 0; observe(); });
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
    };
  }, [anchorRef, element, layoutKey, nested]);

  if (typeof document === "undefined") return null;
  const buttonClass = "size-8 inline-flex shrink-0 items-center justify-center rounded-md enabled:hover:bg-accent-soft disabled:opacity-35 pointer-coarse:size-11";
  return createPortal(
    <div key={nested ? "nested" : "root"} data-editor-controls data-builder-cursors ref={toolbarRef} role="toolbar" aria-label={`${getBlockLabel(element.type)} actions`}
      style={{ visibility: "hidden" }}
      className={`builder-ui fixed z-(--layer-selection) select-none text-xs text-foreground ${nested
        ? "flex w-max flex-wrap items-center justify-center gap-0.5 rounded-lg border border-panel-border bg-panel p-0.5 shadow-md"
        : "pointer-events-none inset-0"}`}
      onClick={event => event.stopPropagation()} onPointerDown={event => event.stopPropagation()}>
      <span ref={labelRef} className={`pointer-events-auto flex items-center gap-1 px-1.5 text-[11px] leading-3 font-semibold ${nested ? "" : "absolute rounded border border-panel-border bg-panel"}`} title={`Outside space: ${marginDisplay}. Inside space: ${paddingDisplay}.`}>
        <BlockIcon type={element.type} size={14} className="shrink-0" />
        {getBlockLabel(element.type)}
      </span>
      <button ref={gripRef} type="button" data-builder-cursor="grab" {...dragHandleProps} className={`${buttonClass} pointer-events-auto text-text-muted ${nested ? "order-first" : "absolute border border-panel-border bg-panel shadow-sm"}`}>
        <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="currentColor">{[8,16].flatMap(x => [5,12,19].map(y => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />))}</svg>
      </button>
      <div ref={railRef} className={nested ? "contents" : "pointer-events-auto absolute flex flex-col items-center gap-0.5 rounded-lg border border-panel-border bg-panel p-0.5 shadow-sm"}>
        <div role="group" aria-label="Reorder block" className={`flex items-center rounded-md bg-accent-soft/55 ${nested ? "" : "flex-col"}`}>
          <button type="button" className={buttonClass} title="Move up" aria-label="Move block up" disabled={siblingIndex <= 0} onClick={() => onMoveElement(element.id, "up")}>
            <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 14 6-6 6 6" /></svg>
          </button>
          <button type="button" className={buttonClass} title="Move down" aria-label="Move block down" disabled={siblingIndex < 0 || siblingIndex === siblings.length - 1} onClick={() => onMoveElement(element.id, "down")}>
            <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 10 6 6 6-6" /></svg>
          </button>
        </div>
        <span className={nested ? "h-5 border-l border-panel-border" : "w-5 border-t border-panel-border"} aria-hidden="true" />
        <button type="button" className={buttonClass} title="Duplicate" aria-label="Duplicate block" onClick={() => onDuplicateElement(element.id)}>
          <svg aria-hidden="true" className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="8" y="8" width="13" height="13" rx="2" /><path d="M16 8V3H3v13h5" /></svg>
        </button>
        <button type="button" className={`${buttonClass} text-red-700 hover:bg-red-500/10 dark:text-red-300`} title="Delete" aria-label="Delete block"
          onClick={() => { onDeleteElement(element.id); setSelectedElementId(null); }}>
          <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M9 6V4h6v2M5 6l1 14h12l1-14M10 10v6M14 10v6" /></svg>
        </button>
      </div>
    </div>, document.body
  );
}
