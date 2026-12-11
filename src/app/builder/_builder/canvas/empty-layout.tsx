"use client";

import { useState } from "react";
import BlockIcon from "@/components/icons/block-icon";
import { BUILDER_BLOCKS, type BuilderBlockType } from "../state/element-factory";

export default function EmptyLayout({ onAddBlock }: { onAddBlock: (type: BuilderBlockType) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <div data-editor-controls className="col-span-full flex w-full min-w-0 flex-col items-center gap-sm rounded-xl bg-panel/70 p-md text-foreground"
      onClick={event => event.stopPropagation()} onPointerDown={event => event.stopPropagation()}>
      <span className="text-xs text-text-muted">Your page is empty</span>
      <button type="button" className="flex items-center gap-xs rounded-lg border border-panel-border bg-panel px-sm py-sm text-xs font-medium hover:bg-accent-soft"
        aria-label="Add block to Your page is empty" aria-expanded={open}
        onClick={() => setOpen(value => !value)}>
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        Add block
      </button>
      {open && (
        <div role="group" aria-label="Add content to Your page is empty" className="grid w-full max-w-64 grid-cols-2 gap-xs">
          {BUILDER_BLOCKS.map(({ type, label }) => (
            <button key={type} type="button" className="flex items-center gap-sm rounded-lg bg-background p-sm text-xs hover:bg-accent-soft"
              onClick={() => { setOpen(false); onAddBlock(type); }}>
              <BlockIcon type={type} className="w-4 h-4 shrink-0 text-accent-primary" />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
