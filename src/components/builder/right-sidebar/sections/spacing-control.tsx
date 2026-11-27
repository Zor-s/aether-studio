"use client";

import type { ReactNode } from "react";
import { allSides, SPACING_SIDES, type SpacingSides } from "@/lib/spacing";
import sidebarStyles from "@/components/builder/sidebar.module.css";
import CustomSelect from "../custom-select";

export const SPACING_OPTIONS = [
  { value: "space-none", label: "0 px" },
  { value: "space-xs", label: "4 px" },
  { value: "space-sm", label: "8 px" },
  { value: "space-md", label: "16 px" },
  { value: "space-lg", label: "24 px" },
  { value: "space-xl", label: "32 px" },
  { value: "space-2xl", label: "48 px" },
  { value: "space-3xl", label: "64 px" },
];

interface SpacingControlProps {
  label: string;
  heading?: ReactNode;
  description?: string;
  mode: "all" | "sides";
  sides: SpacingSides;
  onChange: (value: string) => void;
}

export default function SpacingControl({ label, heading, description, mode, sides, onChange }: SpacingControlProps) {
  return (
    <section aria-label={label} className="space-y-2">
      {heading || <h3 className="text-xs font-semibold text-foreground">{label}</h3>}
      {description && <p className="text-xs leading-snug text-text-muted">{description}</p>}
      <div role="group" aria-label={`${label} sides`} className={`${sidebarStyles.switcher} grid-cols-2`}>
        <button
          type="button"
          className={sidebarStyles.switchButton}
          aria-pressed={mode === "all"}
          title={mode === "sides" ? "Use the top value for every side" : undefined}
          onClick={() => mode !== "all" && onChange(allSides(sides[0]))}
        >
          All sides
        </button>
        <button
          type="button"
          className={sidebarStyles.switchButton}
          aria-pressed={mode === "sides"}
          onClick={() => mode !== "sides" && onChange(`sides ${sides.join(" ")}`)}
        >
          Each side
        </button>
      </div>
      {mode === "all" ? (
        <CustomSelect label={`${label}, all sides`} value={sides[0]} options={SPACING_OPTIONS} onChange={value => onChange(allSides(value))} />
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {SPACING_SIDES.map((side, index) => (
            <div key={side} className="min-w-0 space-y-1">
              <span className="text-xs font-medium text-text-muted">{side}</span>
              <CustomSelect
                label={`${label}, ${side.toLowerCase()}`}
                value={sides[index]}
                options={SPACING_OPTIONS}
                onChange={value => onChange(`sides ${sides.map((current, sideIndex) => sideIndex === index ? value : current).join(" ")}`)}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
