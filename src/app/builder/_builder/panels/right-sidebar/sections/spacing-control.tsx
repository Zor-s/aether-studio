"use client";

import { SettingsField } from "../settings-panel";
import { allSides, SPACING_SIDES, type SpacingSides } from "@/lib/spacing";
import sidebarStyles from "@/components/sidebar.module.css";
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
  mode: "all" | "sides";
  sides: SpacingSides;
  onChange: (value: string) => void;
}

export default function SpacingControl({ label, mode, sides, onChange }: SpacingControlProps) {
  return (
    <SettingsField
      label={label}
      dependents={mode === "all" ? (
        <SettingsField label="All sides">
          <CustomSelect label={`${label}, all sides`} value={sides[0]} options={SPACING_OPTIONS} onChange={value => onChange(allSides(value))} />
        </SettingsField>
      ) : SPACING_SIDES.map((side, index) => (
        <SettingsField key={side} label={side}>
          <CustomSelect
            label={`${label}, ${side.toLowerCase()}`}
            value={sides[index]}
            options={SPACING_OPTIONS}
            onChange={value => onChange(`sides ${sides.map((current, sideIndex) => sideIndex === index ? value : current).join(" ")}`)}
          />
        </SettingsField>
      ))}
    >
      <div role="group" aria-label={`${label} sides`} className={`${sidebarStyles.switcher} grid-cols-2`}>
        <button
          type="button"
          className={sidebarStyles.switchButton}
          aria-pressed={mode === "all"}
          title={mode === "sides" ? "Use the top value for every side" : undefined}
          onClick={() => mode !== "all" && onChange(allSides(sides[0]))}
        >
          <span className="sr-only">All sides</span><span aria-hidden="true">All</span>
        </button>
        <button
          type="button"
          className={sidebarStyles.switchButton}
          aria-pressed={mode === "sides"}
          onClick={() => mode !== "sides" && onChange(`sides ${sides.join(" ")}`)}
        >
          <span className="sr-only">Each side</span><span aria-hidden="true">Each</span>
        </button>
      </div>
    </SettingsField>
  );
}
