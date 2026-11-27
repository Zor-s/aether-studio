"use client";

export default function ContentInspectorTab({ onEditText }: { onEditText: () => void }) {
  return (
    <button type="button" onClick={onEditText}
      className="min-h-7 self-start rounded-sm text-xs font-semibold text-accent-primary hover:underline">
      Edit text on canvas
    </button>
  );
}
