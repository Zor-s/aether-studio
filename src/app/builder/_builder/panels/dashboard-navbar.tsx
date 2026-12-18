"use client";

import React, { useEffect, useRef } from "react";
import sidebarStyles from "@/components/sidebar.module.css";

interface DashboardNavbarProps {
  isOpen: boolean;
  onClose: () => void;
  shouldRestoreFocus: () => boolean;
  children: React.ReactNode;
}

export default function DashboardNavbar({ isOpen, onClose, shouldRestoreFocus, children }: DashboardNavbarProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const wide = window.matchMedia("(min-width: 64rem)");
    if (wide.matches) { onClose(); return; }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });

    const closeOnWide = () => { if (wide.matches) onClose(); };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) onClose();
    };
    wide.addEventListener("change", closeOnWide);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      wide.removeEventListener("change", closeOnWide);
      window.removeEventListener("keydown", closeOnEscape);
      if (shouldRestoreFocus()) {
        const trigger = document.querySelector<HTMLButtonElement>('[aria-controls="builder-tools-drawer"]');
        if (trigger?.getClientRects().length) trigger.focus({ preventScroll: true });
      }
    };
  }, [isOpen, onClose, shouldRestoreFocus]);

  return (
    <>
      {/* Dark backdrop overlay */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/55 z-(--layer-drawer-backdrop) transition-opacity duration-250 lg:hidden ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Slide-over panel drawer */}
      <div
        ref={drawerRef}
        id="builder-tools-drawer"
        onKeyDown={event => {
          if (event.key !== "Tab" || event.defaultPrevented) return;
          // A collapsed section can still report layout rectangles for hidden controls.
          const controls = Array.from(drawerRef.current?.querySelectorAll<HTMLElement>(
            "a[href], summary, button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex='0']",
          ) ?? []).filter(control => control.tabIndex >= 0 && (control.checkVisibility?.() ?? control.getClientRects().length));
          const edge = event.shiftKey ? controls[0] : controls.at(-1);
          if (edge && edge === document.activeElement) {
            event.preventDefault();
            (event.shiftKey ? controls.at(-1) : controls[0])?.focus();
          }
        }}
        data-builder-drawer
        role="dialog"
        aria-label="Editing tools"
        aria-modal={isOpen || undefined}
        inert={!isOpen}
        className={`fixed inset-y-0 z-(--layer-drawer) flex w-[min(var(--drawer-width),85vw)] flex-col border-r border-panel-border bg-panel shadow-xl transition-[left] duration-250 ease-in-out [--drawer-width:288px] sm:[--drawer-width:320px] lg:hidden ${
          isOpen ? "left-0" : "left-[max(calc(-1*var(--drawer-width)),-85vw)]"
        }`}
      >
        {/* Drawer Close button header */}
        <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-panel-border px-4">
          <h2 className={sidebarStyles.title}>Editing tools</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-text-muted transition-colors hover:bg-accent-soft hover:text-foreground"
            aria-label="Close editing tools"
          >
            <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {children}
        </div>
      </div>
    </>
  );
}
