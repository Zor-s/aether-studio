import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { moveTextMarks } from "@/lib/text-marks";
import type { TextContent, TextMark } from "@/types/builder";
import { valuesEqual } from "../state/value-equality";
import { readInlineSelection, renderInlineText, restoreInlineSelection, type InlineSelection } from "./inline-text-dom";

interface EditSnapshot {
  draft: TextContent;
  selection: InlineSelection;
}

export function useInlineTextSurface(initial: TextContent, initialCaret: number | undefined, onInput: (value: TextContent) => void) {
  const inputRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState(initial);
  const draftRef = useRef(initial);
  const [selection, setSelection] = useState<InlineSelection>(() => {
    const caret = initialCaret ?? initial.content.length;
    return { start: caret, end: caret };
  });
  const selectionRef = useRef<InlineSelection>(selection);
  const beforeInput = useRef<InlineSelection | undefined>(undefined);
  const composing = useRef(false);
  const history = useRef<{ undo: EditSnapshot[]; redo: EditSnapshot[]; group?: string; time?: number }>({ undo: [], redo: [] });

  const select = (next: InlineSelection) => {
    selectionRef.current = next;
    setSelection(previous => valuesEqual(previous, next) ? previous : next);
  };

  const apply = (next: TextContent, range: InlineSelection) => {
    const editor = inputRef.current;
    if (!editor) return;
    const changed = !valuesEqual(draftRef.current, next);
    draftRef.current = next;
    renderInlineText(editor, next);
    if (editor.ownerDocument.activeElement === editor) restoreInlineSelection(editor, range);
    select(range);
    if (changed) {
      setDraft(next);
      onInput(next);
    }
  };

  const record = (next: TextContent, range: InlineSelection, group?: string) => {
    const state = history.current;
    if (!valuesEqual(draftRef.current, next)) {
      const time = Date.now();
      if (!group || group !== state.group || time - (state.time ?? 0) > 750) {
        state.undo.push({ draft: draftRef.current, selection: beforeInput.current ?? selectionRef.current });
      }
      state.redo = [];
      state.group = group;
      state.time = time;
    }
    beforeInput.current = undefined;
    apply(next, range);
  };

  const travel = (redo: boolean) => {
    const state = history.current;
    const [from, to] = redo ? [state.redo, state.undo] : [state.undo, state.redo];
    const previous = from.pop();
    if (!previous) return;
    to.push({ draft: draftRef.current, selection: selectionRef.current });
    state.group = undefined;
    beforeInput.current = undefined;
    apply(previous.draft, previous.selection);
  };

  const focusSelection = () => {
    const editor = inputRef.current;
    if (!editor) return;
    editor.focus({ preventScroll: true });
    restoreInlineSelection(editor, selectionRef.current);
  };

  const commitText = (content: string, range: InlineSelection, group?: string) => {
    const previous = draftRef.current;
    const marks = moveTextMarks(previous.content, content, previous.textMarks ?? [], range.start);
    record({ content, textMarks: marks.length ? marks : undefined }, range, group);
  };

  const insertText = (text: string) => {
    const editor = inputRef.current;
    const { start, end } = (editor && readInlineSelection(editor)) ?? selectionRef.current;
    beforeInput.current = { start, end };
    const content = draftRef.current.content;
    const caret = start + text.length;
    commitText(content.slice(0, start) + text + content.slice(end), { start: caret, end: caret });
  };

  const syncInput = (inputType?: string) => {
    const editor = inputRef.current;
    if (!editor || composing.current) return;
    const content = editor.textContent ?? "";
    const range = readInlineSelection(editor) ?? { start: content.length, end: content.length };
    const group = beforeInput.current?.start === beforeInput.current?.end &&
      (inputType === "insertText" || inputType === "deleteContentBackward" || inputType === "deleteContentForward") ? inputType : undefined;
    commitText(content, range, group);
  };

  const handleBeforeInput = useEffectEvent((event: InputEvent) => {
    const editor = inputRef.current;
    if (!editor || composing.current || event.isComposing) return;
    beforeInput.current = readInlineSelection(editor) ?? selectionRef.current;
    if (event.inputType === "insertParagraph" || event.inputType === "insertLineBreak") {
      event.preventDefault();
      select(beforeInput.current);
      insertText("\n");
    } else if (event.inputType === "historyUndo" || event.inputType === "historyRedo") {
      event.preventDefault();
      travel(event.inputType === "historyRedo");
    } else if (event.inputType.startsWith("format") || event.inputType === "insertFromDrop") {
      event.preventDefault();
    }
  });

  const trackSelection = () => {
    const editor = inputRef.current;
    if (!editor || editor.ownerDocument.activeElement !== editor || composing.current) return;
    const next = readInlineSelection(editor);
    if (!next) return;
    if (!valuesEqual(next, selectionRef.current)) history.current.group = undefined;
    select(next);
  };
  const handleSelectionChange = useEffectEvent(trackSelection);

  useLayoutEffect(() => {
    const editor = inputRef.current;
    if (!editor) return;
    renderInlineText(editor, draftRef.current);
    const caret = initialCaret ?? draftRef.current.content.length;
    editor.focus({ preventScroll: true });
    restoreInlineSelection(editor, { start: caret, end: caret });
    const before = (event: InputEvent) => handleBeforeInput(event);
    const changed = () => handleSelectionChange();
    editor.addEventListener("beforeinput", before);
    editor.ownerDocument.addEventListener("selectionchange", changed);
    return () => {
      editor.removeEventListener("beforeinput", before);
      editor.ownerDocument.removeEventListener("selectionchange", changed);
    };
  }, [initialCaret]);

  return {
    inputRef, draft, selection, focusSelection, travel, insertText, syncInput, composing, trackSelection,
    startComposition: () => {
      beforeInput.current = selectionRef.current;
      composing.current = true;
    },
    finishComposition: () => {
      composing.current = false;
      syncInput();
    },
    applyMarks: (marks: TextMark[]) => {
      focusSelection();
      record({ content: draftRef.current.content, textMarks: marks.length ? marks : undefined }, selectionRef.current);
    },
  };
}
