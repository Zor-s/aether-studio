"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { useTheme } from "@/components/theme-provider";
import { getSelectionMark, normalizeTextLink, setSelectionMark } from "@/lib/text-marks";
import type { TextContent } from "@/types/builder";
import { highlightInlineSelection, positionInlineToolbar } from "./inline-text-dom";
import { useInlineTextSurface } from "./use-inline-text-surface";

interface InlineTextEditorProps extends TextContent {
  initialCaret?: number;
  className: string;
  onInput: (value: TextContent) => void;
  onFinish: (save: boolean, restoreFocus?: boolean) => void;
}

const formatButton = "inline-flex min-h-8 items-center justify-center gap-1 rounded-md px-1.5 text-xs font-medium text-foreground hover:bg-accent-soft data-active:bg-accent-soft disabled:pointer-events-none disabled:opacity-45 pointer-coarse:min-h-11 pointer-coarse:min-w-11";
const linkAction = "min-h-8 rounded-md px-2 text-xs font-medium hover:bg-accent-soft pointer-coarse:min-h-11";

const formatIconPaths = {
  bold: "M6 12h8a4 4 0 0 1 0 8H6V4h7a4 4 0 0 1 0 8",
  italic: "M19 5h-9m4 14H5M15 5 9 19",
  link: "M10 8H7a4 4 0 0 0 0 8h3m4-8h3a4 4 0 0 1 0 8h-3m-6-4h8",
};

function FormatIcon({ kind }: { kind: keyof typeof formatIconPaths }) {
  return (
    <svg aria-hidden="true" focusable="false" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={formatIconPaths[kind]} />
    </svg>
  );
}

