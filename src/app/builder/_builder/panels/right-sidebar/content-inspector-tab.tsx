"use client";

export default function ContentInspectorTab({ onEditText }: { onEditText: () => void }) {
  return (
    <button type="button" onClick={onEditText}
      aria-label="Edit text on canvas" title="Edit text on canvas"
      className="grid size-9 shrink-0 place-items-center rounded-lg text-text-muted hover:bg-accent-soft hover:text-accent-primary">
      <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
        <path d="M4 16 16 4a2.83 2.83 0 0 1 4 4L8 20l-5 1zM14 6l4 4" />
      </svg>
    </button>
  );
}
