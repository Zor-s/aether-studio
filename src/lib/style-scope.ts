import { resolvePageSettings } from "./styles/effective-settings";
import type { CanvasElement, PageSettings } from "@/types/builder";
import { isUrlImage } from "@/lib/image-block";
export type ElementStyleKey = keyof CanvasElement["styles"];

export function updateElementStyle(
  styles: CanvasElement["styles"],
  key: ElementStyleKey,
  value: string,
): CanvasElement["styles"] {
  return { ...styles, [key]: value };
}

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
    resolvePageSettings(settings).fontFamily,
    ...elements.map(element => {
      if (!isUrlImage(element)) return element.styles.fontFamily;
      return element.caption?.trim() ? element.captionTypography?.fontFamily : undefined;
    }),
  ];
  return [...new Set(families.filter((font): font is string => !usesInheritedTextStyle(font)))];
}

export function fontStylesheet(families: string[], preview = false) {
  if (!families.length) return "";
  const weights = preview ? "" : ":wght@300;400;500;600;700;800";
  const query = families.map(font => encodeURIComponent(font) + weights).join("&family=");
  return `https://fonts.googleapis.com/css2?family=${query}&display=swap`;
}
