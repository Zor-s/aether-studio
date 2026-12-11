"use client";

import React from "react";
import HistoryActionIcon from "@/components/icons/history-action-icon";
import HistoryMenu from "./history-menu";
import { CanvasElement } from "@/types/builder";

interface HeaderActionButtonsProps {
  onUndo: () => void;
  onRedo: () => void;
  undoDisabled: boolean;
  redoDisabled: boolean;
  historyStartLabel?: string;
  historyIndex: number;
  historyLength: number;
  historyList: CanvasElement[][];
  onJumpToHistoryStep: (index: number) => void;
  theme: "light" | "dark";
  onThemeToggle: () => void;
}

type HistoryControlsProps = Pick<HeaderActionButtonsProps,
  "onUndo" | "onRedo" | "undoDisabled" | "redoDisabled" | "historyStartLabel" |
  "historyIndex" | "historyLength" | "historyList" | "onJumpToHistoryStep">;

export function HeaderHistoryControls({
  onUndo, onRedo, undoDisabled, redoDisabled, historyStartLabel, historyIndex,
  historyLength, historyList, onJumpToHistoryStep,
}: HistoryControlsProps) {
  return (
    <div role="group" aria-label="Editing history" className="flex shrink-0 items-center gap-1">
      <button
        type="button"
        onClick={onUndo}
        disabled={undoDisabled}
        className={`hidden sm:flex w-9 h-9 items-center justify-center rounded-lg border border-transparent text-text-muted hover:border-panel-border hover:bg-accent-soft hover:text-foreground transition-colors duration-200 ${
          undoDisabled ? "opacity-40 cursor-not-allowed hover:bg-transparent hover:border-transparent" : "cursor-pointer"
        }`}
        title="Undo Action (⌘Z / Ctrl+Z)"
      >
        <HistoryActionIcon direction="undo" />
      </button>

      <button
        type="button"
        onClick={onRedo}
        disabled={redoDisabled}
        className={`hidden sm:flex w-9 h-9 items-center justify-center rounded-lg border border-transparent text-text-muted hover:border-panel-border hover:bg-accent-soft hover:text-foreground transition-colors duration-200 ${
          redoDisabled ? "opacity-40 cursor-not-allowed hover:bg-transparent hover:border-transparent" : "cursor-pointer"
        }`}
        title="Redo Action (⌘Y / Ctrl+Y)"
      >
        <HistoryActionIcon direction="redo" />
      </button>

      <HistoryMenu
        historyStartLabel={historyStartLabel}
        historyIndex={historyIndex}
        historyLength={historyLength}
        historyList={historyList}
        onJumpToHistoryStep={onJumpToHistoryStep}
      />
    </div>
  );
}

export default function ThemeToggle({ theme, onThemeToggle }: Pick<HeaderActionButtonsProps, "theme" | "onThemeToggle">) {
  return (
    <button
      type="button"
      onClick={onThemeToggle}
      className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-lg border border-panel-border bg-panel text-text-muted hover:bg-accent-soft hover:text-foreground transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-primary cursor-pointer shrink-0"
      aria-label={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
      title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
    >
      {theme === "light" ? (
        <svg
          className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-text-muted transition-transform duration-300 hover:rotate-45"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
          />
        </svg>
      ) : (
        <svg
          className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-text-muted transition-transform duration-300 hover:rotate-90"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z"
          />
        </svg>
      )}
    </button>
  );
}
