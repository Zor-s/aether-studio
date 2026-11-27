import React from "react";
import Link from "next/link";
import DirectionArrow from "@/components/icons/direction-arrow";
import { CanvasElement } from "@/types/builder";
import HeaderViewportControls from "./header-viewport-controls";
import HeaderActionButtons, { HeaderHistoryControls } from "./header-action-buttons";

interface HeaderProps {
  activeDevice: "desktop" | "tablet" | "mobile";
  setActiveDevice: (device: "desktop" | "tablet" | "mobile") => void;
  previewMode: boolean;
  setPreviewMode: (mode: boolean) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  undoDisabled?: boolean;
  redoDisabled?: boolean;
  onPublish?: () => void;
  onMenuToggle?: () => void;
  toolsOpen: boolean;
  pageTitle: string;
  historyStartLabel?: string;
  historyIndex?: number;
  historyLength?: number;
  historyList?: CanvasElement[][];
  onJumpToHistoryStep?: (index: number) => void;
  theme: "light" | "dark";
  onThemeToggle: () => void;
}

export default function Header({
  activeDevice,
  setActiveDevice,
  previewMode,
  setPreviewMode,
  onUndo = () => {},
  onRedo = () => {},
  undoDisabled = false,
  redoDisabled = false,
  onPublish = () => {},
  onMenuToggle = () => {},
  toolsOpen,
  pageTitle,
  historyStartLabel,
  historyIndex = 0,
  historyLength = 1,
  historyList = [],
  onJumpToHistoryStep = () => {},
  theme,
  onThemeToggle,
}: HeaderProps) {
  return (
    <header className="builder-ui z-(--layer-chrome) grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-b border-panel-border bg-panel px-2 pt-1.5 text-foreground select-none sm:px-3 lg:min-h-header-h lg:grid-cols-[minmax(0,1fr)_auto_auto_auto] lg:gap-x-3 lg:py-1.5">
      <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-2">
        <Link href="/dashboard/projects" aria-label="Back to projects"
          className="flex min-h-9 lg:min-h-9.5 shrink-0 items-center gap-1.5 rounded-lg border border-panel-border px-2 text-xs font-semibold hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-accent-primary"
        >
          <DirectionArrow direction="left" />
          Projects
        </Link>
        {previewMode && (
          <h1 title={pageTitle} className="min-w-0 truncate border-l border-panel-border pl-2 text-xs font-semibold sm:text-sm">
            {pageTitle}
          </h1>
        )}
      </div>

      <div className="col-span-2 row-start-2 mt-1.5 flex min-h-10 flex-wrap items-center justify-between gap-1.5 border-t border-panel-border pb-1 lg:contents">
        {!previewMode && (
          <button
            type="button"
            aria-expanded={toolsOpen}
            aria-controls="builder-tools-drawer"
            onClick={onMenuToggle}
            className="flex min-h-8 items-center gap-1.5 rounded-md px-1.5 text-xs font-semibold text-text-muted hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-accent-primary lg:hidden"
          >
            <span aria-hidden="true" className="text-base leading-none">☰</span>
            Tools
          </button>
        )}
        <div className="lg:col-start-2 lg:row-start-1">
          <HeaderViewportControls activeDevice={activeDevice} setActiveDevice={setActiveDevice} />
        </div>
        {!previewMode && (
          <div className="lg:col-start-3 lg:row-start-1">
            <HeaderHistoryControls
              onUndo={onUndo}
              onRedo={onRedo}
              undoDisabled={undoDisabled}
              redoDisabled={redoDisabled}
              historyStartLabel={historyStartLabel}
              historyIndex={historyIndex}
              historyLength={historyLength}
              historyList={historyList}
              onJumpToHistoryStep={onJumpToHistoryStep}
            />
          </div>
        )}
      </div>

      <div className="col-start-2 row-start-1 lg:col-start-4">
        <HeaderActionButtons
          previewMode={previewMode}
          setPreviewMode={setPreviewMode}
          onPublish={onPublish}
          theme={theme}
          onThemeToggle={onThemeToggle}
        />
      </div>
    </header>
  );
}
