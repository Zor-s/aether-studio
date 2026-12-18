"use client";

import React, { useState } from "react";
import AnchoredPopup from "../anchored-popup";

export interface Option {
  value: string;
  label: string;
  icon?: React.ReactNode;
  display?: string;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  label?: string;
  className?: string;
}

export default function CustomSelect({
  value,
  onChange,
  options,
  placeholder,
  label,
  className = "",
}: CustomSelectProps) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const isOpen = anchor !== null;

  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div className="relative w-full">
      {/* Trigger Button */}
      <button
        aria-label={label ? `${label}: ${selectedOption?.label ?? placeholder ?? "Select"}` : undefined}
        aria-expanded={isOpen}
        type="button"
        onClick={(event) => setAnchor(isOpen ? null : event.currentTarget)}
        className={`w-full min-h-10 flex items-center justify-between text-xs bg-background border border-panel-border rounded-lg px-sm py-[8px] text-foreground focus:outline-none focus:border-accent-primary focus:ring-1 focus:ring-accent-primary/30 cursor-pointer transition-all duration-200 ${className}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selectedOption?.icon && <span aria-hidden="true">{selectedOption.icon}</span>}
          <span className="min-w-0 break-words text-left">{selectedOption?.display ?? selectedOption?.label ?? placeholder ?? "Select..."}</span>
        </span>
        <svg
          className={`w-3.5 h-3.5 text-text-muted transition-transform duration-200 shrink-0 ml-xs ${
            isOpen ? "rotate-180" : ""
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {anchor && (
        <AnchoredPopup anchor={anchor} width={220} maxHeight={192} onClose={() => setAnchor(null)}>
          <div className="py-xs flex flex-col bg-panel">
            {options.map((opt) => {
              const isActive = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    anchor?.focus({ preventScroll: true });
                    onChange(opt.value);
                    setAnchor(null);
                  }}
                  className={`flex w-full items-center gap-2 text-left px-sm py-[6px] text-xs transition-colors cursor-pointer ${
                    isActive
                      ? "text-accent-primary bg-accent-primary/10 font-bold"
                      : "text-foreground hover:bg-accent-soft hover:text-accent-primary"
                  }`}
                >
                  {opt.icon && <span aria-hidden="true">{opt.icon}</span>}
                  {opt.label}
                </button>
              );
            })}
          </div>
        </AnchoredPopup>
      )}
    </div>
  );
}
