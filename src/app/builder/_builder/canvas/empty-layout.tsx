"use client";

import { useState } from "react";
import BlockIcon from "@/components/icons/block-icon";
import { BUILDER_BLOCKS, type BuilderBlockType } from "../state/element-factory";

export default function EmptyLayout({ onAddBlock }: { onAddBlock: (type: BuilderBlockType) => void }) {
  const [open, setOpen] = useState(false);

  // Let the canvas own empty space, including gaps inside the expanded picker.
  return (
    <div data-editor-controls className="pointer-events-none col-span-full flex w-full min-w-0 flex-col items-center gap-sm rounded-xl bg-panel/70 p-md text-foreground"
      onClick={event => event.stopPropagation()} onPointerDown={event => event.stopPropagation()}>
      <button type="button" className="pointer-events-auto flex items-center gap-xs rounded-lg border border-panel-border bg-panel px-sm py-sm text-xs font-medium hover:bg-accent-soft"
        aria-expanded={open}
        onClick={() => setOpen(value => !value)}>
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        Add block
      </button>
      {open && (
        <div role="group" aria-label="Block types" className="grid w-full max-w-64 grid-cols-[repeat(auto-fit,minmax(min(100%,7rem),1fr))] gap-xs">
          {BUILDER_BLOCKS.map(({ type, label }) => (
            <button key={type} type="button" className="pointer-events-auto flex min-w-0 flex-wrap items-center gap-sm rounded-lg bg-background p-sm text-xs hover:bg-accent-soft"
              onClick={() => { setOpen(false); onAddBlock(type); }}>
              <BlockIcon type={type} size={16} className="shrink-0 text-accent-primary" />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
