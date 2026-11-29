"use client";

import React from "react";

interface HeaderViewportControlsProps {
  activeDevice: "desktop" | "tablet" | "mobile";
  setActiveDevice: (device: "desktop" | "tablet" | "mobile") => void;
}

export default function HeaderViewportControls({
  activeDevice,
  setActiveDevice,
}: HeaderViewportControlsProps) {
  return (
    <div role="group" aria-label="Page viewport" className="flex items-center bg-background border border-panel-border rounded-lg p-[2px] sm:p-[3px] shadow-none">
      <button
        type="button"
        aria-pressed={activeDevice === "desktop"}
        onClick={() => setActiveDevice("desktop")}
        className={`px-1.5 sm:px-sm py-1 sm:py-xs rounded-md flex items-center gap-xs text-xs font-medium transition-all duration-200 cursor-pointer ${
          activeDevice === "desktop"
            ? "bg-panel text-accent-primary shadow-sm"
            : "text-text-muted hover:text-foreground"
        }`}
        aria-label="Desktop"
        title="Desktop preview"
      >
        <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
        <span className="hidden lg:inline">Desktop</span>
      </button>
      <button
        type="button"
        aria-pressed={activeDevice === "tablet"}
        onClick={() => setActiveDevice("tablet")}
        className={`px-1.5 sm:px-sm py-1 sm:py-xs rounded-md flex items-center gap-xs text-xs font-medium transition-all duration-200 cursor-pointer ${
          activeDevice === "tablet"
            ? "bg-panel text-accent-primary shadow-sm"
            : "text-text-muted hover:text-foreground"
        }`}
        aria-label="Tablet"
        title="Tablet preview"
      >
        <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 18h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
          />
        </svg>
        <span className="hidden lg:inline">Tablet</span>
      </button>
      <button
        type="button"
        aria-pressed={activeDevice === "mobile"}
        onClick={() => setActiveDevice("mobile")}
        className={`px-1.5 sm:px-sm py-1 sm:py-xs rounded-md flex items-center gap-xs text-xs font-medium transition-all duration-200 cursor-pointer ${
          activeDevice === "mobile"
            ? "bg-panel text-accent-primary shadow-sm"
            : "text-text-muted hover:text-foreground"
        }`}
        aria-label="Phone"
        title="Phone preview"
      >
        <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
          />
        </svg>
        <span className="hidden lg:inline">Phone</span>
      </button>
    </div>
  );
}
