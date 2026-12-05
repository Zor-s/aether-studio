"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

interface AnchoredPopupProps {
  anchor: HTMLButtonElement;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  width?: number;
  maxHeight: number;
}

/** Mount outside scrolling panels while staying inside a modal drawer's focus scope. */
export default function AnchoredPopup({
  anchor, onClose, children, className = "", width, maxHeight,
}: AnchoredPopupProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useLayoutEffect(() => { closeRef.current = onClose; }, [onClose]);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const drawer = anchor.closest("[data-builder-drawer]");
    let frame = 0;

    const position = () => {
      const rect = anchor.getBoundingClientRect();
      if (anchor.closest("[inert]") || !anchor.getClientRects().length) {
        closeRef.current();
        return false;
      }

      // If the trigger scrolls out of its panel, dismiss its detached popup.
      for (let parent = anchor.parentElement; parent; parent = parent.parentElement) {
        const style = getComputedStyle(parent);
        if (!/(auto|scroll|hidden|clip)/.test(style.overflowY)) continue;
        const bounds = parent.getBoundingClientRect();
        if (rect.bottom <= bounds.top || rect.top >= bounds.bottom) {
          closeRef.current();
          return false;
        }
      }

      const gutter = 8;
      const gap = 4;
      const layoutHeight = document.documentElement.clientHeight;
      const viewport = window.visualViewport;
      const viewportLeft = viewport?.offsetLeft ?? 0;
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportWidth = viewport?.width ?? document.documentElement.clientWidth;
      const viewportRight = viewportLeft + viewportWidth;
      const viewportBottom = viewportTop + (viewport?.height ?? layoutHeight);
      if (rect.bottom <= viewportTop || rect.top >= viewportBottom ||
          rect.right <= viewportLeft || rect.left >= viewportRight) {
        closeRef.current();
        return false;
      }
      const panelWidth = Math.min(width ?? rect.width, Math.max(1, viewportWidth - gutter * 2));
      const below = viewportBottom - rect.bottom - gap - gutter;
      const above = rect.top - viewportTop - gap - gutter;
      const preferredHeight = Math.min(maxHeight, panel.scrollHeight);
      const downward = below >= preferredHeight || below >= above;
      const available = Math.max(1, downward ? below : above);

      panel.style.width = `${panelWidth}px`;
      panel.style.maxHeight = `${Math.min(available, maxHeight)}px`;
      panel.style.left = `${Math.max(viewportLeft + gutter, Math.min(rect.left, viewportRight - panelWidth - gutter))}px`;
      panel.style.top = downward ? `${Math.max(viewportTop + gutter, rect.bottom + gap)}px` : "auto";
      panel.style.bottom = downward ? "auto" : `${layoutHeight - rect.top + gap}px`;
      panel.style.visibility = "visible";
      return true;
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(position);
    };
    const outside = (event: Event) => {
      const target = event.target;
      if (target instanceof Node && !panel.contains(target) && !anchor.contains(target)) {
        closeRef.current();
      }
    };
    const closeWithFocus = () => {
      anchor.focus({ preventScroll: true });
      closeRef.current();
    };
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeWithFocus();
      } else if (event.key === "Tab") {
        const controls = Array.from(panel.querySelectorAll<HTMLElement>(
          "button:not(:disabled), input:not(:disabled), select:not(:disabled), [href], [tabindex='0']"
        )).filter((control) => control.getClientRects().length);
        const edge = event.shiftKey ? controls[0] : controls.at(-1);
        if (!edge || document.activeElement === edge || (event.shiftKey && document.activeElement === panel)) {
          // Continue normal Tab navigation from the trigger's original position.
          closeWithFocus();
        }
      }
    };

    if (!position()) return;
    (panel.querySelector<HTMLElement>("[data-popup-initial-focus]") ?? panel.querySelector("input") ?? panel)
      .focus({ preventScroll: true });
    const resize = new ResizeObserver(schedule);
    resize.observe(anchor);
    const drawerObserver = new MutationObserver(schedule);
    if (drawer) drawerObserver.observe(drawer, { attributes: true, attributeFilter: ["inert"] });
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", keyboard, true);
    window.visualViewport?.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("scroll", schedule);
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    drawer?.addEventListener("transitionend", schedule);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      drawerObserver.disconnect();
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", keyboard, true);
      window.visualViewport?.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
      drawer?.removeEventListener("transitionend", schedule);
    };
  }, [anchor, width, maxHeight]);

  if (typeof document === "undefined") return null;
  const host = anchor.closest("[data-builder-drawer]") ?? document.body;
  return createPortal(
    <div ref={panelRef} tabIndex={-1} data-editor-controls data-builder-popup data-builder-cursors
      style={{ position: "fixed", visibility: "hidden" }}
      className={`builder-ui z-(--layer-popup) overflow-y-auto overscroll-contain custom-scrollbar bg-panel border border-panel-border rounded-lg shadow-xl outline-none ${className}`}>
      {children}
    </div>,
    host
  );
}
