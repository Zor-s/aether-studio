"use client";

import React, { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getHistoryActionLabel } from "../state/history-label";
export { getHistoryActionLabel } from "../state/history-label";
import { CanvasElement } from "@/types/builder";


interface HistoryMenuProps {
  historyStartLabel?: string;
  historyIndex: number;
  historyLength: number;
  historyList: CanvasElement[][];
  onJumpToHistoryStep: (index: number) => void;
}

export default function HistoryMenu({ historyStartLabel, historyIndex, historyLength, historyList, onJumpToHistoryStep }: HistoryMenuProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const labels = useMemo(() => open
    ? historyList.map((snapshot, index) => getHistoryActionLabel(historyList[index - 1], snapshot, index === 0 ? historyStartLabel : undefined))
    : [], [open, historyList, historyStartLabel]);
  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    const menu = menuRef.current;
    const trigger = triggerRef.current;
    if (!menu || !trigger) return;
    const position = () => {
      const anchor = trigger.getBoundingClientRect();
      if (!trigger.getClientRects().length || anchor.bottom < 0 || anchor.top > window.innerHeight) {
        close(false);
        return;
      }
      const gutter = 8;
      const width = Math.max(1, Math.min(280, window.innerWidth - gutter * 2));
      const below = Math.max(0, window.innerHeight - anchor.bottom - gutter * 2);
      const above = Math.max(0, anchor.top - gutter * 2);
      const placeBelow = below >= Math.min(320, menu.scrollHeight) || below >= above;
      const available = placeBelow ? below : above;
      menu.style.width = `${width}px`;
      menu.style.maxHeight = `${Math.max(1, Math.min(320, available))}px`;
      menu.style.left = `${Math.max(gutter, Math.min(anchor.right - width, window.innerWidth - width - gutter))}px`;
      const height = menu.getBoundingClientRect().height;
      menu.style.top = `${Math.max(gutter, Math.min(placeBelow ? anchor.bottom + gutter : anchor.top - height - gutter, window.innerHeight - height - gutter))}px`;
      menu.style.visibility = "visible";
    };
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menu.contains(target) && !trigger.contains(target)) close(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close(true);
      }
    };
    position();
    const items = menu.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]');
    const selected = items[Math.max(0, Math.min(historyIndex, items.length - 1))];
    (selected || menu).focus({ preventScroll: true });
    selected?.scrollIntoView({ block: "nearest" });
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [open, historyIndex, close]);

  return (
    <div className="shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className="flex items-center gap-xs text-xs font-bold text-text-muted hover:text-accent-primary transition-colors bg-background/50 hover:bg-background border border-panel-border rounded-lg px-sm py-xs cursor-pointer"
        title="Recent changes · up to 10 states saved after refresh"
      >
        <span>History<span className="hidden sm:inline"> ({historyIndex + 1}/{Math.max(historyLength, 1)})</span></span>
        <svg className={`w-3 h-3 transition-transform ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && createPortal(
        <div
          ref={menuRef}
          id={menuId}
          data-builder-cursors
          role="menu"
          aria-label="Recent changes"
          tabIndex={-1}
          style={{ position: "fixed", visibility: "hidden" }}
          className="builder-ui z-(--layer-popup) bg-panel border border-panel-border rounded-xl shadow-xl flex flex-col overflow-hidden"
          onBlur={(event) => {
            const next = event.relatedTarget as Node | null;
            if (next && !event.currentTarget.contains(next) && !triggerRef.current?.contains(next)) close(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Tab") {
              close(true);
              return;
            }
            const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]'));
            if (!items.length) return;
            const active = items.indexOf(document.activeElement as HTMLButtonElement);
            let next: number;
            if (event.key === "ArrowDown") next = (active + 1) % items.length;
            else if (event.key === "ArrowUp") next = (active - 1 + items.length) % items.length;
            else if (event.key === "Home") next = 0;
            else if (event.key === "End") next = items.length - 1;
            else return;
            event.preventDefault();
            items[next].focus();
          }}
        >
          <div className="px-sm py-sm border-b border-panel-border text-xs font-semibold text-foreground shrink-0">Recent changes</div>
          <div className="min-h-0 overflow-y-auto custom-scrollbar p-xs flex flex-col gap-xs">
            {labels.map((label, index) => (
              <button
                key={index}
                type="button"
                role="menuitemradio"
                title={index === 0 && label === "Saved draft" ? "Loaded saved work. This is the earliest available state." : undefined}
                aria-checked={index === historyIndex}
                tabIndex={index === historyIndex ? 0 : -1}
                onClick={() => { onJumpToHistoryStep(index); close(true); }}
                className={`w-full shrink-0 text-left px-sm py-sm rounded-lg text-xs flex items-center justify-between gap-sm ${index === historyIndex ? "bg-accent-primary/10 text-accent-primary font-semibold" : "text-foreground hover:bg-accent-soft"}`}
              >
                <span className="truncate">{label}</span><span className="text-text-muted shrink-0">{index + 1}</span>
              </button>
            ))}
            {!labels.length && <p className="px-sm py-sm text-xs text-text-muted">No changes yet</p>}
          </div>
        </div>, document.body
      )}
    </div>
  );
}
