import type { CSSProperties } from "react";
import type { CanvasElement } from "@/types/builder";
import { IMAGE_SHADOW_MAP, readImageUrl } from "./image-block";
import { ELEMENT_WIDTH_MAP, MIN_HEIGHT_MAP, SPACE_MAP } from "./styles/style-maps";

export const STACK_WIDTH = 416;

type Styles = CanvasElement["styles"];
type Rule = (value: string) => boolean;
const choice = (...values: string[]): Rule => value => values.includes(value);
const percent: Rule = value => /^(?:0|[1-9]\d?|100)$/.test(value);
const pixels: Rule = value => /^[1-9]\d{0,3}px$/.test(value) && parseInt(value, 10) <= 4096;
const size: Rule = value => value === "auto" || value === "fit-content" || pixels(value);

const placementRules = {
  freeX: percent,
  freeY: percent,
  freeWidth: (value: string) => percent(value) && Number(value) >= 10,
};
const containerRules = {
  direction: choice("column", "row", "grid", "free"),
  columns: choice("1", "2", "3", "4", "5", "6"),
  responsive: choice("stack", "page", "keep"),
  wrap: choice("wrap", "nowrap"),
  alignItems: choice("start", "center", "end", "stretch"),
  justify: choice("start", "center", "end", "between"),
  gap: value => Object.hasOwn(SPACE_MAP, value),
  containerWidth: value => size(value) || /^(?:[1-9]\d?|100)%$/.test(value),
  containerHeight: size,
  widthMode: value => value === "full" || Object.hasOwn(ELEMENT_WIDTH_MAP, value) || pixels(value),
  minWidth: value => value === "auto" || pixels(value),
  minHeight: value => Object.hasOwn(MIN_HEIGHT_MAP, value) || pixels(value),
  maxHeight: value => value === "auto" || pixels(value),
  backgroundSize: choice("auto", "cover", "contain"),
  backgroundPosition: choice("center", "left", "right", "top", "bottom"),
  backgroundRepeat: choice("repeat", "no-repeat"),
  shadow: value => Object.hasOwn(IMAGE_SHADOW_MAP, value),
  opacity: percent,
} satisfies Partial<Record<keyof Styles, Rule>>;

function validate(styles: Styles, rules: Partial<Record<keyof Styles, Rule>>) {
  for (const key of Object.keys(rules) as (keyof Styles)[]) {
    const value = styles[key];
    if (value !== undefined && (typeof value !== "string" || !rules[key]?.(value))) delete styles[key];
  }
}

/** Keep layout preferences when switching modes or moving out of a Free parent. */
export function readLayoutStyles(input: Styles, container: boolean): Styles {
  const styles = { ...input };
  validate(styles, placementRules);
  if (container) {
    validate(styles, containerRules);
    const url = readImageUrl(styles.backgroundImage);
    if (url) styles.backgroundImage = url;
    else delete styles.backgroundImage;
  }
  return styles;
}

export function getFreePosition({ styles }: CanvasElement, index: number) {
  const { freeX, freeY, freeWidth } = styles;
  // Spread rows through the available height. The step visits all 101 whole percentages.
  const row = Math.floor(index / 2);
  const y = (row * 25) % 101;
  return {
    x: freeX && percent(freeX) ? Number(freeX) : (index % 2) * 100,
    y: freeY && percent(freeY) ? Number(freeY) : y,
    width: freeWidth && placementRules.freeWidth(freeWidth) ? Number(freeWidth) : 50,
  };
}

export function getContainerMinHeight(s: Styles) {
  const implicit = s.direction === "free" && (!s.containerHeight || s.containerHeight === "auto")
    && (!s.maxHeight || s.maxHeight === "auto");
  return s.minHeight ?? (implicit ? "h-300" : "auto");
}

/** Resolve responsive overrides before implicit sizes. A stacked Free layout has no 300px minimum. */
export function resolveContainerStyles(input: Styles, stacked = false) {
  const s = readLayoutStyles(input, true);
  const mode = s.direction ?? "column";
  const resetAxes = stacked && mode !== "row";
  if (stacked) s.direction = "column";
  return {
    ...s,
    direction: s.direction ?? "column",
    responsive: s.responsive ?? "stack",
    columns: s.columns ?? "2",
    wrap: s.wrap ?? "nowrap",
    justify: resetAxes ? "start" : s.justify ?? "start",
    alignItems: resetAxes ? "stretch" : s.alignItems ?? "stretch",
    gap: s.gap ?? "space-md",
    widthMode: s.widthMode ?? "full",
    containerWidth: s.containerWidth ?? "auto",
    containerHeight: s.containerHeight ?? "auto",
    minWidth: s.minWidth ?? "auto",
    minHeight: getContainerMinHeight(s),
    maxHeight: s.maxHeight ?? "auto",
    backgroundSize: s.backgroundSize ?? "cover",
    backgroundPosition: s.backgroundPosition ?? "center",
    backgroundRepeat: s.backgroundRepeat ?? "no-repeat",
    shadow: s.shadow ?? "none",
    opacity: s.opacity ?? "100",
  };
}

export function getContainerStyleProps(input: Styles): CSSProperties {
  const s = resolveContainerStyles(input);
  const free = s.direction === "free";
  const grid = s.direction === "grid";
  const props: CSSProperties = {
    display: grid || free ? "grid" : "flex",
    gap: free ? 0 : SPACE_MAP[s.gap],
    alignItems: free ? "start" : s.alignItems,
    maxWidth: s.widthMode && s.widthMode !== "full" ? ELEMENT_WIDTH_MAP[s.widthMode] ?? s.widthMode : "100%",
  };
  if (free) {
    props.gridTemplateColumns = "minmax(0, 1fr)";
    props.gridTemplateRows = "minmax(min-content, 1fr)";
  } else if (grid) {
    props.gridTemplateColumns = `repeat(${s.columns}, minmax(0, 1fr))`;
  } else {
    props.flexDirection = s.direction === "row" ? "row" : "column";
    if (s.direction === "row") props.flexWrap = s.wrap;
    props.justifyContent = s.justify === "between" ? "space-between" : s.justify;
  }

  if (s.containerWidth && s.containerWidth !== "auto") props.width = s.containerWidth;
  if (s.containerHeight && s.containerHeight !== "auto") props.height = s.containerHeight;
  if (s.minWidth && s.minWidth !== "auto") props.minWidth = s.minWidth;
  if (s.maxHeight && s.maxHeight !== "auto") props.maxHeight = s.maxHeight;
  const min = s.minHeight;
  if (min && min !== "auto") props.minHeight = min === "screen"
    ? "var(--canvas-viewport-height, 100vh)" : MIN_HEIGHT_MAP[min] ?? min;
  if (props.maxHeight || s.containerHeight?.endsWith("px")) props.overflow = "auto";

  if (s.backgroundImage) {
    props.backgroundImage = `url(${JSON.stringify(s.backgroundImage)})`;
    props.backgroundSize = s.backgroundSize;
    props.backgroundPosition = s.backgroundPosition;
    props.backgroundRepeat = s.backgroundRepeat;
  }
  if (s.shadow !== "none") props.boxShadow = IMAGE_SHADOW_MAP[s.shadow];
  if (s.opacity !== "100") props.opacity = Number(s.opacity) / 100;
  return props;
}
