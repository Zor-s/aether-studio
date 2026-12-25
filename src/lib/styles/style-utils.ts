import { getBlockFill, getBorderValues, getTypographySource, type TypographySource, resolvePageSettings } from "./effective-settings";
import React from "react";
import { getContainerStyleProps } from "@/lib/container-layout";
import { formatFontFamily, usesInheritedTextStyle } from "@/lib/style-scope";
import { getLayoutTextColor, mapColor } from "@/lib/color-utils";
import { getTypographyValues, readTextLineHeight, TEXT_LINE_HEIGHTS, type TypographyDefaults } from "@/lib/text-presentation";
import type { CanvasElement, PageSettings, TypographyStyles } from "@/types/builder";
import {
  BORDER_RADIUS_MAP, MIN_HEIGHT_MAP,
  FONT_SIZE_MAP,
  FONT_WEIGHT_MAP,
  LETTER_SPACING_MAP,
  LAYOUT_ELEMENT_TYPES,
} from "./style-maps";

export { mapColor };

export function getBlockTypographyProps(
  element: CanvasElement, source: TypographySource, palette?: PageSettings["themePalette"],
) {
  const { styles, defaults } = getTypographySource(element, source);
  return getTypographyStyleProps(styles, defaults, palette);
}

export function getTypographyStyleProps(
  styles: TypographyStyles,
  defaults: TypographyDefaults,
  palette?: PageSettings["themePalette"],
): React.CSSProperties {
  const { fontSize, fontWeight, lineHeight, align } = getTypographyValues(styles, defaults);
  const lineHeightToken = readTextLineHeight(lineHeight);
  return {
    fontSize: Object.hasOwn(FONT_SIZE_MAP, fontSize) ? FONT_SIZE_MAP[fontSize] : fontSize,
    fontWeight: Object.hasOwn(FONT_WEIGHT_MAP, fontWeight) ? FONT_WEIGHT_MAP[fontWeight] : fontWeight,
    lineHeight: lineHeightToken ? TEXT_LINE_HEIGHTS[lineHeightToken].value : lineHeight,
    textAlign: align,
    fontFamily: usesInheritedTextStyle(styles.fontFamily) ? undefined : formatFontFamily(styles.fontFamily),
    color: styles.color && !usesInheritedTextStyle(styles.color) ? mapColor(styles.color, palette) : undefined,
  };
}

/** CSS class name suffix for each space-* token */
const SPACE_CLASS_SUFFIX: Record<string, string> = {
  "space-none": "none",
  "space-xs":   "xs",
  "space-sm":   "sm",
  "space-md":   "md",
  "space-lg":   "lg",
  "space-xl":   "xl",
  "space-2xl":  "2xl",
};

/** A column's ordinary stack behaves like the page stack within its own padding. */
export function getLayoutDefaults(isColumn: boolean, pageGap?: string) {
  return isColumn
    ? { justify: "start", alignItems: "stretch", gap: pageGap && Object.hasOwn(SPACE_CLASS_SUFFIX, pageGap) ? pageGap : "space-lg" }
    : { justify: "center", alignItems: "center", gap: "space-md" };
}

export const getStyleClasses = (
  el: CanvasElement,
  { isColumn = false, pageGap }: { isColumn?: boolean; pageGap?: string } = {},
): string => {
  const s = el.styles;
  const classes: string[] = ["min-w-0"];
  const isLayoutComponent = LAYOUT_ELEMENT_TYPES.has(el.type);

  // Margin
  if (s.margin && SPACE_CLASS_SUFFIX[s.margin]) {
    const prefix = isLayoutComponent ? "my-" : "m-";
    classes.push(`${prefix}${SPACE_CLASS_SUFFIX[s.margin]}`);
  }

  // Padding
  if (s.padding && SPACE_CLASS_SUFFIX[s.padding]) {
    classes.push(`p-${SPACE_CLASS_SUFFIX[s.padding]}`);
  }

  if (s.fontSize)      classes.push(s.fontSize);
  if (s.align === "left")   classes.push("text-left");
  else if (s.align === "center") classes.push("text-center");
  else if (s.align === "right")  classes.push("text-right");

  if (s.borderRadius)  classes.push(s.borderRadius);
  if (s.fontWeight)    classes.push(s.fontWeight);
  if (s.letterSpacing) classes.push(s.letterSpacing);

  if (isLayoutComponent) {
    const defaults = getLayoutDefaults(isColumn, pageGap);
    if (el.type === "grid-2") {
      classes.push("grid");
    } else {
      classes.push("flex");
      classes.push(s.direction === "row" ? "flex-row" : "flex-col");

      const justify = s.justify || defaults.justify;
      if (justify === "start")         classes.push("justify-start");
      else if (justify === "end")      classes.push("justify-end");
      else if (justify === "between")  classes.push("justify-between");
      else                            classes.push("justify-center");

      const alignItems = s.alignItems || defaults.alignItems;
      if (alignItems === "start")        classes.push("items-start");
      else if (alignItems === "end")     classes.push("items-end");
      else if (alignItems === "stretch") classes.push("items-stretch");
      else                              classes.push("items-center");
    }

    const gap = s.gap && Object.hasOwn(SPACE_CLASS_SUFFIX, s.gap) ? s.gap : defaults.gap;
    classes.push(gap === "space-none" ? "gap-0" : `gap-${SPACE_CLASS_SUFFIX[gap]}`);

    // Width mode
    if (s.widthMode === "boxed-sm")     classes.push("max-w-[384px] mx-auto w-full");
    else if (s.widthMode === "boxed-md") classes.push("max-w-[448px] mx-auto w-full");
    else if (s.widthMode === "boxed-lg") classes.push("max-w-[512px] mx-auto w-full");
    else if (s.widthMode === "boxed-xl") classes.push("max-w-[576px] mx-auto w-full");
    else                                 classes.push("w-full");

    if (s.minHeight === "screen") classes.push("min-h-screen");
    else if (s.minHeight === "auto") classes.push("min-h-auto");
  }

  return classes.join(" ");
};

