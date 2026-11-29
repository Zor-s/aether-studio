"use client";

import { useEffect, useRef, useState } from "react";

interface InlineTextEditorProps {
  content: string;
  initialCaret?: number;
  className: string;
  onInput: (value: string) => void;
  onFinish: (save: boolean, restoreFocus?: boolean) => void;
}

export default function InlineTextEditor({ content, initialCaret, className, onInput, onFinish }: InlineTextEditorProps) {
  const [draft, setDraft] = useState(content);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    const caret = initialCaret ?? input.value.length;
    input.setSelectionRange(caret, caret);
  }, [initialCaret]);

  return (
    <div data-editor-controls className="relative min-w-0 outline-1 -outline-offset-1 outline-accent-primary/75">
      <p aria-hidden="true" className={`invisible ${className}`}>{draft}{"\u200b"}</p>
      <textarea
        ref={inputRef}
        data-inline-text-editor
        aria-label="Edit text on canvas"
        className={`absolute inset-0 size-full resize-none overflow-hidden rounded-none border-0 bg-transparent p-0 outline-none select-text [text-align:inherit] ${className}`}
        value={draft}
        onChange={event => {
          setDraft(event.target.value);
          onInput(event.target.value);
        }}
        onBlur={() => onFinish(true)}
        onClick={event => event.stopPropagation()}
        onDoubleClick={event => event.stopPropagation()}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing) return;
          if (event.key !== "Escape" && !(event.key === "Enter" && (event.ctrlKey || event.metaKey))) return;
          event.preventDefault();
          event.stopPropagation();
          onFinish(event.key !== "Escape", true);
        }}
        spellCheck
      />
    </div>
  );
}
