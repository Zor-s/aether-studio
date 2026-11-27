import type { CanvasElement, PageSettings } from "@/types/builder";
import type { ResponsiveDevice } from "@/lib/responsive";

export type ElementStyleKey = Exclude<keyof CanvasElement["styles"], "mobile" | "tablet">;

/** These choices change HTML structure, attributes, or class-based behavior. */
export const BASE_ONLY_STYLE_KEYS = new Set<ElementStyleKey>([
  "quoteVariant", "listStyleType", "startNumber", "buttonIcon", "iconPosition",
  "hoverEffect", "imageHover", "loading",
]);

export function updateStyleForDevice(
  styles: CanvasElement["styles"],
  device: ResponsiveDevice,
  key: ElementStyleKey,
  input: string
): CanvasElement["styles"] {
  const value = key === "startNumber" ? Math.max(1, Math.min(999, Math.floor(Number(input)) || 1)) : input;
  const updated = { ...styles };
  if (BASE_ONLY_STYLE_KEYS.has(key)) {
    Object.assign(updated, { [key]: value });
    // Editing a shared choice also removes old per-size values from saved drafts.
    for (const breakpoint of ["tablet", "mobile"] as const) {
      if (!updated[breakpoint]) continue;
      const overrides = { ...updated[breakpoint] };
      delete overrides[key];
      if (Object.keys(overrides).length) updated[breakpoint] = overrides;
      else delete updated[breakpoint];
    }
  } else if (device === "desktop") {
    Object.assign(updated, { [key]: value });
  } else {
    updated[device] = { ...updated[device], [key]: value };
  }
  return updated;
}

export const TEXT_COLOR_BLOCKS = new Set(["headline", "subheading", "paragraph", "blockquote", "list"]);

export function usesInheritedTextStyle(value?: string): boolean {
  return !value?.trim() || value.trim().toLowerCase() === "inherit";
}

export function formatFontFamily(value?: string): string {
  if (!value || usesInheritedTextStyle(value)) return "inherit";
  const family = value.trim().replace(/['"\\<>\n\r\f]/g, (character) => `\\${character.charCodeAt(0).toString(16)} `);
  return `'${family}', sans-serif`;
}

export function collectPageFonts(elements: CanvasElement[], settings: PageSettings): string[] {
  const families = [
    settings.fontFamily || "Inter",
    ...elements.flatMap(({ styles }) => [styles.fontFamily, styles.tablet?.fontFamily, styles.mobile?.fontFamily]),
  ];
  return [...new Set(families.filter((font): font is string => !usesInheritedTextStyle(font)))];
}
