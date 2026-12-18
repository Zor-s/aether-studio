"use client";

import React, { useState } from "react";
import AnchoredPopup from "../anchored-popup";
import { GOOGLE_FONTS_LIST } from "@/types/builder";

interface FontPickerProps {
  label: string;
  /** Currently selected font family, or empty string for the default. */
  value: string;
  onChange: (fontFamily: string) => void;
  /** Label shown in the trigger button when no font is selected. */
  defaultLabel?: string;
  defaultDisplay?: string;
  /** Value passed to onChange when the user picks the default option. */
  defaultValue?: string;
}

/**
 * Reusable Google Fonts search-and-select dropdown.
 *
 * Encapsulates:
 * - Searchable font list
 * - Smart directional positioning (opens upward when near the bottom of the
 *   viewport)
 * - Outside click and Escape dismissal
 *
 * Used by both `StyleInspectorTab` and `PageSettingsTab`.
 */
export default function FontPicker({
  label,
  value,
  onChange,
  defaultLabel = "Default System Font",
  defaultDisplay = defaultLabel,
  defaultValue = "",
}: FontPickerProps) {
  const [fontSearch, setFontSearch] = useState("");
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const isOpen = anchor !== null;

  const filteredFonts = GOOGLE_FONTS_LIST.filter((font) =>
    font.toLowerCase().includes(fontSearch.toLowerCase())
  );

  const handleSelect = (fontName: string) => {
    anchor?.focus({ preventScroll: true });
    onChange(fontName);
    setAnchor(null);
    setFontSearch("");
  };

  return (
    <div className="col-span-2 flex flex-col gap-xs relative">
      {/* Trigger Button */}
      <button
        aria-label={`${label}: ${value || defaultLabel}`}
        aria-expanded={isOpen}
        type="button"
        onClick={(event) => setAnchor(isOpen ? null : event.currentTarget)}
        className="w-full min-h-10 flex items-center justify-between text-xs bg-background border border-panel-border rounded-lg px-sm py-[8px] text-foreground focus:outline-none focus:border-accent-primary focus:ring-1 focus:ring-accent-primary/30 cursor-pointer transition-all duration-200"
      >
        <span
          style={{ fontFamily: value || "inherit" }}
          className="min-w-0 break-words text-left font-normal text-foreground"
        >
          {value || defaultDisplay}
        </span>
        <svg
          className={`w-3.5 h-3.5 text-text-muted transition-transform duration-200 shrink-0 ml-xs ${isOpen ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {anchor && (
        <AnchoredPopup anchor={anchor} width={248} maxHeight={224} onClose={() => setAnchor(null)}>
          {/* Search */}
          <div className="sticky top-0 p-xs bg-panel border-b border-panel-border">
            <input
              type="text"
              aria-label="Search fonts"
              placeholder="Search fonts"
              value={fontSearch}
              onChange={(e) => setFontSearch(e.target.value)}
              className="w-full h-8 px-sm rounded-md border border-panel-border bg-background text-xs text-foreground focus:outline-none"
            />
          </div>

          {/* Font List */}
          <div className="p-xs flex flex-col gap-[2px] bg-panel">
            {/* Default option */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSelect(defaultValue);
              }}
              className="w-full text-left px-sm py-[6px] rounded-lg text-xs transition-colors cursor-pointer text-foreground hover:bg-accent-soft"
            >
              {defaultLabel}
            </button>

            {filteredFonts.map((fontName) => {
              const isActive = value === fontName;
              return (
                <button
                  key={fontName}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelect(fontName);
                  }}
                  style={{ fontFamily: fontName }}
                  className={`w-full text-left px-sm py-[6px] rounded-lg text-xs transition-colors cursor-pointer ${
                    isActive
                      ? "text-accent-primary bg-accent-primary/10 font-bold"
                      : "text-foreground hover:bg-accent-soft hover:text-accent-primary"
                  }`}
                >
                  {fontName}
                </button>
              );
            })}
          </div>
        </AnchoredPopup>
      )}
    </div>
  );
}
