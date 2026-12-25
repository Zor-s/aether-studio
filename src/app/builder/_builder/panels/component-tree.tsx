"use client";

import type { CanvasElement } from "@/types/builder";
import { indexChildren, getDescendantIds } from "../state/tree-utils";
import type { CanvasDropPlacement } from "../state/drag-utils";
import LayerTreeNode from "./layer-tree-node";

export interface ComponentTreeProps {
  onReorder?: (id: string, target: string, placement: CanvasDropPlacement) => void;
  canvasElements: CanvasElement[];
  selectedElementId: string | null;
  onSelectElement: (id: string) => void;
  onRenameElement: (id: string, name: string) => void;
  onDuplicateElement: (id: string) => void;
  onDeleteElement: (id: string) => void;
  onMoveElement: (id: string, direction: "up" | "down") => void;
}

export default function ComponentTree(props: ComponentTreeProps) {
  const { canvasElements, selectedElementId, onReorder } = props;
  const children = indexChildren(canvasElements);
  const ordered: { element: CanvasElement; depth: number }[] = [];
  function collect(parentId?: string, depth = 0) {
    for (const element of children.get(parentId) ?? []) {
      ordered.push({ element, depth });
      if (element.type === "container") collect(element.id, depth + 1);
    }
  }
  collect();
  const names = new Map(ordered.filter(({ element }) => element.type === "container")
    .map(({ element }, index) => [element.id, element.name || `Container ${index + 1}`]));
  const selected = canvasElements.find(element => element.id === selectedElementId);
  const excluded = selected && getDescendantIds(canvasElements, selected.id);
  const containers = ordered.filter(({ element }) => element.type === "container" && !excluded?.has(element.id));
  return (
    <div>
      {selected && onReorder && containers.length > 0 && (
        <label className="mb-3 flex items-center gap-2 px-2 text-xs text-text-muted">
          Parent
          <select className="min-w-0 flex-1 rounded-lg border border-panel-border bg-background p-2 text-foreground"
            value={selected.parentId ?? ""}
            onChange={event => {
              const destination = event.target.value;
              if (destination) onReorder(selected.id, destination, "inside");
              else {
                const root = children.get(undefined)?.at(-1);
                if (root) onReorder(selected.id, root.id, "after");
              }
            }}>
            <option value="">Page</option>
            {containers.map(({ element }) => (
              <option key={element.id} value={element.id}>{names.get(element.id)}</option>
            ))}
          </select>
        </label>
      )}
      {canvasElements.length > 0 ? (
        <ul role="tree" aria-label="Page blocks" className="flex flex-col gap-1">
          {ordered.map(({ element, depth }) => (
            <LayerTreeNode
              key={element.id}
              depth={depth}
              containerName={names.get(element.id)}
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
          No layers yet
        </div>
      )}
    </div>
  );
}
