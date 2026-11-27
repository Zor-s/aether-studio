/** Human-readable labels shared by the editor; stored block types stay stable. */
export const BLOCK_LABELS: Record<string, string> = {
  section: "Section",
  "grid-2": "Columns",
  grid: "Columns",
  container: "Group",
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
