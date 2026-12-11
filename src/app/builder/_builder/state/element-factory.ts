import type { CanvasElement } from "@/types/builder";
import { isUrlImage } from "@/lib/image-block";
import { createElementId } from "./element-id";

export const TEXT_BLOCK_TYPE = "paragraph";

export const BUILDER_BLOCKS = [
  { type: TEXT_BLOCK_TYPE, label: "Text", category: "basic", description: "A few lines of text.", keywords: "body copy" },
  { type: "image", label: "Image", category: "media", description: "An image from a URL.", keywords: "photo picture media" },
] as const;

export type BuilderBlockType = typeof BUILDER_BLOCKS[number]["type"];

export function isBuilderBlock(element: CanvasElement): boolean {
  return element.type === TEXT_BLOCK_TYPE || isUrlImage(element);
}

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

export function createBuilderElement(type: BuilderBlockType): CanvasElement {
  if (type === "image") {
    return { id: createElementId(), type, category: "media", content: "", imageMode: "url", styles: {} };
  }
  return {
    id: createElementId(),
    type: TEXT_BLOCK_TYPE,
    textRole: "p",
    category: "basic",
    content: "Tell your story here.",
    styles: { ...DEFAULT_TEXT_STYLES },
  };
}
