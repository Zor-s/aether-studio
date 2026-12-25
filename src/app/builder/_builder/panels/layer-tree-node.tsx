"use client";

import BlockIcon from "@/components/icons/block-icon";
import { useState } from "react";
import type { CanvasElement } from "@/types/builder";
import type { ComponentTreeProps } from "./component-tree";
import { getBlockLabel } from "../state/builder-labels";

interface ComponentTreeNodeProps extends Omit<ComponentTreeProps, "canvasElements"> {
  containerName?: string;
  depth: number;
  element: CanvasElement;
}

function getNodeName(element: CanvasElement) {
  if (element.name?.trim()) return element.name.trim();
  if (element.content?.trim()) return element.content.trim().slice(0, 32);
  return getBlockLabel(element.type);
}

export default function LayerTreeNode({
  containerName, depth, element,
  selectedElementId,
  onSelectElement,
  onRenameElement,
  onDuplicateElement,
  onMoveElement,
  onDeleteElement,
}: ComponentTreeNodeProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const isSelected = selectedElementId === element.id;
  const nodeName = containerName || getNodeName(element);
  const beginRename = () => {
    setNameDraft(nodeName);
    setIsRenaming(true);
  };

  const saveRename = () => {
    const trimmedName = nameDraft.trim();
    if (trimmedName && trimmedName !== nodeName) {
      onRenameElement(element.id, trimmedName);
    }
    setIsRenaming(false);
  };

  return (
    <li role="none" className="relative">
      <div
        role="treeitem"
        aria-selected={isSelected}
        aria-level={depth + 1}
        tabIndex={0}
        onClick={() => onSelectElement(element.id)}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "Delete" || event.key === "Backspace") {
            event.preventDefault();
            event.stopPropagation();
            onDeleteElement(element.id);
            return;
          }
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onSelectElement(element.id);
          }
        }}
        className={`group cursor-pointer rounded-lg pr-1 text-xs transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-primary ${
          isSelected
            ? "bg-accent-highlight text-foreground"
            : "text-text-muted hover:bg-accent-soft hover:text-foreground"
        }`}
        style={{ paddingLeft: 6 + Math.min(depth, 6) * 12 }}
      >
        <div className="flex h-9 items-center gap-xs">
        {depth > 0 && <span className="h-3 w-2 shrink-0 -translate-y-1 border-b border-l border-text-muted" aria-hidden="true" />}
        <BlockIcon type={element.type} size={16} className="shrink-0" />

        {isRenaming ? (
          <input
            autoFocus
            value={nameDraft}
            onClick={(event) => event.stopPropagation()}
            onChange={(event) => setNameDraft(event.target.value)}
            onBlur={saveRename}
            onKeyDown={(event) => {
              event.stopPropagation();
              if (event.key === "Enter") {
                event.preventDefault();
                saveRename();
              }
              if (event.key === "Escape") setIsRenaming(false);
            }}
            className="min-w-0 flex-1 h-6 rounded border border-accent-primary bg-panel px-xs text-xs text-foreground focus:outline-none"
            aria-label={`Rename ${nodeName}`}
          />
        ) : (
          <span className="min-w-0 flex-1 truncate font-medium" title={nodeName}>{nodeName}</span>
        )}

        {!isRenaming && (
          <button type="button" onClick={(event) => { event.stopPropagation(); onDeleteElement(element.id); }}
            className="flex size-8 shrink-0 items-center justify-center rounded-md text-text-muted hover:bg-red-500/10 hover:text-red-500 focus-visible:text-red-500"
            aria-label={`Delete ${nodeName}`} title={`Delete ${nodeName}`}>
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V4h6v2M5 6l1 14h12l1-14M10 10v6M14 10v6" /></svg>
          </button>
        )}
        </div>
        {!isRenaming && isSelected && (
          <div className="flex items-center justify-end gap-xs pb-xs" role="group" aria-label={`Actions for ${nodeName}`}>
            <button type="button" onClick={(event) => { event.stopPropagation(); beginRename(); }} className="w-6 h-6 flex items-center justify-center rounded hover:bg-panel" aria-label={`Rename ${nodeName}`} title="Rename">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m16.862 4.487 2.651 2.651M7.5 18.75l-4.25.75.75-4.25L14.513 4.737a1.875 1.875 0 0 1 2.651 2.651L7.5 18.75Z" /></svg>
            </button>
            <button type="button" onClick={(event) => { event.stopPropagation(); onDuplicateElement(element.id); }} className="w-6 h-6 flex items-center justify-center rounded hover:bg-panel" aria-label={`Duplicate ${nodeName}`} title="Duplicate">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                <rect x="9" y="9" width="11" height="11" rx="2" ry="2" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
              </svg>
            </button>
            <button type="button" onClick={(event) => { event.stopPropagation(); onMoveElement(element.id, "up"); }} className="w-6 h-6 flex items-center justify-center rounded hover:bg-panel" aria-label={`Move ${nodeName} up`} title="Move up">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="m5 15 7-7 7 7" /></svg>
            </button>
            <button type="button" onClick={(event) => { event.stopPropagation(); onMoveElement(element.id, "down"); }} className="w-6 h-6 flex items-center justify-center rounded hover:bg-panel" aria-label={`Move ${nodeName} down`} title="Move down">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="m19 9-7 7-7-7" /></svg>
            </button>
          </div>
        )}
      </div>

    </li>
  );
}
