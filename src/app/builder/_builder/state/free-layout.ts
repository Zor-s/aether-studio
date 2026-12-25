import type { CanvasElement } from "@/types/builder";
import { getFreePosition } from "@/lib/container-layout";

/** Assign coordinates once, in the same history entry as the layout change.
 * Reordering should only change the paint order, never move neighboring blocks. */
export function initializeFreeLayout(elements: CanvasElement[], parentId?: string, copyId?: string) {
  if (!parentId || !elements.some(item => item.id === parentId && item.type === "container"
    && item.styles.direction === "free")) return elements;
  const occupied = new Set<string>();
  for (const block of elements) {
    if (block.parentId !== parentId || block.id === copyId) continue;
    const { freeX, freeY } = block.styles;
    if (freeX && freeY) occupied.add(`${freeX},${freeY}`);
  }
  let nextIndex = 0;
  return elements.map(block => {
    if (block.parentId !== parentId) return block;
    const { freeX, freeY } = block.styles;
    if (freeX && freeY && block.id !== copyId) return block;
    // A duplicate retains its width and starts in the next unused slot.
    const source = block.id === copyId ? { ...block, styles: {} } : block;
    let point = getFreePosition(source, nextIndex++);
    while (nextIndex < 202 && occupied.has(`${point.x},${point.y}`)) {
      point = getFreePosition(source, nextIndex++);
    }
    occupied.add(`${point.x},${point.y}`);
    return { ...block, styles: { ...block.styles, freeX: String(point.x), freeY: String(point.y) } };
  });
}
