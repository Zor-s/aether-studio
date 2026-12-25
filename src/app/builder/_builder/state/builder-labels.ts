/** Human-readable labels shared by the editor; stored block types stay stable. */
export const BLOCK_LABELS: Record<string, string> = {
  section: "Section",
  "grid-2": "Columns",
  grid: "Columns",
  container: "Container",
  headline: "Heading",
  subheading: "Subheading",
  paragraph: "Text",
  blockquote: "Quote",
  list: "List",
  button: "Button",
  divider: "Divider",
  image: "Image",
};

export function getBlockLabel(type: string): string {
  return Object.hasOwn(BLOCK_LABELS, type) ? BLOCK_LABELS[type] : "Block";
}

// Shared with Builder Help and the walkthrough so instructions match the inspector.
export const INSPECTOR_TITLES = {
  pageLayout: "Layout",
  pageTheme: "Fonts & colors",
  pageTitle: "Page title",
  titleAndReset: "Title & reset",
  typography: "Typography",
  spacing: "Spacing",
  border: "Border",
  bordersAndEffects: "Borders & effects",
  imageLayout: "Size & position",
  imageLink: "Image link",
  buttonContent: "Label & link",
  buttonLayout: "Size & position",
  containerLayout: "Layout",
  freePosition: "Free position",
  size: "Size",
  background: "Background",
  effects: "Effects",
  fillBorderEffects: "Fill, border & effects",
  fillAndBorder: "Background & border",
  imageContent: "Content",
} as const;
