import type { CanvasElement } from "@/types/builder";
import { getFreePosition } from "@/lib/container-layout";

export type DropPlacement = "before" | "after";
export type DropAxis = "vertical" | "horizontal";

/** Only real siblings may be exchanged; unknown, self and cyclic targets are rejected. */
export function canReorderSiblings(elements: CanvasElement[], sourceId: string, targetId: string): boolean {
  if (sourceId === targetId) return false;
  const byId = new Map(elements.map(element => [element.id, element]));
  if (byId.size !== elements.length) return false;
  const source = byId.get(sourceId), target = byId.get(targetId);
  if (!source || !target || (source.parentId || undefined) !== (target.parentId || undefined)) return false;
  const seen = new Set<string>([targetId]);
  let parentId = target.parentId;
  while (parentId) {
    if (parentId === sourceId || seen.has(parentId)) return false;
    seen.add(parentId);
    parentId = byId.get(parentId)?.parentId;
  }
  return true;
}

export function getDropPlacement(
  rect: { left: number; top: number; width: number; height: number },
  pointer: { x: number; y: number },
  axis: DropAxis = "vertical",
): DropPlacement {
  return axis === "horizontal"
    ? pointer.x < rect.left + rect.width / 2 ? "before" : "after"
    : pointer.y < rect.top + rect.height / 2 ? "before" : "after";
}

/** Explicit insertion side avoids the old direction-dependent drop behavior. */
export function reorderSiblingElements(elements: CanvasElement[], sourceId: string, targetId: string, placement: DropPlacement): CanvasElement[] {
  if ((placement !== "before" && placement !== "after") || !canReorderSiblings(elements, sourceId, targetId)) return elements;
  const sourceIndex = elements.findIndex(element => element.id === sourceId);
  const source = elements[sourceIndex];
  const remaining = elements.filter(element => element.id !== sourceId);
  const targetIndex = remaining.findIndex(element => element.id === targetId);
  const insertionIndex = targetIndex + (placement === "after" ? 1 : 0);
  remaining.splice(insertionIndex, 0, source);
  return remaining.every((element, index) => element === elements[index]) ? elements : remaining;
}

export type CanvasDropPlacement = DropPlacement | "inside";
export type FreePosition = { x: number; y: number };
export type CanvasDrop = { targetId: string; placement: CanvasDropPlacement; position?: FreePosition };

/** A grid's direct children are its tracks. Content can move into a track, not become one by accident. */
export function getCanvasMoveRules(elements: CanvasElement[], sourceId: string) {
  const byId = new Map(elements.map(element => [element.id, element]));
  const source = byId.get(sourceId);
  const sourceParentId = source?.parentId || undefined;
  const columnOnly = !!sourceParentId && byId.get(sourceParentId)?.type === "grid-2";

  const canMoveTo = (parentId?: string) => {
    if (!source || byId.size !== elements.length) return false;
    if (parentId) {
      const parent = byId.get(parentId);
      if (!parent) return false;
      if (parent.type === "grid-2") {
        if (parentId !== sourceParentId) return false;
      } else if (parent.type !== "section" && parent.type !== "container") {
        return false;
      }
    }
    if (parentId !== sourceParentId && (columnOnly || (parentId && source.type === "section" && !sourceParentId))) return false;

    const visited = new Set([sourceId]);
    let ancestor = parentId;
    while (ancestor) {
      if (visited.has(ancestor)) return false;
      visited.add(ancestor);
      const element = byId.get(ancestor);
      if (!element) return false;
      ancestor = element.parentId;
    }
    return true;
  };

  const resolve = ({ targetId, placement, position }: CanvasDrop) => {
    const target = byId.get(targetId);
    if (!target || targetId === sourceId) return null;
    if (position !== undefined && (placement !== "inside" || target.type !== "container" ||
      target.styles.direction !== "free" || ![position?.x, position?.y].every(value =>
        Number.isInteger(value) && value >= 0 && value <= 100))) return null;
    if (placement === "inside") {
      if (!["section", "container"].includes(target.type) || (!position && targetId === sourceParentId) || !canMoveTo(targetId)) return null;
      return { parentId: targetId, referenceId: undefined, after: true };
    }
    if (placement !== "before" && placement !== "after") return null;
    const parentId = target.parentId || undefined;
    return canMoveTo(parentId) ? { parentId, referenceId: targetId, after: placement === "after" } : null;
  };

  const index = source && byId.get(sourceParentId ?? "")?.styles?.direction === "free"
    ? elements.filter(item => item.parentId === sourceParentId).indexOf(source) : 0;
  return { sourceParentId, sourcePosition: source && getFreePosition(source, index), columnOnly, resolve };
}

function placeCanvasBlock(
  elements: CanvasElement[], sourceId: string, parentId?: string, referenceId?: string, after = true
): CanvasElement[] {
  const source = elements.find(element => element.id === sourceId);
  if (!source) return elements;
  const sameParent = (source.parentId || undefined) === parentId;
  if (referenceId && sameParent) {
    return reorderSiblingElements(elements, sourceId, referenceId, after ? "after" : "before");
  }
  if (sameParent) return elements;
  const remaining = elements.filter(element => element.id !== sourceId);
  const reference = referenceId
    ? remaining.findIndex(element => element.id === referenceId)
    : remaining.findLastIndex(element => (element.parentId || undefined) === parentId);
  const insertion = reference === -1 ? remaining.length : reference + (after ? 1 : 0);
  remaining.splice(insertion, 0, { ...source, parentId });
  return remaining;
}

export function dropCanvasBlock(elements: CanvasElement[], sourceId: string, drop: CanvasDrop): CanvasElement[] {
  const rules = getCanvasMoveRules(elements, sourceId);
  const destination = rules.resolve(drop);
  if (!destination) return elements;
  const moved = placeCanvasBlock(elements, sourceId, destination.parentId, destination.referenceId, destination.after);
  if (!drop.position) return moved;
  const freeX = String(drop.position.x), freeY = String(drop.position.y);
  const index = moved.findIndex(element => element.id === sourceId);
  const source = moved[index];
  if (moved === elements && rules.sourcePosition?.x === drop.position.x && rules.sourcePosition.y === drop.position.y) return moved;
  const positioned = moved.slice();
  positioned[index] = { ...source, styles: { ...source.styles, freeX, freeY } };
  return positioned;
}
