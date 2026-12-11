import { getDropPlacement, type CanvasDrop, type DropAxis, type DropPlacement } from "../state/drag-utils";

export interface DragRect { id: string; left: number; top: number; width: number; height: number }
interface Point { x: number; y: number }

/** Text sorts by its center. An image can extend beyond the viewport, so it sorts by the grab point. */
export function createVerticalSort(rects: DragRect[], sourceId: string, grabY?: number) {
  const originalIndex = rects.findIndex(rect => rect.id === sourceId);
  const source = rects[originalIndex];
  const siblings = rects.filter(rect => rect.id !== sourceId);
  const centers = siblings.map(rect => rect.top + rect.height / 2);
  let index = originalIndex;
  return (deltaY: number): CanvasDrop | null => {
    if (!source || !Number.isFinite(deltaY)) return null;
    const position = (grabY ?? source.top + source.height / 2) + deltaY;
    // A small dead zone keeps an in-flight swap stable under pointer jitter.
    while (index < centers.length && position > centers[index] + 4) index++;
    while (index > 0 && position < centers[index - 1] - 4) index--;
    if (index < originalIndex) return { targetId: siblings[index].id, placement: "before" };
    if (index > originalIndex) return { targetId: siblings[index - 1].id, placement: "after" };
    return null;
  };
}

/** Resolve against stable slots, including gaps, rather than animated DOM hit targets. */
export function findDragSlot(rects: DragRect[], sourceId: string, point: Point, axis: DropAxis): { targetId: string; placement: DropPlacement } | null {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
  let closest: DragRect | undefined;
  let distance = Infinity;
  for (const rect of rects) {
    const dx = Math.max(rect.left - point.x, 0, point.x - rect.left - rect.width);
    const dy = Math.max(rect.top - point.y, 0, point.y - rect.top - rect.height);
    // Rectangle distance handles differently sized blocks; center breaks gap ties.
    const score = dx * dx + dy * dy;
    const center = (point.x - rect.left - rect.width / 2) ** 2 + (point.y - rect.top - rect.height / 2) ** 2;
    const oldCenter = closest ? (point.x - closest.left - closest.width / 2) ** 2 + (point.y - closest.top - closest.height / 2) ** 2 : Infinity;
    if (score < distance || score === distance && center < oldCenter) { closest = rect; distance = score; }
  }
  if (!closest || closest.id === sourceId) return null;
  return { targetId: closest.id, placement: axis === "horizontal"
    ? point.x < closest.left + closest.width / 2 ? "before" : "after"
    : point.y < closest.top + closest.height / 2 ? "before" : "after" };
}

export interface CanvasDragRect extends DragRect {
  parentId?: string;
  type: string;
  depth: number;
  axis: DropAxis;
}

/** A layout center accepts a block. Its edges remain available for sorting. */
export function findCanvasDrop(
  hits: CanvasDragRect[],
  children: ReadonlyMap<string | undefined, CanvasDragRect[]>,
  sourceId: string,
  sourceParentId: string | undefined,
  point: Point,
  siblingSlot: ReturnType<typeof findDragSlot>,
  accepts: (drop: CanvasDrop) => boolean,
  overPage: boolean,
): CanvasDrop | null {
  // Hits are ordered deepest first. Stay on the actual column even if a grid
  // contains multiple wrapped rows or shares an edge with another layout.
  const hit = hits.find(rect => point.x >= rect.left && point.x <= rect.left + rect.width &&
    point.y >= rect.top && point.y <= rect.top + rect.height);
  if (!hit) {
    if (siblingSlot && accepts(siblingSlot)) return siblingSlot;
    const rootSlot = sourceParentId && overPage ? findDragSlot(children.get(undefined) ?? [], sourceId, point, "vertical") : null;
    return rootSlot && accepts(rootSlot) ? rootSlot : null;
  }
  if (hit.id === sourceId) return null;
  if (hit.id === sourceParentId) return siblingSlot && accepts(siblingSlot) ? siblingSlot : null;

  const inset = Math.min(16, (hit.axis === "horizontal" ? hit.width : hit.height) * 0.2);
  const offset = hit.axis === "horizontal" ? point.x - hit.left : point.y - hit.top;
  const length = hit.axis === "horizontal" ? hit.width : hit.height;
  const center = offset >= inset && offset <= length - inset;
  const inside = { targetId: hit.id, placement: "inside" } as const;
  const beside = { targetId: hit.id, placement: getDropPlacement(hit, point, hit.axis) };

  if (center && hit.type === "grid-2") return null; // The user must point at a column.
  if (center && accepts(inside)) {
    const blocks = children.get(hit.id);
    const slot = blocks?.length ? findDragSlot(blocks, sourceId, point, blocks[0].axis) : null;
    return slot && accepts(slot) ? slot : inside;
  }
  if (accepts(beside)) return beside;
  // Column wrappers cannot accept an ordinary block as a sibling. Their full
  // empty or padded surface can serve as the destination instead.
  return accepts(inside) ? inside : null;
}
