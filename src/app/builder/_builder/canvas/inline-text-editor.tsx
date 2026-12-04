"use client";

import { useEffect, useRef, useState } from "react";
import { getSelectionMark, moveTextMarks, normalizeTextLink, setSelectionMark } from "@/lib/text-marks";
import type { TextContent, TextMark } from "@/types/builder";

interface InlineTextEditorProps extends TextContent {
  initialCaret?: number;
  className: string;
  onInput: (value: TextContent) => void;
  onFinish: (save: boolean, restoreFocus?: boolean) => void;
}

const formatButton = "min-h-8 rounded-md px-2 text-xs font-medium text-foreground hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-accent-primary aria-pressed:bg-accent-soft aria-pressed:text-accent-primary disabled:opacity-45";

export default function InlineTextEditor({ content, textMarks, initialCaret, className, onInput, onFinish }: InlineTextEditorProps) {
  const [draft, setDraft] = useState({ content, textMarks });
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [linkInput, setLinkInput] = useState<string | null>(null);
  const [invalidLink, setInvalidLink] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const linkRef = useRef<HTMLInputElement>(null);
  const marks = draft.textMarks ?? [];
  const hasSelection = selection.start < selection.end;
  const editingLink = linkInput !== null;
  const selectionHasLink = hasSelection && marks.some(mark => mark.kind === "link" && mark.start < selection.end && mark.end > selection.start);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    const caret = initialCaret ?? input.value.length;
    input.setSelectionRange(caret, caret);
  }, [initialCaret]);

  useEffect(() => {
    if (editingLink) linkRef.current?.focus();
  }, [editingLink]);

  const recordDraft = (content: string, textMarks: TextMark[]) => {
    const next = { content, textMarks: textMarks.length ? textMarks : undefined };
    setDraft(next);
    onInput(next);
  };

  const focusSelection = () => {
    inputRef.current?.focus();
    inputRef.current?.setSelectionRange(selection.start, selection.end);
  };

  const closeLink = () => {
    focusSelection();
    setLinkInput(null);
    setInvalidLink(false);
  };

  const toggleStyle = (kind: "bold" | "italic") => {
    const mark = getSelectionMark(marks, selection, kind) ? undefined : { ...selection, kind };
    recordDraft(draft.content, setSelectionMark(draft.content, marks, selection, kind, mark));
    focusSelection();
  };

  const applyLink = (href?: string) => {
    const mark = href ? { ...selection, kind: "link" as const, href } : undefined;
    recordDraft(draft.content, setSelectionMark(draft.content, marks, selection, "link", mark));
    closeLink();
  };

  return (
    <div
      data-editor-controls
      className="min-w-0"
      onClick={event => event.stopPropagation()}
      onDoubleClick={event => event.stopPropagation()}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) onFinish(true);
      }}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing) return;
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
        } else if (event.target === inputRef.current && modified && !event.altKey && /^[bi]$/i.test(event.key) && hasSelection) {
          event.preventDefault();
          event.stopPropagation();
          toggleStyle(event.key.toLowerCase() === "b" ? "bold" : "italic");
        }
      }}
    >
      <div className="relative outline-1 -outline-offset-1 outline-accent-primary/75">
        <p aria-hidden="true" className={`invisible ${className}`}>{draft.content}{"\u200b"}</p>
        <textarea
          ref={inputRef}
          data-inline-text-editor
          aria-label="Edit text on canvas"
          className={`absolute inset-0 size-full resize-none overflow-hidden rounded-none border-0 bg-transparent p-0 outline-none select-text [text-align:inherit] ${className}`}
          value={draft.content}
          onChange={event => {
            const { value, selectionStart: start, selectionEnd: end } = event.currentTarget;
            setSelection({ start, end });
            recordDraft(value, moveTextMarks(draft.content, value, marks, start));
          }}
          onSelect={event => {
            const { selectionStart: start, selectionEnd: end } = event.currentTarget;
            setSelection(previous => previous.start === start && previous.end === end ? previous : { start, end });
          }}
          spellCheck
        />
      </div>
      <div className="builder-ui mt-1 flex flex-wrap items-center gap-1 rounded-lg border border-panel-border bg-panel p-1 text-left font-sans text-foreground" role="group" aria-label="Format selected text">
        {(["bold", "italic"] as const).map(kind => (
          <button
            key={kind}
            type="button"
            className={formatButton}
            disabled={!hasSelection}
            aria-disabled={editingLink || undefined}
            aria-pressed={!!getSelectionMark(marks, selection, kind)}
            onClick={() => { if (!editingLink) toggleStyle(kind); }}
          >
            {kind === "bold" ? "Bold" : "Italic"}
          </button>
        ))}
        <button
          type="button"
          className={formatButton}
          disabled={!hasSelection}
          aria-disabled={editingLink || undefined}
          aria-expanded={editingLink}
          onClick={() => {
            if (editingLink) return;
            const mark = getSelectionMark(marks, selection, "link");
            setLinkInput(mark?.kind === "link" ? mark.href : "");
          }}
        >
          {selectionHasLink ? "Edit link" : "Link"}
        </button>
        {!hasSelection && <span className="px-1 text-xs text-text-muted">Select text to format.</span>}
        <button type="button" className={`${formatButton} ml-auto`} onClick={() => onFinish(true, true)}>Done</button>
        {editingLink && (
          <form
            className="flex w-full min-w-0 flex-wrap items-center gap-1"
            onSubmit={event => {
              event.preventDefault();
              const href = normalizeTextLink(linkInput);
              if (href) applyLink(href);
              else setInvalidLink(true);
            }}
          >
            <input
              ref={linkRef}
              type="text"
              inputMode="url"
              aria-label="Link address"
              aria-invalid={invalidLink || undefined}
              className="min-h-8 min-w-0 flex-1 basis-36 rounded border border-panel-border bg-background px-2 text-xs"
              placeholder="https://example.com"
              value={linkInput}
              onChange={event => {
                setLinkInput(event.currentTarget.value);
                setInvalidLink(false);
              }}
            />
            <button type="submit" className={formatButton}>Apply</button>
            {selectionHasLink && <button type="button" className={formatButton} onClick={() => applyLink()}>Remove link</button>}
            <button type="button" className={formatButton} onClick={closeLink}>Cancel</button>
            {invalidLink && <p className="w-full px-1 text-xs" role="alert">Enter a valid web, email, phone, or page link.</p>}
          </form>
        )}
      </div>
    </div>
  );
}
