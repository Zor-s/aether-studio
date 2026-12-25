import { ELEMENT_WIDTH_MAP, LAYOUT_ELEMENT_TYPES, PAGE_PADDING_MAP, SPACE_MAP } from "@/lib/styles/style-maps";
import type { CanvasElement, PageSettings } from "@/types/builder";

export const SPACING_SIDES = ["Top", "Right", "Bottom", "Left"] as const;
export type SpacingSides = [string, string, string, string];
type SpacingMode = "all" | "sides";
type SpacingContext = "block" | "layout-margin" | "page";

const NONE = "space-none";
const LEGACY_PAGE_PADDING = "space-lg";

function isSpacingToken(value: string) {
  return Object.hasOwn(SPACE_MAP, value);
}

/** An explicit spacing value stores either a common token or all four sides. */
export function readExplicitSpacing(value?: string): { mode: SpacingMode; sides: SpacingSides } | null {
  if (typeof value !== "string" || !value) return null;
  const [mode, ...tokens] = value.split(" ");
  if (!tokens.every(isSpacingToken)) return null;
  if (mode === "all" && tokens.length === 1) {
    const [token] = tokens;
    return { mode, sides: [token, token, token, token] };
  }
  if (mode === "sides" && tokens.length === 4) return { mode, sides: tokens as SpacingSides };
  return null;
}

export function allSides(value: string) {
  return `all ${value}`;
}

export function getSpacingValues(value: string | undefined, context: SpacingContext = "block"): { mode: SpacingMode; sides: SpacingSides } {
  const explicit = readExplicitSpacing(value);
  if (explicit) return explicit;
  const token = value && isSpacingToken(value) ? value : context === "page" ? LEGACY_PAGE_PADDING : NONE;
  let sides: SpacingSides = [token, token, token, token];
  if (context === "page") {
    const [vertical, horizontal = vertical] = (PAGE_PADDING_MAP[token] || SPACE_MAP[token]).split(" ");
    const toToken = (length: string) => Object.keys(SPACE_MAP).find(key => SPACE_MAP[key] === length) || NONE;
    sides = [toToken(vertical), toToken(horizontal), toToken(vertical), toToken(horizontal)];
  }
  if (context === "layout-margin") sides = [token, NONE, token, NONE];
  return { mode: sides.every(side => side === sides[0]) ? "all" : "sides", sides };
}

function toCSS(sides: SpacingSides) {
  return sides.every(side => side === sides[0]) ? SPACE_MAP[sides[0]] : sides.map(side => SPACE_MAP[side]).join(" ");
}

export function getPagePaddingCSS(value?: string) {
  const { sides } = getSpacingValues(value, "page");
  // Keep the compact legacy two-value representation for asymmetric page insets.
  if (sides[0] === sides[2] && sides[1] === sides[3] && sides[0] !== sides[1]) {
    return SPACE_MAP[sides[0]] + " " + SPACE_MAP[sides[1]];
  }
  return toCSS(sides);
}

export function hasPageSidePadding(value?: string) {
  const { sides } = getSpacingValues(value, "page");
  return sides[1] !== NONE || sides[3] !== NONE;
}

export function getBlockPaddingCSS(value: string, extraLeft = "") {
  const { sides } = getSpacingValues(value);
  if (!extraLeft) return toCSS(sides);
  const [top, right, bottom, left] = sides.map(side => SPACE_MAP[side]);
  return `${top} ${right} ${bottom} calc(${left === "0" ? "0px" : left} + ${extraLeft})`;
}

export function formatSpacingDisplay(sides: SpacingSides) {
  const labels = sides.map(side => `${parseFloat(SPACE_MAP[side]) * 16}px`);
  return labels.every(label => label === labels[0])
    ? labels[0]
    : labels.map((label, index) => `${SPACING_SIDES[index].toLowerCase()} ${label}`).join(", ");
}

export function getBlockMargin(type: string, value?: string) {
  return getSpacingValues(value, LAYOUT_ELEMENT_TYPES.has(type) ? "layout-margin" : "block");
}

/** Keep the margin box within its parent when the block has an explicit full width. */
export function getBlockMarginStyles(type: string, styles: CanvasElement["styles"], fillsWidth: boolean) {
  const isLayout = LAYOUT_ELEMENT_TYPES.has(type) && type !== "button";
  const [top, right, bottom, left] = getBlockMargin(type, styles.margin)
    .sides.map(side => SPACE_MAP[side]);
  const widthMode = styles.widthMode;
  const cap = isLayout && widthMode && Object.hasOwn(ELEMENT_WIDTH_MAP, widthMode) ? ELEMENT_WIDTH_MAP[widthMode] : undefined;
  const insetRight = right === "0" ? "0px" : right;
  const insetLeft = left === "0" ? "0px" : left;
  const insetWidth = `max(0px, calc(100% - ${insetRight} - ${insetLeft}))`;
  const needsInset = right !== "0" || left !== "0";
  const centering = cap && needsInset ? `max(0px, calc((100% - ${cap} - ${insetRight} - ${insetLeft}) / 2))` : "";
  const marginRight = centering ? `calc(${insetRight} + ${centering})` : cap ? "auto" : right;
  const marginLeft = centering ? `calc(${insetLeft} + ${centering})` : cap ? "auto" : left;
  return {
    ...(fillsWidth ? { width: needsInset ? insetWidth : "100%" } : {}),
    margin: `${top} ${marginRight} ${bottom} ${marginLeft}`,
  };
}

/** Keep edge-to-edge pages flush when they have no side padding. */
export function getPageScrollbarGutter(settings: Pick<PageSettings, "widthMode" | "padding">): "auto" | "stable" {
  return settings.widthMode === "full" && !hasPageSidePadding(settings.padding) ? "auto" : "stable";
}
