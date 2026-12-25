import type { CanvasElement, TextRole, TypographyStyles } from "@/types/builder";

type TextStyles = CanvasElement["styles"];
const typeStyleKeys = ["fontSize", "fontWeight", "lineHeight"] as const;
export type TypographyStyleKey = keyof TypographyStyles;
export type TypographyDefaults = Record<typeof typeStyleKeys[number], string>;

export const DEFAULT_TEXT_BORDER_COLOR = "#dedee3";

export const TEXT_ROLE_OPTIONS: { value: TextRole; label: string }[] = [
  { value: "p", label: "Paragraph" },
  { value: "h1", label: "Heading 1" },
  { value: "h2", label: "Heading 2" },
  { value: "h3", label: "Heading 3" },
];

export const TEXT_LINE_HEIGHTS = {
  tight: { label: "Tight", value: "1.25" },
  normal: { label: "Normal", value: "1.5" },
  relaxed: { label: "Relaxed", value: "1.625" },
};

export const BUTTON_TYPOGRAPHY_DEFAULTS: TypographyDefaults = {
  fontSize: "text-md", fontWeight: "font-semibold", lineHeight: "normal",
};

export const CAPTION_TYPOGRAPHY_DEFAULTS: TypographyDefaults = {
  fontSize: "0.875rem",
  fontWeight: "inherit",
  lineHeight: "1.4",
};

const roleDefaults = {
  p: { fontSize: "text-md", fontWeight: "font-normal", lineHeight: "relaxed" },
  h1: { fontSize: "text-3xl", fontWeight: "font-semibold", lineHeight: "tight" },
  h2: { fontSize: "text-2xl", fontWeight: "font-semibold", lineHeight: "tight" },
  h3: { fontSize: "text-xl", fontWeight: "font-semibold", lineHeight: "tight" },
} as const;

export function readTextRole(value: unknown): TextRole | undefined {
  return typeof value === "string" && Object.hasOwn(roleDefaults, value) ? value as TextRole : undefined;
}

export function getTextTag(role: unknown) {
  return readTextRole(role) ?? "p";
}

export function getTextDefaults(role: unknown): TypographyDefaults {
  const textRole = readTextRole(role);
  // Older drafts without a text role used medium-weight paragraphs by default.
  return textRole ? roleDefaults[textRole] : { ...roleDefaults.p, fontWeight: "font-medium" };
}

export function changeTextRole(element: CanvasElement, value: string): Pick<CanvasElement, "textRole"> & { styles?: TextStyles } | undefined {
  const textRole = readTextRole(value);
  const currentRole = readTextRole(element.textRole);
  if (!textRole || textRole === (currentRole ?? "p")) return;

  const { fontSize, fontWeight } = element.styles;
  const wasStarterSize = !currentRole && (fontSize === "text-sm" || fontSize === "text-md");
  if (!wasStarterSize) return { textRole };

  // Older starters stored their paragraph size as an override.
  const styles = { ...element.styles };
  delete styles.fontSize;
  if (fontSize === "text-md" && fontWeight === "font-normal") delete styles.fontWeight;
  return { textRole, styles };
}

export function hasTextTypeOverrides(styles: TextStyles) {
  return typeStyleKeys.some(key => styles[key] !== undefined);
}

export function clearTextTypeOverrides(styles: TextStyles): TextStyles {
  const cleared = { ...styles };
  for (const key of typeStyleKeys) delete cleared[key];
  return cleared;
}

export function readTextLineHeight(value: unknown) {
  return typeof value === "string" && Object.hasOwn(TEXT_LINE_HEIGHTS, value)
    ? value as keyof typeof TEXT_LINE_HEIGHTS : undefined;
}

function readStyleString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

export function readTypographyStyles(value: unknown): TypographyStyles {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  const { fontFamily, fontSize, fontWeight, lineHeight, align, color } = value as Record<string, unknown>;
  // Keep older raw CSS sizes and weights, including values stored as numbers.
  const size = typeof fontSize === "number" && Number.isFinite(fontSize) ? `${fontSize}px` : readStyleString(fontSize);
  const weight = typeof fontWeight === "number" && Number.isFinite(fontWeight) ? String(fontWeight) : readStyleString(fontWeight);
  const lineHeightToken = readTextLineHeight(lineHeight);
  const family = readStyleString(fontFamily);
  const textColor = readStyleString(color);
  return {
    ...(family ? { fontFamily: family } : {}),
    ...(size ? { fontSize: size } : {}),
    ...(weight ? { fontWeight: weight } : {}),
    ...(lineHeightToken ? { lineHeight: lineHeightToken } : {}),
    ...(align === "left" || align === "center" || align === "right" ? { align } : {}),
    ...(textColor ? { color: textColor } : {}),
  };
}

export function getTypographyValues(styles: TypographyStyles, defaults: TypographyDefaults) {
  return {
    align: styles.align ?? "left",
    fontSize: styles.fontSize || defaults.fontSize,
    fontWeight: styles.fontWeight || defaults.fontWeight,
    lineHeight: readTextLineHeight(styles.lineHeight) ?? defaults.lineHeight,
  };
}

export function updateTypographyStyle<T extends TypographyStyles>(styles: T, key: TypographyStyleKey, value: string): T {
  const patch = readTypographyStyles({ [key]: value });
  const next = { ...styles, ...patch };
  if (!Object.hasOwn(patch, key)) delete next[key];
  return next;
}
