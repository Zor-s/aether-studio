import { updateElementStyle, type ElementStyleKey } from "@/lib/style-scope";
import { DEFAULT_TEXT_BORDER_COLOR } from "@/lib/text-presentation";
import type { CanvasElement } from "@/types/builder";

export type UpdateBlock = (id: string, updates: Partial<CanvasElement>) => void;

export interface StyleControls {
  getStyleValue: (key: ElementStyleKey) => string;
  handleStyleChange: (key: ElementStyleKey, value: string) => void;
}

export function createStyleControls({ id, styles }: CanvasElement, onUpdate: UpdateBlock): StyleControls {
  const getStyleValue = (key: ElementStyleKey) => String(styles[key] ?? "");

  const handleStyleChange = (key: ElementStyleKey, value: string) => {
    let nextStyles = updateElementStyle(styles, key, value);
    const enablesBorder = key === "borderStyle" && value !== "none";
    if ((enablesBorder || key === "borderColor") && styles.borderWidth === undefined) {
      nextStyles = updateElementStyle(nextStyles, "borderWidth", "1");
    }
    if (enablesBorder && !styles.borderColor) {
      nextStyles = updateElementStyle(nextStyles, "borderColor", DEFAULT_TEXT_BORDER_COLOR);
    }
    onUpdate(id, { styles: nextStyles });
  };

  return { getStyleValue, handleStyleChange };
}
