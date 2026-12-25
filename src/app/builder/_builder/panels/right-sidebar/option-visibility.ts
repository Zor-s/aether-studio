import type { CanvasElement } from "@/types/builder";
import { resolveContainerStyles } from "@/lib/container-layout";
import { getImageValues } from "@/lib/image-block";
import { getButtonValues } from "@/lib/styles/effective-settings";

/** Only the canvas knows which layouts have stacked and where there is room to move. */
export interface InspectorLayout {
  stacked?: boolean;
  freeParent?: boolean;
  canDistribute?: boolean;
  canAlign?: boolean;
  canMoveVertically?: boolean;
  canPositionButton?: boolean;
  canPositionImage?: boolean;
  canAlignText?: boolean;
  canAlignButtonLabel?: boolean;
}

export function getContainerOptions(
  element: CanvasElement, elements: CanvasElement[], layout: InspectorLayout,
) {
  const { direction, containerHeight, minHeight, columns } = resolveContainerStyles(element.styles);
  const row = direction === "row";
  const grid = direction === "grid";
  const free = direction === "free";
  const stacked = !!layout.stacked;
  const childCount = elements.filter(block => block.parentId === element.id).length;
  const hasHeight = !!containerHeight?.endsWith("px") || (!!minHeight && minHeight !== "auto");
  const hasChildren = childCount > 0;
  // Before measurement only offer vertical placement when there may be spare height.
  const verticalRoom = hasHeight || !!element.parentId;
  const flex = row || direction === "column";
  return {
    mode: direction,
    stacked,
    horizontal: row && !stacked,
    wrap: row && !stacked && childCount > 1,
    columns: grid && !stacked,
    distribution: flex && hasChildren && (layout.canDistribute ?? ((row && !stacked) || verticalRoom)),
    alignment: hasChildren && (flex || (grid && !stacked)) &&
      (layout.canAlign ?? (!row || stacked || verticalRoom || childCount > 1)),
    gap: (!free || stacked) && (childCount > 1 ||
      (hasChildren && grid && !stacked && columns !== "1")),
    responsive: direction !== "column",
  };
}

export function getImageOptions(styles: CanvasElement["styles"], layout: InspectorLayout) {
  const image = getImageValues(styles);
  return {
    image,
    percentage: image.widthMode === "percentage",
    alignment: image.width !== "100%" && (image.width !== "auto" || layout.canPositionImage !== false),
    fit: image.aspectRatio !== "auto",
  };
}

export function getButtonOptions(element: CanvasElement, layout: InspectorLayout) {
  const button = getButtonValues(element);
  const full = button.width === "full";
  return {
    button,
    position: !full && (layout.canPositionButton ?? true),
    textAlignment: full || !!layout.canAlignButtonLabel,
  };
}

type ChildBox = {
  left: number;
  width: number;
  height: number;
  stretched: boolean;
};

/** Compare margin boxes within each actual line. A taller child on another
 * wrapped line does not create alignment space on this one. */
export function getLayoutSpace(column: boolean, width: number, height: number, gap: number, boxes: ChildBox[]) {
  if (!boxes.length) return { canAlign: false, canDistribute: false };
  // One pixel of tolerance covers differences between fractional and rounded DOM sizes.
  if (column) {
    const used = boxes.reduce((sum, box) => sum + box.height, gap * (boxes.length - 1));
    return {
      canAlign: boxes.some(box => box.stretched || box.width < width - 1),
      canDistribute: Math.abs(height - used) > 1,
    };
  }
  let usedHeight = 0, lineHeight = 0, lineWidth = 0, previousRight = -Infinity;
  let canAlign = false, canDistribute = false;
  for (const box of boxes) {
    if (box.left < previousRight - 1) {
      usedHeight += lineHeight + gap;
      canDistribute ||= lineWidth < width - 1;
      lineHeight = lineWidth = 0;
    }
    previousRight = box.left + box.width;
    lineWidth += (lineWidth ? gap : 0) + box.width;
    canAlign ||= box.stretched || (lineHeight > 0 && Math.abs(box.height - lineHeight) > 1);
    lineHeight = Math.max(lineHeight, box.height);
  }
  return {
    canAlign: canAlign || height > usedHeight + lineHeight + 1,
    canDistribute: canDistribute || lineWidth < width - 1,
  };
}
