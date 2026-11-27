"use client";

import { useState } from "react";
import type { PageSettings } from "@/types/builder";
import { parseColor, resolveBrandColor, rgbaToHex } from "@/lib/color-utils";
import ColorPickerPopover, { type ColorFormat } from "./color-picker-popover";
import pickerStyles from "./color-picker.module.css";

interface ColorPickerProps {
  label?: string;
  showLabel?: boolean;
  value?: string;
  onChange: (value: string) => void;
  themePalette?: PageSettings["themePalette"];
  showThemePresets?: boolean;
}

export default function ColorPicker({
  label = "Choose color",
  showLabel = false,
  value = "",
  onChange,
  themePalette,
  showThemePresets = true,
}: ColorPickerProps) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [format, setFormat] = useState<ColorFormat>("hex");
  const resolved = resolveBrandColor(value, themePalette);
  const current = parseColor(resolved);

  return (
    <>
      <button
        type="button"
        onClick={event => setAnchor(anchor ? null : event.currentTarget)}
        className={`flex min-h-9 shrink-0 items-center gap-2 rounded-lg border border-panel-border bg-background px-2.5 text-left text-xs hover:border-accent-primary/70 ${showLabel ? "w-full font-semibold" : "font-mono"}`}
        aria-label={label}
        aria-expanded={anchor !== null}
        title={label}
      >
        <span aria-hidden="true" className={`relative size-5 shrink-0 overflow-hidden rounded border border-panel-border ${pickerStyles.checkerboard}`}>
          <span className="absolute inset-0" style={{ backgroundColor: resolved }} />
        </span>
        <span className="min-w-0 flex-1 truncate">{showLabel ? label : rgbaToHex(current)}</span>
        <svg aria-hidden="true" className="size-4 shrink-0 text-text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {anchor && (
        <ColorPickerPopover
          anchor={anchor}
          value={resolved}
          onChange={onChange}
          format={format}
          onFormatChange={setFormat}
          themePalette={showThemePresets ? themePalette : undefined}
          onClose={() => setAnchor(null)}
        />
      )}
    </>
  );
}
