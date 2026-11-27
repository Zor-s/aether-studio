import type { PageSettings } from "@/types/builder";
import { hasPageSidePadding } from "@/lib/spacing";

/** Authored page viewport rules, shared by the editor and exported CSS. */
export type ResponsiveDevice = "desktop" | "tablet" | "mobile";
export const MOBILE_MAX_WIDTH = 640;
export const TABLET_MAX_WIDTH = 1024;
export const DEVICE_FRAME_BORDER = 8;
export const DEVICE_WIDTHS = { desktop: 1280, tablet: 768, mobile: 375 } as const;
export const DEVICE_RESIZE_LIMITS = {
  mobile: { min: 320, max: 640 },
  tablet: { min: 480, max: 1280 },
} as const;

export function getResponsiveDevice(width: number): ResponsiveDevice {
  if (!Number.isFinite(width) || width <= 0) return "desktop";
  if (width <= MOBILE_MAX_WIDTH) return "mobile";
  if (width <= TABLET_MAX_WIDTH) return "tablet";
  return "desktop";
}

export function clampDeviceWidth(width: number, device: "tablet" | "mobile"): number {
  const { min, max } = DEVICE_RESIZE_LIMITS[device];
  return Number.isFinite(width) ? Math.max(min, Math.min(max, Math.round(width))) : DEVICE_WIDTHS[device];
}

/** Avoid an otherwise empty scrollbar strip on edge-to-edge pages. */
export function getPageScrollbarGutter(settings: Pick<PageSettings, "widthMode" | "padding">): "auto" | "stable" {
  return settings.widthMode === "full" && !hasPageSidePadding(settings.padding) ? "auto" : "stable";
}
