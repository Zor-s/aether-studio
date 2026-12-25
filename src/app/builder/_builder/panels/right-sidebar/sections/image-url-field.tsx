"use client";

import { useId, useState, type ReactNode } from "react";
import { readImageUrl } from "@/lib/image-block";
import { inputClass, SettingsField } from "../settings-panel";

export default function ImageUrlField({ value, onChange, children }: {
  value: string | undefined;
  onChange: (url: string | undefined) => void;
  children?: ReactNode;
}) {
  const errorId = useId();
  const [draft, setDraft] = useState(value ?? "");
  const [saved, setSaved] = useState(value);
  const [invalid, setInvalid] = useState(false);
  if (saved !== value) {
    setSaved(value);
    if (readImageUrl(draft) !== value) setDraft(value ?? "");
    setInvalid(false);
  }
  return (
    <SettingsField native label="Image URL" dependents={children} hint={invalid && (
      <span id={errorId} role="alert" className="text-red-500">Enter an HTTPS image URL.</span>
    )}>
      <input
        name="src" type="text" inputMode="url" autoComplete="off" spellCheck={false}
        value={draft} placeholder="https://example.com/photo.jpg" className={inputClass}
        onChange={event => {
          const text = event.target.value;
          setDraft(text);
          setInvalid(false);
          const url = readImageUrl(text);
          if ((url || !text.trim()) && value !== url) onChange(url);
        }}
        onBlur={() => setInvalid(Boolean(draft.trim() && !readImageUrl(draft)))}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
      />
    </SettingsField>
  );
}
