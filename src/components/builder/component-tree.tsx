"use client";

import type { CanvasElement } from "@/types/builder";
import LayerTreeNode from "./layer-tree-node";

export interface ComponentTreeProps {
  canvasElements: CanvasElement[];
  selectedElementId: string | null;
  onSelectElement: (id: string) => void;
  onRenameElement: (id: string, name: string) => void;
  onDuplicateElement: (id: string) => void;
  onDeleteElement: (id: string) => void;
  onMoveElement: (id: string, direction: "up" | "down") => void;
}

export default function ComponentTree(props: ComponentTreeProps) {
  const { canvasElements } = props;
  return (
    <div>
      {canvasElements.length > 0 ? (
        <ul role="tree" aria-label="Page blocks" className="flex flex-col gap-1">
          {canvasElements.map((element) => (
            <LayerTreeNode
              key={element.id}
              element={element}
              selectedElementId={props.selectedElementId}
              onSelectElement={props.onSelectElement}
              onRenameElement={props.onRenameElement}
              onDuplicateElement={props.onDuplicateElement}
              onMoveElement={props.onMoveElement}
              onDeleteElement={props.onDeleteElement}
            />
          ))}
        </ul>
      ) : (
        <div className="rounded-xl border border-dashed border-panel-border px-3 py-5 text-center text-xs text-text-muted">
          Add a block to see it here.
        </div>
      )}
    </div>
  );
}
