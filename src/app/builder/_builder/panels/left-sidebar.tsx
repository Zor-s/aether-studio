"use client";

import React, { useState } from "react";
import ComponentTree from "./component-tree";
import { BUILDER_BLOCKS, type BuilderBlockType } from "../state/element-factory";
import { CanvasElement } from "@/types/builder";
import sidebarStyles from "@/components/sidebar.module.css";

const categories = { all: "All", layout: "Layout", basic: "Content", media: "Media" } as const;

interface LeftSidebarProps {
  onAddBlock: (type: BuilderBlockType) => void;
  canvasElements?: CanvasElement[];
  selectedElementId?: string | null;
  onSelectElement?: (id: string) => void;
  onRenameElement?: (id: string, name: string) => void;
  onDuplicateElement?: (id: string) => void;
  onDeleteElement?: (id: string) => void;
  onMoveElement?: (id: string, direction: "up" | "down") => void;
}

export default function LeftSidebar({
  onAddBlock, canvasElements = [], selectedElementId = null,
  onSelectElement = () => {}, onRenameElement = () => {},
  onDuplicateElement = () => {}, onMoveElement = () => {}, onDeleteElement = () => {},
}: LeftSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<keyof typeof categories>("all");
  const [activePanel, setActivePanel] = useState<"blocks" | "layers">("blocks");
  const query = searchQuery.trim().toLowerCase();
  const visibleBlocks = BUILDER_BLOCKS.filter(({ label, type, category, description, keywords }) =>
    (activeCategory === "all" || activeCategory === category)
    && `${label} ${type} ${description} ${keywords}`.toLowerCase().includes(query));

  return (
    <aside aria-label="Page blocks" className="builder-ui flex min-h-0 w-sidebar-w max-w-full shrink-0 select-none flex-col border-r border-panel-border bg-panel z-(--layer-chrome)">
      <div className={sidebarStyles.header}>
        <div role="group" aria-label="Block tools" className={`${sidebarStyles.switcher} grid-cols-2`}>
          <button type="button" aria-pressed={activePanel === "blocks"} onClick={() => setActivePanel("blocks")}
            className={sidebarStyles.switchButton}>
            <svg aria-hidden="true" className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M12 7v10M7 12h10" /></svg>
            Add blocks
          </button>
          <button type="button" aria-pressed={activePanel === "layers"} onClick={() => setActivePanel("layers")}
            className={sidebarStyles.switchButton}>
            <svg aria-hidden="true" className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5" /></svg>
            Layers
          </button>
        </div>
        {activePanel === "blocks" && (
          <>
            <div className="relative">
              <input type="search" aria-label="Find a block" placeholder="Find a block" value={searchQuery}
                onChange={event => setSearchQuery(event.target.value)}
                className="h-9 lg:h-9.5 w-full rounded-lg border border-panel-border bg-panel pr-3 pl-9 text-sm text-foreground placeholder-text-muted focus:border-accent-primary" />
              <svg aria-hidden="true" className="pointer-events-none absolute top-2.5 left-3 size-4 lg:size-4.5 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="m21 21-6-6" /><circle cx="10" cy="10" r="7" /></svg>
            </div>
            <div className="grid grid-cols-4 gap-1" role="group" aria-label="Block categories">
              {(Object.keys(categories) as (keyof typeof categories)[]).map(category => (
                <button type="button" key={category} aria-pressed={activeCategory === category}
                  onClick={() => setActiveCategory(category)} className={sidebarStyles.switchButton}>
                  {categories[category]}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <div className={`${sidebarStyles.scrollArea} flex-1 px-2 pt-1 pb-4`}>
        {activePanel === "layers" ? (
          <ComponentTree canvasElements={canvasElements} selectedElementId={selectedElementId} onSelectElement={onSelectElement}
            onRenameElement={onRenameElement} onDuplicateElement={onDuplicateElement} onMoveElement={onMoveElement} onDeleteElement={onDeleteElement} />
        ) : visibleBlocks.length ? (
          <div className="grid grid-cols-2 gap-2.5">
            {visibleBlocks.map(({ type, label, description }) => (
              <button key={type} type="button" onClick={() => onAddBlock(type)} aria-label={`Add ${label}`} title={description}
                className="group min-w-0 cursor-pointer rounded-xl border border-panel-border bg-background/60 p-2.5 text-left transition-colors hover:border-accent-primary/60 hover:bg-accent-soft">
                <svg aria-hidden="true" viewBox="0 0 96 54" fill="none" className="w-full text-text-muted group-hover:text-accent-primary">
                  <rect x="1" y="1" width="94" height="52" rx="7" stroke="currentColor" opacity=".22" />
                  {type === "image" ? (
                    <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="25" y="10" width="46" height="34" rx="4" />
                      <circle cx="37" cy="20" r="3" />
                      <path d="m26 38 11-11 8 8 12-14 13 14" />
                    </g>
                  ) : <path d="M14 17h58M14 24h68M14 31h62M14 38h40" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />}
                </svg>
                <div className="mt-sm flex items-center justify-between gap-xs">
                  <span className="min-w-0 text-xs font-medium leading-tight text-foreground">{label}</span>
                  <svg aria-hidden="true" className="size-3.5 shrink-0 text-text-muted group-hover:text-accent-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-md py-xl text-center" role="status">
            <svg aria-hidden="true" className="size-8 text-text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="10" cy="10" r="7" /><path d="m16 16 5 5M7 10h6" /></svg>
            <p className="text-sm text-text-muted">No blocks found</p>
            <button type="button" onClick={() => { setSearchQuery(""); setActiveCategory("all"); }} className="text-sm text-accent-primary hover:underline">Clear filters</button>
          </div>
        )}
      </div>
    </aside>
  );
}
