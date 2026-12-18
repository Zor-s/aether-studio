import type { CanvasElement, PageSettings } from "@/types/builder";
import { readTextMarks } from "@/lib/text-marks";
import { readTextRole, readTypographyStyles } from "@/lib/text-presentation";
import { isUrlImage, readImageFields } from "@/lib/image-block";
import { TEXT_BLOCK_TYPE } from "../state/element-factory";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function readElements(value: unknown): CanvasElement[] | null {
  if (!Array.isArray(value)) return null;
  const ids = new Set<string>();
  for (const element of value) {
    if (!isRecord(element) || typeof element.id !== "string" || !element.id || ids.has(element.id)
      || typeof element.type !== "string" || typeof element.content !== "string"
      || !["layout", "basic", "media", "forms"].includes(String(element.category))
      || !isRecord(element.styles)
      || (element.parentId !== undefined && typeof element.parentId !== "string")) return null;
    ids.add(element.id);
    for (const [key, style] of Object.entries(element.styles)) {
      // Older drafts may carry device overrides. Keep the base styling and ignore those keys.
      if (key === "mobile" || key === "tablet" || style === undefined) continue;
      if (typeof style !== "string" && typeof style !== "number") return null;
    }
  }
  return recoverBuilderBlocks(value as CanvasElement[], ids);
}

function readBaseStyles(styles: CanvasElement["styles"]): CanvasElement["styles"] {
  const base = { ...styles } as CanvasElement["styles"] & { mobile?: unknown; tablet?: unknown };
  delete base.mobile;
  delete base.tablet;
  return base;
}

function readTextBlockStyles(styles: CanvasElement["styles"]): CanvasElement["styles"] {
  const base = readBaseStyles(styles);
  const { fontFamily, fontSize, fontWeight, lineHeight, align, color } = base;
  const input = { fontFamily, fontSize, fontWeight, lineHeight, align, color };
  const typography = readTypographyStyles(input);
  for (const key of Object.keys(input) as (keyof typeof input)[]) {
    if (typography[key] === undefined) delete base[key];
  }
  return Object.assign(base, typography);
}

// Flatten in visual order, including supported blocks from orphaned or cyclic layouts.
function recoverBuilderBlocks(elements: CanvasElement[], ids: Set<string>): CanvasElement[] {
  const children = new Map<string | undefined, CanvasElement[]>();
  for (const element of elements) {
    const parentId = element.parentId && ids.has(element.parentId) ? element.parentId : undefined;
    const siblings = children.get(parentId) ?? [];
    siblings.push(element);
    children.set(parentId, siblings);
  }

  const blocks: CanvasElement[] = [];
  const visited = new Set<string>();
  const visit = (roots: CanvasElement[]) => {
    const stack = roots.slice().reverse();
    while (stack.length) {
      const element = stack.pop()!;
      if (visited.has(element.id)) continue;
      visited.add(element.id);
      if (element.type === TEXT_BLOCK_TYPE) {
        const { id, name, content } = element;
        const styles = readTextBlockStyles(element.styles);
        const textRole = readTextRole(element.textRole);
        const textMarks = readTextMarks(content, element.textMarks);
        blocks.push({
          id, ...(typeof name === "string" ? { name } : {}), type: TEXT_BLOCK_TYPE, category: "basic", content, styles,
          ...(textRole ? { textRole } : {}),
          ...(textMarks.length ? { textMarks } : {}),
        });
      } else if (isUrlImage(element)) {
        const { id, name } = element;
        const { captionAlign, captionColor, ...styles } = readBaseStyles(element.styles) as CanvasElement["styles"] & {
          captionAlign?: unknown;
          captionColor?: unknown;
        };
        const captionTypography = readTypographyStyles({
          align: captionAlign, color: captionColor,
          ...readTypographyStyles(element.captionTypography),
        });
        const { src, alt, caption, link, linkTarget, linkLabel } = readImageFields(element);
        blocks.push({
          id, ...(typeof name === "string" ? { name } : {}), type: "image", imageMode: "url", category: "media", content: "", styles,
          ...(src ? { src } : {}), ...(typeof element.alt === "string" ? { alt } : {}),
          ...(typeof element.caption === "string" ? { caption: caption ?? "" } : {}),
          ...(Object.keys(captionTypography).length ? { captionTypography } : {}),
          ...(link ? { link } : {}),
          ...(link && linkLabel ? { imageLinkLabel: linkLabel } : {}),
          ...(link && linkTarget === "_blank" ? { linkTarget } : {}),
        });
      }
      const nested = children.get(element.id) ?? [];
      for (let index = nested.length - 1; index >= 0; index--) stack.push(nested[index]);
    }
  };

  visit(children.get(undefined) ?? []);
  visit(elements);
  return blocks;
}

export function readSettings(value: unknown, defaults: PageSettings): PageSettings | null {
  if (!isRecord(value)) return null;
  // Drafts from before the gap was saved used 24 px.
  const result = { ...defaults, gap: "space-lg", themePalette: { ...defaults.themePalette } };
  for (const key of Object.keys(defaults) as (keyof PageSettings)[]) {
    if (key === "themePalette" || value[key] === undefined) continue;
    if (typeof value[key] !== "string") return null;
    if (key === "widthMode" && !["boxed-md", "boxed-lg", "boxed-xl", "full"].includes(value[key])) return null;
    Object.assign(result, { [key]: value[key] });
  }
  if (value.themePalette !== undefined) {
    if (!isRecord(value.themePalette)) return null;
    for (const key of Object.keys(defaults.themePalette) as (keyof PageSettings["themePalette"])[]) {
      const color = value.themePalette[key];
      if (color === undefined) continue;
      if (typeof color !== "string") return null;
      result.themePalette[key] = color;
    }
  }
  return result;
}
