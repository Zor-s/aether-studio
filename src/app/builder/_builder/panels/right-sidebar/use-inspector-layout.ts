import { createContext, useLayoutEffect, useState, type RefObject } from "react";
import type { CanvasElement, PageSettings } from "@/types/builder";
import { valuesEqual } from "../../state/value-equality";
import { getLayoutSpace, type InspectorLayout } from "./option-visibility";

export const InspectorLayoutContext = createContext<InspectorLayout>({});

// Inspect only the selected block's own content. Nested blocks have their own settings.
const textSelector = ":scope > :is(p,h1,h2,h3,h4,h5,h6)";
const buttonSelector = ":scope > :is(a,button)";
const imageSelector = ":scope > figure > .aether-image-wrap";
const contentSelector = [textSelector, buttonSelector, ":scope > figure"].join(", ");

const px = (value: string) => parseFloat(value) || 0;
const contentHeight = (node: HTMLElement, css: CSSStyleDeclaration) =>
  node.clientHeight - px(css.paddingTop) - px(css.paddingBottom);
const contentWidth = (node: HTMLElement, css: CSSStyleDeclaration) =>
  node.clientWidth - px(css.paddingLeft) - px(css.paddingRight);

function measureContainer(node: HTMLElement, children: HTMLElement[]): InspectorLayout {
  const css = getComputedStyle(node);
  const height = contentHeight(node, css);
  const width = contentWidth(node, css);
  const column = css.display === "flex" && css.flexDirection === "column";
  const boxes = children.map(child => {
    const style = getComputedStyle(child);
    const rect = child.getBoundingClientRect();
    const marginLeft = px(style.marginLeft);
    // Stretched boxes may all have the same height despite differing contents.
    // Keep alignment available for nested groups whose natural size is unknown.
    const content = child.querySelector<HTMLElement>(contentSelector);
    const stretched = css.alignItems === "stretch" && (column ? !child.style.width :
      !child.style.height && (!content || content.offsetHeight < contentHeight(child, style) - 1));
    return {
      left: child.offsetLeft - marginLeft,
      width: rect.width + marginLeft + px(style.marginRight),
      height: rect.height + px(style.marginTop) + px(style.marginBottom),
      stretched,
    };
  });
  return getLayoutSpace(column, width, height, px(css.rowGap), boxes);
}

function canAlignText(text: HTMLElement) {
  const range = document.createRange();
  range.selectNodeContents(text);
  return range.getClientRects().length > 1 ||
    range.getBoundingClientRect().width < contentWidth(text, getComputedStyle(text)) - 1;
}

function measure(node: HTMLElement, children: HTMLElement[]): InspectorLayout {
  const parent = node.parentElement;
  const result: InspectorLayout = {
    stacked: node.dataset.stacked === "true",
    freeParent: parent?.dataset.freeLayout === "true",
  };
  if (parent && result.freeParent) {
    const css = getComputedStyle(node);
    const available = contentHeight(parent, getComputedStyle(parent));
    result.canMoveVertically = available > node.offsetHeight + px(css.marginTop) + px(css.marginBottom) + 1;
  }
  if (children.length && !node.dataset.freeLayout) {
    Object.assign(result, measureContainer(node, children));
  }
  const image = node.querySelector<HTMLElement>(imageSelector);
  if (image) result.canPositionImage = image.getBoundingClientRect().width < contentWidth(node, getComputedStyle(node)) - 1;
  const text = node.querySelector<HTMLElement>(textSelector);
  if (text) result.canAlignText = canAlignText(text);
  const button = node.querySelector<HTMLElement>(buttonSelector);
  if (button) {
    result.canPositionButton = button.offsetWidth < contentWidth(node, getComputedStyle(node)) - 1;
    result.canAlignButtonLabel = canAlignText(button);
  }
  return result;
}

/** One observer for the selected block, shared by the inspector and the Edit drawer. */
export function useInspectorLayout(
  root: RefObject<HTMLElement | null>, selected: CanvasElement | null, elements: CanvasElement[], page: PageSettings,
) {
  const [snapshot, setSnapshot] = useState<{ id: string; layout: InspectorLayout }>();
  useLayoutEffect(() => {
    if (!selected || typeof ResizeObserver === "undefined") return;
    const node = root.current?.querySelector<HTMLElement>(`[data-canvas-block-id="${CSS.escape(selected.id)}"]`);
    if (!node) return;
    const children = Array.from(node.querySelectorAll<HTMLElement>(":scope > [data-canvas-block-id]"));
    const update = () => {
      const layout = measure(node, children);
      setSnapshot(previous => previous?.id === selected.id && valuesEqual(previous.layout, layout)
        ? previous : { id: selected.id, layout });
    };
    const resize = new ResizeObserver(update);
    const attributes = new MutationObserver(update);
    for (const block of [node, node.parentElement]) {
      if (!block) continue;
      resize.observe(block);
      attributes.observe(block, { attributes: true, attributeFilter: ["data-stacked", "data-free-layout"] });
    }
    for (const child of children) {
      resize.observe(child);
      const content = child.querySelector(contentSelector);
      if (content) resize.observe(content);
    }
    const contents = node.querySelectorAll([textSelector, buttonSelector, imageSelector].join(", "));
    for (const content of contents) resize.observe(content);
    document.fonts?.addEventListener("loadingdone", update);
    return () => {
      document.fonts?.removeEventListener("loadingdone", update);
      resize.disconnect();
      attributes.disconnect();
    };
  }, [root, selected, elements, page]);
  return snapshot && snapshot.id === selected?.id ? snapshot.layout : {};
}
