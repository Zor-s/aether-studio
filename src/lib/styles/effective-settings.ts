import type { CanvasElement, PageSettings } from "@/types/builder";
import { BUTTON_TYPOGRAPHY_DEFAULTS, CAPTION_TYPOGRAPHY_DEFAULTS, DEFAULT_TEXT_BORDER_COLOR, getTextDefaults } from "../text-presentation";
import { BORDER_RADIUS_MAP, LAYOUT_ELEMENT_TYPES, PAGE_WIDTH_MAP, SPACE_MAP } from "./style-maps";

// These are read-only projections. Edits must patch the authored settings, never this output.
export const PAGE_DEFAULTS = {
  backgroundColor: "#ffffff", textColor: "#01303f", fontFamily: "Inter", widthMode: "boxed-md",
} as const;
export const UNTITLED_PAGE = "Untitled page";
export const LEGACY_PAGE_GAP = "space-lg";

export function resolvePageSettings(page: PageSettings) {
  return {
    ...page,
    widthMode: Object.hasOwn(PAGE_WIDTH_MAP, page.widthMode) ? page.widthMode : PAGE_DEFAULTS.widthMode,
    gap: Object.hasOwn(SPACE_MAP, page.gap) ? page.gap : LEGACY_PAGE_GAP,
    fontFamily: page.fontFamily?.trim() || PAGE_DEFAULTS.fontFamily,
    backgroundColor: page.backgroundColor || PAGE_DEFAULTS.backgroundColor,
    textColor: page.textColor || PAGE_DEFAULTS.textColor,
  };
}

export function getBlockFill({ type, styles }: CanvasElement) {
  const legacyFill = type !== "button" && LAYOUT_ELEMENT_TYPES.has(type) ? styles.color : undefined;
  const fill = styles.backgroundColor ?? legacyFill;
  return typeof fill === "string" && fill ? fill : undefined;
}

export const NEW_BORDER_WIDTH = "1";
export function getBorderValues({ type, styles }: CanvasElement) {
  const { borderStyle, borderWidth, borderColor, borderRadius } = styles;
  // Pre-existing Button and Container borders without thickness rendered invisible.
  const legacyZero = type === "button" || type === "container";
  const width = String(borderWidth ?? "");
  const radius = typeof borderRadius === "string" && (Object.hasOwn(BORDER_RADIUS_MAP, borderRadius)
    || (type === "image" && /^\d+(?:\.\d+)?(?:px|rem|em|%)$/.test(borderRadius)));
  return {
    style: typeof borderStyle === "string" && /^(solid|dashed|dotted|double|groove|ridge|inset|outset)$/.test(borderStyle)
      ? borderStyle : "none",
    width: /^\d+(?:\.\d+)?$/.test(width) && Number.isFinite(Number(width))
      ? String(Number(width)) : legacyZero ? "0" : NEW_BORDER_WIDTH,
    color: typeof borderColor === "string" && borderColor ? borderColor : DEFAULT_TEXT_BORDER_COLOR,
    radius: radius ? borderRadius : "rounded-none",
  };
}

export const BUTTON_LABEL = "Button";
export const BUTTON_HOVER_CLASSES = {
  none: "",
  lift: "motion-safe:hover:-translate-y-1",
  scale: "motion-safe:hover:scale-105",
  glow: "hover:shadow-[0_0_20px_#02a9f766]",
  shine: "hover:brightness-125",
};

export function getButtonValues({ content, styles }: CanvasElement) {
  const { buttonAlign, buttonWidth, hoverEffect } = styles;
  const position = buttonAlign === "center" || buttonAlign === "right" ? buttonAlign : "left";
  return {
    label: content.trim() || BUTTON_LABEL,
    position,
    width: buttonWidth === "full" ? "full" : "auto",
    hover: hoverEffect && Object.hasOwn(BUTTON_HOVER_CLASSES, hoverEffect) ? hoverEffect : "none",
    // Without an override the inline anchor inherits text alignment from its wrapper.
    labelAlign: styles.align ?? position,
  } as const;
}

export type TypographySource = "text" | "button" | "caption";

export function getTypographySource(element: CanvasElement, source: TypographySource) {
  if (source === "caption") {
    return { styles: element.captionTypography ?? {}, defaults: CAPTION_TYPOGRAPHY_DEFAULTS };
  }
  if (source === "button") {
    const styles = { ...element.styles, align: getButtonValues(element).labelAlign };
    return { styles, defaults: BUTTON_TYPOGRAPHY_DEFAULTS };
  }
  return { styles: element.styles, defaults: getTextDefaults(element.textRole) };
}
