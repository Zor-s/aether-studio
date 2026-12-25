import { NEW_BORDER_WIDTH } from "@/lib/styles/effective-settings";
import { updateElementStyle, type ElementStyleKey } from "@/lib/style-scope";
import { DEFAULT_TEXT_BORDER_COLOR } from "@/lib/text-presentation";
import type { CanvasElement } from "@/types/builder";

export type UpdateBlock = (id: string, updates: Partial<CanvasElement>) => void;

export interface StyleControls {
  handleStyleChange: (key: ElementStyleKey, value: string) => void;
}

export function createStyleControls({ id, styles }: CanvasElement, onUpdate: UpdateBlock): StyleControls {
  const handleStyleChange = (key: ElementStyleKey, value: string) => {
    let nextStyles = updateElementStyle(styles, key, value);
    if (key === "direction" && !nextStyles.responsive) nextStyles.responsive = "stack";
    if (key === "backgroundImage" && !value) delete nextStyles.backgroundImage;
    const enablesBorder = key === "borderStyle" && value !== "none";
    if (enablesBorder && (!styles.borderStyle || styles.borderStyle === "none") && styles.borderWidth === undefined) {
      nextStyles = updateElementStyle(nextStyles, "borderWidth", NEW_BORDER_WIDTH);
    }
    if (enablesBorder && !styles.borderColor) {
      nextStyles = updateElementStyle(nextStyles, "borderColor", DEFAULT_TEXT_BORDER_COLOR);
    }
    onUpdate(id, { styles: nextStyles });
  };

  return { handleStyleChange };
}
