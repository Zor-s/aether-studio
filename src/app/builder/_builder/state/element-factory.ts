import type { CanvasElement } from "@/types/builder";
import { isUrlImage } from "@/lib/image-block";
import { createElementId } from "./element-id";

export const TEXT_BLOCK_TYPE = "paragraph";

export const BUILDER_BLOCKS = [
  { type: TEXT_BLOCK_TYPE, label: "Text", category: "basic", description: "A few lines of text.", keywords: "body copy" },
  { type: "image", label: "Image", category: "media", description: "An image from a URL.", keywords: "photo picture media" },
  { type: "button", label: "Button", category: "basic", description: "Link button", keywords: "action cta url" },
  { type: "container", label: "Container", category: "layout", description: "Group blocks", keywords: "layout stack row column flex grid free wrap group" },
] as const;

export type BuilderBlockType = typeof BUILDER_BLOCKS[number]["type"];

export function isBuilderBlock(element: CanvasElement): boolean {
  return element.type === TEXT_BLOCK_TYPE || isUrlImage(element)
    || (element.blockVersion === 1 && (element.type === "button" || element.type === "container"));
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
  if (type === "container") {
    return {
      id: createElementId(), type, blockVersion: 1, category: "layout", content: "",
      styles: { direction: "column", responsive: "stack", justify: "start", alignItems: "stretch", gap: "space-md", padding: "all space-md" },
    };
  }
  if (type === "button") {
    return {
      id: createElementId(), type, blockVersion: 1, category: "basic", content: "Learn more",
      styles: {
        align: "center", color: "#ffffff", backgroundColor: "#02577a",
        padding: "sides space-sm space-lg space-sm space-lg", borderRadius: "rounded-lg",
      },
    };
  }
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
