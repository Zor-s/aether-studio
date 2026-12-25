import { createVerticalSort, findCanvasDrop, findDragSlot, type CanvasDragRect } from "./drag-collision";
import type { CanvasDrop, DropAxis, getCanvasMoveRules } from "../state/drag-utils";
import type { FreePreview } from "./drag-preview";

interface Point { x: number; y: number }

/** Store a percentage of usable travel so the child stays inside a resized parent. */
function placementAxis(start: number, distance: number, pointer: number, grab: number, fallback: number) {
  const percent = distance > 0 ? (pointer - grab - start) * 100 / distance : fallback;
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  return { value, offset: start + Math.max(0, distance) * value / 100 };
}

function freePlacement(
  node: HTMLElement, rect: CanvasDragRect, held: CanvasDragRect, margin: CSSStyleDeclaration,
  grab: Point, position: NonNullable<ReturnType<typeof getCanvasMoveRules>["sourcePosition"]>,
) {
  const px = (value: string) => Number.parseFloat(value) || 0;
  const box = getComputedStyle(node);
  const left = px(box.borderLeftWidth), top = px(box.borderTopWidth);
  const insetX = px(box.paddingLeft) + px(margin.marginLeft);
  const insetY = px(box.paddingTop) + px(margin.marginTop);
  // Resolved track dimensions account for scrollbars and children taller than a fixed container.
  const contentWidth = px(box.gridTemplateColumns) ||
    rect.width - left - px(box.borderRightWidth) - px(box.paddingLeft) - px(box.paddingRight);
  const contentHeight = px(box.gridTemplateRows) ||
    rect.height - top - px(box.borderBottomWidth) - px(box.paddingTop) - px(box.paddingBottom);
  const direct = rect.id === held.parentId;
  const width = direct ? held.width : Math.max(0, contentWidth * position.width / 100
    - px(margin.marginLeft) - px(margin.marginRight));
  const height = held.height;
  const travelX = contentWidth - px(margin.marginLeft) - px(margin.marginRight) - width;
  const travelY = contentHeight - px(margin.marginTop) - px(margin.marginBottom) - height;
  const offsetX = (grab.x - held.left) * width / held.width;
  const offsetY = grab.y - held.top;
  return (point: Point) => {
    const x = placementAxis(insetX, travelX, point.x - rect.left - left + node.scrollLeft, offsetX, position.x);
    const y = placementAxis(insetY, travelY, point.y - rect.top - top + node.scrollTop, offsetY, position.y);
    return {
      drop: { targetId: rect.id, placement: "inside", position: { x: x.value, y: y.value } } as const,
      preview: { parent: node, left: x.offset, top: y.offset, width, height },
    };
  };
}

function readAxis(parent: HTMLElement): DropAxis {
  const style = getComputedStyle(parent);
  return style.display.includes("grid") && style.gridTemplateColumns.split(/\s+/).length > 1
    || style.display.includes("flex") && style.flexDirection.startsWith("row") ? "horizontal" : "vertical";
}

