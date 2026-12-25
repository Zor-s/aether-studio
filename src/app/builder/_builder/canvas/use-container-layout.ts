import { useLayoutEffect, useState, type RefObject, type CSSProperties } from "react";
import type { CanvasElement } from "@/types/builder";
import { getFreePosition, resolveContainerStyles, STACK_WIDTH } from "@/lib/container-layout";
import { getBlockMargin, getBlockMarginStyles } from "@/lib/spacing";
import { SPACE_MAP } from "@/lib/styles/style-maps";

/** Measure the group itself so a narrow column inside a wide page can stack independently. */
export function useContainerLayout(ref: RefObject<HTMLElement | null>, element: CanvasElement) {
  const { direction, responsive, containerWidth } = element.styles;
  const canStack = element.type === "container" && responsive !== "keep" &&
    (direction === "row" || direction === "grid" || direction === "free");
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !canStack || typeof ResizeObserver === "undefined") return;
    // A shrink-wrapped container must be able to widen again after stacking.
    const target = responsive === "page" ? node.closest(".portfolio-wrapper") ?? node
      : containerWidth === "fit-content" ? node.parentElement ?? node : node;
    const observer = new ResizeObserver(([entry]) => {
      setNarrow((entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width) <= STACK_WIDTH);
    });
    observer.observe(target, { box: "border-box" });
    return () => observer.disconnect();
  }, [ref, canStack, containerWidth, responsive]);
  const stacked = canStack && narrow;
  const effective = stacked ? { ...element, styles: resolveContainerStyles(element.styles, true) } : element;
  return { effective, stacked, free: element.type === "container" && effective.styles.direction === "free" };
}

/** Grid peers share a single cell. Offset by the same percentage of the cell
 * and the child's own margin box, leaving both edges reachable at every size. */
function getFreeChildStyles(element: CanvasElement, index: number): CSSProperties {
  const { x, y, width } = getFreePosition(element, index);
  const styles = { ...element.styles, widthMode: undefined };
  const [top, right, bottom, left] = getBlockMargin(element.type, styles.margin).sides.map(key => SPACE_MAP[key] === "0" ? "0px" : SPACE_MAP[key]);
  return {
    ...getBlockMarginStyles(element.type, styles, false),
    gridArea: "1 / 1",
    placeSelf: "start",
    minWidth: 0,
    maxWidth: "100%",
    width: `max(0px, calc(${width}% - ${left} - ${right}))`,
    left: `calc(${x}% - (${left} + ${right}) * ${x / 100})`,
    top: `calc(${y}% - (${top} + ${bottom}) * ${y / 100})`,
    transform: `translate(-${x}%, -${y}%)`,
  };
}

export function getCanvasBoxStyles(element: CanvasElement, freeIndex?: number, maxWidth?: CSSProperties["maxWidth"]): CSSProperties {
  if (freeIndex !== undefined) return getFreeChildStyles(element, freeIndex);
  const { styles, type } = element;
  const boxed = type === "container" && (!styles.containerWidth || styles.containerWidth === "auto")
    && Boolean(styles.widthMode && styles.widthMode !== "full");
  const margins = getBlockMarginStyles(type, styles, boxed || type === "button" && styles.buttonWidth === "full");
  if (type !== "container" || !styles.containerWidth || styles.containerWidth === "auto") return margins;
  // Explicit sizes must fit the available track, including horizontal margins.
  const available = getBlockMarginStyles(type, styles, true).width;
  return { ...margins, maxWidth: `min(${available}, ${maxWidth ?? "100%"})` };
}
