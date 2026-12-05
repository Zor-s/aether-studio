import { getTextRuns } from "@/lib/text-marks";
import type { TextContent } from "@/types/builder";

export interface InlineSelection {
  start: number;
  end: number;
  backward?: boolean;
}

export function readInlineSelection(editor: HTMLElement): InlineSelection | undefined {
  const selection = editor.ownerDocument.getSelection();
  if (!selection?.rangeCount || !editor.contains(selection.anchorNode) || !editor.contains(selection.focusNode)) return;
  const range = selection.getRangeAt(0);
  const prefix = range.cloneRange();
  prefix.selectNodeContents(editor);
  prefix.setEnd(range.startContainer, range.startOffset);
  const start = prefix.toString().length;
  return {
    start,
    end: start + range.toString().length,
    backward: !range.collapsed && (selection.anchorNode !== range.startContainer || selection.anchorOffset !== range.startOffset),
  };
}

function locateInlineOffset(editor: HTMLElement, offset: number): [Node, number] {
  const walker = editor.ownerDocument.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const length = node.textContent?.length ?? 0;
    if (offset <= length) return [node, offset];
    offset -= length;
  }
  return [editor, editor.childNodes.length];
}

export function restoreInlineSelection(editor: HTMLElement, { start, end, backward }: InlineSelection) {
  const anchor = locateInlineOffset(editor, backward ? end : start);
  const focus = locateInlineOffset(editor, backward ? start : end);
  editor.ownerDocument.getSelection()?.setBaseAndExtent(...anchor, ...focus);
}

export function createInlineRange(editor: HTMLElement, { start, end }: InlineSelection) {
  const range = editor.ownerDocument.createRange();
  range.setStart(...locateInlineOffset(editor, start));
  range.setEnd(...locateInlineOffset(editor, end));
  return range;
}

export function highlightInlineSelection(editor: HTMLElement, selection: InlineSelection) {
  if (selection.start === selection.end || typeof Highlight === "undefined" || !globalThis.CSS?.highlights) return;

  const range = createInlineRange(editor, selection);
  const registry = CSS.highlights;
  const name = "aether-text-selection";
  registry.set(name, new Highlight(range));
  return () => { registry.delete(name); };
}

export function positionInlineToolbar(editor: HTMLElement, toolbar: HTMLElement, selection: InlineSelection) {
  const origin = toolbar.offsetParent;
  const canvas = editor.closest("[data-canvas-scroll]");
  if (!origin || !canvas) return;

  const container = origin.getBoundingClientRect();
  const bounds = canvas.getBoundingClientRect();
  const range = createInlineRange(editor, selection);
  const firstLine = Array.from(range.getClientRects()).find(line => line.width > 0 && line.bottom > bounds.top && line.top < bounds.bottom);
  if (!firstLine) {
    toolbar.style.opacity = "0";
    toolbar.style.pointerEvents = "none";
    return;
  }
  toolbar.style.opacity = "";
  toolbar.style.pointerEvents = "";

  const gap = 9;
  const topLimit = bounds.top + 4;
  const bottomLimit = bounds.bottom - toolbar.offsetHeight - 4;
  const above = firstLine.top - toolbar.offsetHeight - gap;
  const below = range.getBoundingClientRect().bottom + gap;
  const top = above >= topLimit ? above : Math.max(topLimit, Math.min(below, bottomLimit));
  const right = Math.min(container.right, bounds.right);
  const left = Math.max(container.left, bounds.left, Math.min(firstLine.left - 16, right - toolbar.offsetWidth));
  const anchor = firstLine.left + Math.min(16, firstLine.width / 2);
  toolbar.dataset.placement = top === above ? "above" : top === below ? "below" : "clamped";
  toolbar.style.setProperty("--format-arrow-x", `${Math.max(10, Math.min(anchor - left, toolbar.offsetWidth - 10))}px`);
  toolbar.style.left = `${left - container.left}px`;
  toolbar.style.top = `${top - container.top}px`;
}

// Browser edits are reconciled to this DOM. Only the text and ranges are saved.
export function renderInlineText(editor: HTMLElement, { content, textMarks }: TextContent) {
  const document = editor.ownerDocument;
  const fragment = document.createDocumentFragment();
  const wrap = (tag: string, child: Node) => {
    const wrapper = document.createElement(tag);
    wrapper.append(child);
    return wrapper;
  };
  for (const { text, bold, italic, href } of getTextRuns(content, textMarks)) {
    let node: Node = document.createTextNode(text);
    if (bold) node = wrap("strong", node);
    if (italic) node = wrap("em", node);
    if (href) {
      const link = wrap("span", node);
      link.className = "underline";
      node = link;
    }
    fragment.append(node);
  }
  // The final break gives the empty last line a caret without adding saved text.
  if (!content || content.endsWith("\n")) fragment.append(document.createElement("br"));
  editor.replaceChildren(fragment);
}