export function getBorderStyleProps(element: CanvasElement, palette?: PageSettings["themePalette"]): React.CSSProperties {
  const { style, width, color, radius } = getBorderValues(element);
  const props: React.CSSProperties = {};
  if (style !== "none") {
    props.borderStyle = style;
    props.borderWidth = width + "px";
    props.borderColor = mapColor(color, palette);
  }
  if (element.type !== "paragraph" && radius !== "rounded-none") {
    props.borderRadius = BORDER_RADIUS_MAP[radius] ?? radius;
  }
  return props;
}

export const getStyleProps = (
  el: CanvasElement,
  palette?: PageSettings["themePalette"]
): React.CSSProperties => {
  const s = el.styles;
  const props: React.CSSProperties = { minWidth: 0, overflowWrap: "anywhere" };
  const isText = el.type === "paragraph";

  const fill = getBlockFill(el);
  if (fill) props.backgroundColor = mapColor(fill, palette);
  if (el.type !== "button" && LAYOUT_ELEMENT_TYPES.has(el.type)) {
    if (props.backgroundColor) props.color = getLayoutTextColor(props.backgroundColor, palette);
  } else if (!isText && s.color) {
    props.color = mapColor(s.color, palette);
  }

  Object.assign(props, getBorderStyleProps(el, palette));
  if (el.type === "container") {
    Object.assign(props, getContainerStyleProps(s));
  }
  if (el.type === "button" || isText) {
    Object.assign(props, getBlockTypographyProps(el, isText ? "text" : "button", palette));
  } else {
    if (s.fontFamily !== undefined) props.fontFamily = formatFontFamily(s.fontFamily);
    if (s.fontSize) props.fontSize = FONT_SIZE_MAP[s.fontSize] || s.fontSize;
    if (s.fontWeight) props.fontWeight = FONT_WEIGHT_MAP[s.fontWeight] || s.fontWeight;
  }
  if (s.letterSpacing) props.letterSpacing = LETTER_SPACING_MAP[s.letterSpacing] || s.letterSpacing;

  if (el.type !== "container" && s.minHeight === "screen") props.minHeight = "var(--canvas-viewport-height, 100vh)";

  if (el.type !== "container" && s.minHeight && MIN_HEIGHT_MAP[s.minHeight] && ["h-300", "h-500", "h-700"].includes(s.minHeight)) {
    props.minHeight = MIN_HEIGHT_MAP[s.minHeight];
  }

  return props;
};

/** The inspector uses the same inherited values that the canvas passes through the layout tree. */
export function getInheritedTypography(
  element: CanvasElement,
  elements: CanvasElement[],
  page: PageSettings,
) {
  const settings = resolvePageSettings(page);
  let inheritedColor: string | undefined;
  let inheritedFont: string | undefined;
  const byId = new Map(elements.map((block) => [block.id, block]));
  const visited = new Set([element.id]);
  let parent = element.parentId ? byId.get(element.parentId) : undefined;

  while (parent && !visited.has(parent.id) && (!inheritedColor || !inheritedFont)) {
    visited.add(parent.id);
    const { styles } = parent;
    const foreground = getStyleProps(parent, page.themePalette).color;
    if (!inheritedColor && !usesInheritedTextStyle(foreground)) inheritedColor = foreground;
    if (!inheritedFont && !usesInheritedTextStyle(styles.fontFamily)) inheritedFont = styles.fontFamily;
    parent = parent.parentId ? byId.get(parent.parentId) : undefined;
  }

  return {
    color: inheritedColor || mapColor(settings.textColor, settings.themePalette),
    colorSource: inheritedColor ? "Container" : "Page",
    font: inheritedFont || settings.fontFamily,
    fontSource: inheritedFont ? "Container" : "Page",
  };
}
