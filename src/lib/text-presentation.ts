import type { CanvasElement, TextRole } from "@/types/builder";

type TextStyles = CanvasElement["styles"];
const typeStyleKeys = ["fontSize", "fontWeight", "lineHeight"] as const;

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

const roleDefaults = {
  p: { fontSize: "text-md", fontWeight: "font-normal", lineHeight: "relaxed" },
  h1: { fontSize: "text-3xl", fontWeight: "font-semibold", lineHeight: "tight" },
  h2: { fontSize: "text-2xl", fontWeight: "font-semibold", lineHeight: "tight" },
  h3: { fontSize: "text-xl", fontWeight: "font-semibold", lineHeight: "tight" },
} as const;

export function readTextRole(value: unknown): TextRole | undefined {
  return typeof value === "string" && Object.hasOwn(roleDefaults, value) ? value as TextRole : undefined;
}

export function getTextDefaults(role: unknown) {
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
  return [styles, styles.tablet, styles.mobile].some(scope =>
    scope && typeStyleKeys.some(key => scope[key] !== undefined));
}

export function clearTextTypeOverrides(styles: TextStyles): TextStyles {
  const cleared = { ...styles };
  for (const key of typeStyleKeys) delete cleared[key];
  for (const device of ["tablet", "mobile"] as const) {
    if (!cleared[device]) continue;
    const overrides = { ...cleared[device] };
    for (const key of typeStyleKeys) delete overrides[key];
    if (Object.keys(overrides).length) cleared[device] = overrides;
    else delete cleared[device];
  }
  return cleared;
}

export function readTextLineHeight(value?: string) {
  return value && Object.hasOwn(TEXT_LINE_HEIGHTS, value) ? value as keyof typeof TEXT_LINE_HEIGHTS : undefined;
}
