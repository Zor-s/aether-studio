import type { CanvasElement } from "@/types/builder";
import { createElementId } from "./element-id";

export const TEXT_BLOCK_TYPE = "paragraph";

const DEFAULT_TEXT_STYLES: CanvasElement["styles"] = {
  margin: "all space-none",
  padding: "all space-none",
  align: "left",
};

export const INITIAL_ELEMENTS: CanvasElement[] = [{
  id: "el-2",
  type: TEXT_BLOCK_TYPE,
  textRole: "p",
  category: "basic",
  content: "Designer and maker. Here’s a little of what I do.",
  styles: { ...DEFAULT_TEXT_STYLES },
}];

export function createTextElement(): CanvasElement {
  return {
    id: createElementId(),
    type: TEXT_BLOCK_TYPE,
    textRole: "p",
    category: "basic",
    content: "Tell your story here.",
    styles: { ...DEFAULT_TEXT_STYLES },
  };
}
