import { createVerticalSort, findCanvasDrop, findDragSlot, type CanvasDragRect } from "./drag-collision";
import type { CanvasDrop, DropAxis, getCanvasMoveRules } from "../state/drag-utils";

function readAxis(parent: HTMLElement): DropAxis {
  const style = getComputedStyle(parent);
  return style.display.includes("grid") && style.gridTemplateColumns.split(/\s+/).length > 1
    || style.display.includes("flex") && style.flexDirection.startsWith("row") ? "horizontal" : "vertical";
}

/** Capture once so live sorting and animations cannot move the pointer's targets. */
export function captureDragGeometry(source: HTMLElement, rules?: ReturnType<typeof getCanvasMoveRules>, flatStartY?: number) {
  const parent = source.parentElement;
  const viewport = source.closest<HTMLElement>('[data-canvas-scroll]');
  if (!parent || !viewport) return null;
  const axis = readAxis(parent);
  const bounds = parent.getBoundingClientRect();
  const startScroll = { x: viewport.scrollLeft, y: viewport.scrollTop };
  const readRect = (node: HTMLElement, axis: DropAxis): CanvasDragRect => {
    const rect = node.getBoundingClientRect();
    let x = 0, y = 0, depth = 0;
    for (let current: HTMLElement | null = node; current && current !== viewport; current = current.parentElement) {
      const translate = getComputedStyle(current).translate?.split(/\s+/).map(Number.parseFloat) ?? [];
      x += translate[0] || 0;
      y += translate[1] || 0;
      if (current.dataset?.canvasBlockId) depth++;
    }
    return {
      id: node.dataset.canvasBlockId!,
      type: node.dataset.canvasBlockType || "",
      parentId: node.parentElement?.dataset?.canvasBlockId,
      left: rect.left - x, top: rect.top - y, width: rect.width, height: rect.height,
      depth, axis,
    };
  };
  const siblingNodes = Array.from(parent.children).filter((node): node is HTMLElement =>
    node instanceof HTMLElement && !!node.dataset.canvasBlockId);
  const siblings = siblingNodes.map(node => readRect(node, axis));
  const heldId = source.dataset.canvasBlockId ?? "";
  const heldIndex = siblings.findIndex(rect => rect.id === heldId);
  const heldTop = flatStartY === undefined ? 0 : source.getBoundingClientRect().top;
  const makeVerticalSort = (rects: CanvasDragRect[]) => createVerticalSort(
    rects, heldId, source.dataset.canvasBlockType === "image" ? flatStartY : heldTop + (rects[heldIndex]?.height ?? 0) / 2,
  );
  let verticalSort = flatStartY === undefined ? null : makeVerticalSort(siblings);
  let heights = siblings.map(rect => rect.height);
  const refreshVerticalSort = () => {
    const nextHeights = siblingNodes.map(node => node.getBoundingClientRect().height);
    if (nextHeights.every((height, index) => height === heights[index])) return;
    heights = nextHeights;
    // Keep the starting order and gaps, since the DOM is showing projected slots.
    let growth = 0;
    const resized = siblings.map((rect, index) => {
      const height = heights[index];
      const top = rect.top + growth;
      growth += height - rect.height;
      return { ...rect, top, height };
    });
    verticalSort = makeVerticalSort(resized);
  };
  const all: CanvasDragRect[] = [];
  const children = new Map<string | undefined, CanvasDragRect[]>();
  const axes = new Map<string, DropAxis>();
  const nodes = new Map<string, HTMLElement>();
  const page = !verticalSort && rules && !rules.columnOnly ? viewport.querySelector<HTMLElement>(".portfolio-wrapper") : null;
  const pageBounds = page?.getBoundingClientRect();
  if (page) {
    const parentAxes = new Map<HTMLElement, DropAxis>([[parent, axis]]);
    for (const node of page.querySelectorAll<HTMLElement>('[data-canvas-block-id]')) {
      if (!node.parentElement) continue;
      let targetAxis = parentAxes.get(node.parentElement);
      if (!targetAxis) {
        targetAxis = readAxis(node.parentElement);
        parentAxes.set(node.parentElement, targetAxis);
      }
      const rect = readRect(node, targetAxis);
      if (!rect.width || !rect.height) continue;
      all.push(rect);
      axes.set(rect.id, targetAxis);
      nodes.set(rect.id, node);
      const siblings = children.get(rect.parentId) ?? [];
      siblings.push(rect);
      children.set(rect.parentId, siblings);
    }
    all.sort((a, b) => b.depth - a.depth);
  }

  const validity = new Map<string, boolean>();
  const accepts = (drop: CanvasDrop) => {
    if (!rules) return true;
    const key = JSON.stringify([drop.targetId, drop.placement]);
    if (!validity.has(key)) validity.set(key, !!rules.resolve(drop));
    return validity.get(key) ?? false;
  };
  return {
    axis,
    axisFor: (id: string) => axes.get(id) ?? axis,
    keepTargetInView(id: string, commit: () => void) {
      const target = nodes.get(id);
      if (!target?.isConnected) { commit(); return; }
      const top = readRect(target, axis).top;
      commit();
      if (target.isConnected) viewport.scrollTop += readRect(target, axis).top - top;
    },
    resolve(sourceId: string, x: number, y: number, checkLayout = false): CanvasDrop | null {
      if (verticalSort && checkLayout) refreshVerticalSort();
      const clip = viewport.getBoundingClientRect();
      if (!source.isConnected || x < clip.left || x > clip.right || y < clip.top || y > clip.bottom) return null;
      const point = { x: x + viewport.scrollLeft - startScroll.x, y: y + viewport.scrollTop - startScroll.y };
      if (verticalSort && flatStartY !== undefined) return verticalSort(point.y - flatStartY);
      const withinParent = point.x >= bounds.left - 12 && point.x <= bounds.right + 12 && point.y >= bounds.top - 12 && point.y <= bounds.bottom + 12;
      const siblingSlot = withinParent ? findDragSlot(siblings, sourceId, point, axis) : null;
      if (!rules || rules.columnOnly || !pageBounds) return siblingSlot && accepts(siblingSlot) ? siblingSlot : null;
      const overPage = point.x >= pageBounds.left && point.x <= pageBounds.right;
      return findCanvasDrop(all, children, sourceId, rules.sourceParentId, point, siblingSlot, accepts, overPage);
    },
  };
}
