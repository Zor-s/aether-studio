"use client";

import { useId, useState } from "react";
import { getLinkValues, readBlockLink } from "@/lib/block-link";
import { useBlockSettings } from "../block-settings-panel";
import { inputClass, SettingsField } from "../settings-panel";

export default function LinkFields({ accessibleName }: { accessibleName: string }) {
  const { element, onUpdate } = useBlockSettings();
  const needsLabel = !accessibleName.trim();
  const { id, imageLinkLabel } = element;
  const { link, linkTarget } = getLinkValues(element);
  const errorId = useId();
  const [draft, setDraft] = useState(link ?? "");
  const [invalid, setInvalid] = useState(false);
  const [saved, setSaved] = useState(link);
  // Keep the typed spelling while editing. URL normalization may add a slash.
  if (saved !== link) {
    setSaved(link);
    if (readBlockLink(draft) !== link) setDraft(link ?? "");
    setInvalid(false);
  }
  const destination = readBlockLink(draft);
  return (
    <SettingsField
      label="Destination"
      hint={invalid && <span id={errorId} role="alert" className="text-xs text-red-500">Enter a valid destination.</span>}
      dependents={destination && (
        <>
          {needsLabel && (
            <SettingsField native label="Link label">
              <input required placeholder="View project" value={imageLinkLabel ?? ""}
                onChange={event => onUpdate(id, { imageLinkLabel: event.target.value })} className={inputClass} />
            </SettingsField>
          )}
          <SettingsField native label="Open in new tab">
            <input type="checkbox" className="size-4 accent-accent-primary" checked={linkTarget === "_blank"}
              onChange={event => onUpdate(id, { linkTarget: event.target.checked ? "_blank" : "_self" })} />
          </SettingsField>
        </>
      )}
    >
      <div className="relative">
        <input aria-label="Destination" name="link" type="text" inputMode="url" autoComplete="off" spellCheck={false}
          value={draft} placeholder="https://example.com" className={destination ? `${inputClass} pr-8` : inputClass}
          onChange={event => {
            const value = event.target.value;
            setDraft(value);
            setInvalid(false);
            const valid = readBlockLink(value);
            if (!value.trim()) onUpdate(id, { link: undefined, linkTarget: undefined, imageLinkLabel: undefined });
            else if (valid) onUpdate(id, { link: valid });
          }}
          onBlur={() => setInvalid(Boolean(draft.trim() && !destination))}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? errorId : undefined}
        />
        {destination && (
          <a href={destination} target="_blank" rel="noopener noreferrer" title="Test link in new tab"
            aria-label="Test link in new tab"
            className="absolute inset-y-0 right-0 grid w-8 place-items-center rounded-lg text-accent-primary hover:bg-accent-soft">
            <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 3h7v7M21 3 10 14M10 5H4v15h15v-6" />
            </svg>
          </a>
        )}
      </div>
    </SettingsField>
  );
}