export default function InlineTextEditor({ content, textMarks, initialCaret, className, onInput, onFinish }: InlineTextEditorProps) {
  const { theme } = useTheme();
  const controlsTheme = theme === "dark" ? "dark" : "";
  const surface = useInlineTextSurface({ content, textMarks }, initialCaret, onInput);
  const { draft, selection, inputRef, focusSelection } = surface;
  const [linkInput, setLinkInput] = useState<string | null>(null);
  const [invalidLink, setInvalidLink] = useState(false);
  const linkRef = useRef<HTMLInputElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const linkFormId = useId();
  const marks = draft.textMarks ?? [];
  const hasSelection = selection.start < selection.end;
  const editingLink = linkInput !== null;
  const selectionHasLink = hasSelection && marks.some(mark => mark.kind === "link" && mark.start < selection.end && mark.end > selection.start);
  const linkLabel = selectionHasLink ? "Edit link" : "Link";

  useLayoutEffect(() => {
    if (editingLink) linkRef.current?.focus();
  }, [editingLink]);

  // Text edits can replace the DOM nodes that hold an unchanged selection.
  useLayoutEffect(() => {
    const editor = inputRef.current;
    if (editor) return highlightInlineSelection(editor, selection);
  }, [draft, editingLink, inputRef, selection]);

  useLayoutEffect(() => {
    const editor = inputRef.current;
    const toolbar = toolbarRef.current;
    if (!editor || !toolbar) return;
    const position = () => positionInlineToolbar(editor, toolbar, selection);
    position();
    const resize = new ResizeObserver(position);
    resize.observe(editor);
    resize.observe(toolbar);
    window.addEventListener("scroll", position, true);
    window.addEventListener("resize", position);
    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
    };
  }, [draft, hasSelection, inputRef, selection]);

  const closeLink = () => {
    focusSelection();
    setLinkInput(null);
    setInvalidLink(false);
  };

  const toggleStyle = (kind: "bold" | "italic") => {
    const { start, end } = selection;
    const mark = getSelectionMark(marks, selection, kind) ? undefined : { start, end, kind };
    surface.applyMarks(setSelectionMark(draft.content, marks, selection, kind, mark));
  };

  const applyLink = (href?: string) => {
    const { start, end } = selection;
    const mark = href ? { start, end, kind: "link" as const, href } : undefined;
    surface.applyMarks(setSelectionMark(draft.content, marks, selection, "link", mark));
    closeLink();
  };

  return (
    <div
      data-editor-controls
      className="relative grid min-w-0 gap-2"
      onClick={event => event.stopPropagation()}
      onDoubleClick={event => event.stopPropagation()}
      onBlur={event => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        if (surface.composing.current) surface.finishComposition();
        onFinish(true);
      }}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing || surface.composing.current) return;
        const modified = event.ctrlKey || event.metaKey;
        if (event.key === "Escape" || (event.key === "Enter" && modified)) {
          event.preventDefault();
          event.stopPropagation();
          if (editingLink) {
            if (event.key === "Escape") closeLink();
            else linkRef.current?.form?.requestSubmit();
          } else {
            onFinish(event.key !== "Escape", true);
          }
        } else if (event.target === inputRef.current) {
          const key = event.key.toLowerCase();
          if (key === "enter") {
            event.preventDefault();
            surface.insertText("\n");
          } else if (modified && !event.altKey && /^[biyz]$/.test(key)) {
            event.preventDefault();
            event.stopPropagation();
            if (key === "z" || key === "y") surface.travel(key === "y" || event.shiftKey);
            else if (hasSelection) toggleStyle(key === "b" ? "bold" : "italic");
          }
        }
      }}
    >
      <div className="min-w-0 outline-1 -outline-offset-1 outline-accent-primary/75">
        <div
          ref={inputRef}
          data-inline-text-editor
          contentEditable
          role="textbox"
          aria-label="Edit text on canvas"
          aria-multiline
          className={`select-text ${className}`}
          onKeyUp={surface.trackSelection}
          onInput={event => surface.syncInput((event.nativeEvent as InputEvent).inputType)}
          onCompositionStart={surface.startComposition}
          onCompositionEnd={surface.finishComposition}
          onPaste={event => {
            event.preventDefault();
            const text = event.clipboardData.getData("text/plain");
            if (text) surface.insertText(text.replace(/\r\n?/g, "\n"));
          }}
          onDrop={event => event.preventDefault()}
          spellCheck
        />
      </div>
      {hasSelection && <div
        ref={toolbarRef}
        data-inline-formatting-toolbar
        className={`builder-ui absolute z-30 flex w-max max-w-full flex-wrap items-center gap-0.5 rounded-lg border border-panel-border bg-panel p-1 font-sans text-foreground shadow-md ${controlsTheme} ${editingLink ? "invisible" : ""}`}
        role="group"
        aria-label="Text formatting"
        onPointerDown={event => {
          // Keep the selection when pressing anywhere inside the popover.
          if (event.button === 0) event.preventDefault();
        }}
      >
        {(["bold", "italic"] as const).map(kind => {
          const label = kind === "bold" ? "Bold" : "Italic";
          const pressed = !!getSelectionMark(marks, selection, kind);
          return (
            <button
              key={kind}
              type="button"
              className={formatButton}
              title={label}
              aria-label={label}
              disabled={!hasSelection}
              aria-disabled={editingLink || undefined}
              aria-pressed={pressed}
              data-active={pressed || undefined}
              onClick={() => { if (!editingLink) toggleStyle(kind); }}
            >
              <FormatIcon kind={kind} />
              {label}
            </button>
          );
        })}
        <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-panel-border" />
        <button
          type="button"
          className={formatButton}
          title={linkLabel}
          aria-label={linkLabel}
          disabled={!hasSelection}
          aria-disabled={editingLink || undefined}
          aria-expanded={editingLink}
          aria-controls={editingLink ? linkFormId : undefined}
          data-active={editingLink || selectionHasLink || undefined}
          onClick={() => {
            if (editingLink) return;
            const mark = getSelectionMark(marks, selection, "link");
            setLinkInput(mark?.kind === "link" ? mark.href : "");
          }}
        >
          <FormatIcon kind="link" />
          Link
        </button>
      </div>}
      {editingLink && (
        <form
          id={linkFormId}
          className={`builder-ui flex w-fit max-w-full min-w-0 flex-wrap items-center gap-1 rounded-xl border border-panel-border bg-panel p-1.5 text-left font-sans text-foreground shadow-sm ${controlsTheme}`}
          onPointerDown={event => {
            // A press inside the form must not trigger the editor's save-on-blur.
            if (event.button === 0 && event.target !== linkRef.current) event.preventDefault();
          }}
          onSubmit={event => {
            event.preventDefault();
            const href = normalizeTextLink(linkInput);
            if (href) applyLink(href);
            else {
              setInvalidLink(true);
              linkRef.current?.focus();
            }
          }}
        >
          <input
            ref={linkRef}
            type="text"
            inputMode="url"
            aria-label="Link address"
            aria-invalid={invalidLink || undefined}
            aria-describedby={invalidLink ? `${linkFormId}-error` : undefined}
            className="min-h-8 min-w-0 flex-1 basis-36 rounded-md border border-panel-border bg-background px-2 text-xs pointer-coarse:min-h-11 pointer-coarse:text-base"
            placeholder="https://example.com"
            value={linkInput}
            onChange={event => {
              setLinkInput(event.currentTarget.value);
              setInvalidLink(false);
            }}
          />
          <button type="submit" className={`${linkAction} bg-accent-highlight text-accent-primary`}>Apply</button>
          {selectionHasLink && <button type="button" className={linkAction} onClick={() => applyLink()}>Remove link</button>}
          <button type="button" className={linkAction} onClick={closeLink}>Cancel</button>
          {invalidLink && <p id={`${linkFormId}-error`} className="w-full px-1 text-xs" role="alert">Enter a valid web, email, phone, or page link.</p>}
        </form>
      )}
    </div>
  );
}