/** Capture once so live sorting and animations cannot move the pointer's targets. */
export function captureDragGeometry(source: HTMLElement, rules?: ReturnType<typeof getCanvasMoveRules>, flatStartY?: number, grab?: Point) {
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
  const scrollFrames = new Map<HTMLElement, { rect: CanvasDragRect; descendants: CanvasDragRect[]; x: number; y: number }>();
  let parentRect: CanvasDragRect | undefined;
  const freeLayouts = new Map<string, ReturnType<typeof freePlacement>>();
  let freePreview: FreePreview | undefined;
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
      if (node === parent) parentRect = rect;
      if (scrollFrames.size) {
        for (let ancestor: HTMLElement | null = node.parentElement; ancestor && ancestor !== viewport; ancestor = ancestor.parentElement) {
          scrollFrames.get(ancestor)?.descendants.push(rect);
        }
      }
      if (rect.type === "container" && getComputedStyle(node).overflow === "auto") {
        scrollFrames.set(node, { rect, descendants: [], x: node.scrollLeft, y: node.scrollTop });
      }
      all.push(rect);
      const held = siblings[heldIndex];
      if (node.dataset.freeLayout === "true" && grab && held?.width && held.height && rules?.sourcePosition) {
        freeLayouts.set(rect.id, freePlacement(node, rect, held, getComputedStyle(source), grab, rules.sourcePosition));
      }
      axes.set(rect.id, targetAxis);
      nodes.set(rect.id, node);
      const group = children.get(rect.parentId) ?? [];
      group.push(rect);
      children.set(rect.parentId, group);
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
    getFreePreview: () => freePreview,
    axisFor: (id: string) => axes.get(id) ?? axis,
    keepTargetInView(id: string, commit: () => void) {
      const target = nodes.get(id);
      if (!target?.isConnected) { commit(); return; }
      const top = readRect(target, axis).top;
      commit();
      if (target.isConnected) viewport.scrollTop += readRect(target, axis).top - top;
    },
    resolve(sourceId: string, x: number, y: number, checkLayout = false): CanvasDrop | null {
      freePreview = undefined;
      if (verticalSort && checkLayout) refreshVerticalSort();
      const clip = viewport.getBoundingClientRect();
      if (!source.isConnected || x < clip.left || x > clip.right || y < clip.top || y > clip.bottom) return null;
      const point = { x: x + viewport.scrollLeft - startScroll.x, y: y + viewport.scrollTop - startScroll.y };
      if (verticalSort && flatStartY !== undefined) return verticalSort(point.y - flatStartY);
      // Nested scroll frames move their own children without moving the page.
      // Clipped blocks must never intercept a drop on visible content below them.
      const contains = (rect: CanvasDragRect, margin = 0) => point.x >= rect.left - margin && point.x <= rect.left + rect.width + margin
        && point.y >= rect.top - margin && point.y <= rect.top + rect.height + margin;
      let hidden: Set<CanvasDragRect> | undefined;
      for (const [node, frame] of scrollFrames) {
        const dx = node.scrollLeft - frame.x, dy = node.scrollTop - frame.y;
        const outside = !contains(frame.rect);
        if (!dx && !dy && !outside) continue;
        frame.x += dx;
        frame.y += dy;
        for (const child of frame.descendants) {
          child.left -= dx;
          child.top -= dy;
          if (outside) (hidden ??= new Set()).add(child);
        }
      }
      const withinParent = parentRect ? !hidden?.has(parentRect) && contains(parentRect, 12)
        : point.x >= bounds.left - 12 && point.x <= bounds.right + 12 && point.y >= bounds.top - 12 && point.y <= bounds.bottom + 12;
      const direct = rules?.sourceParentId && freeLayouts.get(rules.sourceParentId);
      const group = parentRect ? children.get(parentRect.id) ?? siblings : siblings;
      const siblingSlot = withinParent && !direct ? findDragSlot(group, sourceId, point, axis) : null;
      if (!rules || rules.columnOnly || !pageBounds) return siblingSlot && accepts(siblingSlot) ? siblingSlot : null;
      const overPage = point.x >= pageBounds.left && point.x <= pageBounds.right;
      // Keep overlapping siblings in the same free layout while moving a child.
      if (direct && parentRect && withinParent && contains(parentRect)) {
        const result = direct(point);
        freePreview = result.preview;
        return result.drop;
      }
      const hits = hidden ? all.filter(rect => !hidden.has(rect)) : all;
      const slot = findCanvasDrop(hits, children, sourceId, rules.sourceParentId, point, siblingSlot, accepts, overPage);
      if (!slot || !freeLayouts.size) return slot;
      const destination = rules.resolve(slot)?.parentId;
      const free = destination && freeLayouts.get(destination);
      if (!free) return slot;
      const result = free(point);
      freePreview = result.preview;
      return result.drop;
    },
  };
}
