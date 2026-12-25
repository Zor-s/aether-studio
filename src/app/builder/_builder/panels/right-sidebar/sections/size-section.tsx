"use client";

import type { ReactNode } from "react";
import { ELEMENT_WIDTH_MAP, MIN_HEIGHT_MAP } from "@/lib/styles/style-maps";
import { INSPECTOR_TITLES } from "../../../state/builder-labels";
import CustomSelect, { type Option } from "../custom-select";
import { SettingsDivider, SettingsField, SettingsSection } from "../settings-panel";
import { useBlockSettings } from "../block-settings-panel";
import { NumberField } from "./number-field";

const sizeModes = [
  { value: "auto", label: "Auto" },
  { value: "fit-content", label: "Fit content" },
];
const widthLimits = [
  { value: "full", label: "Full width" },
  ...Object.entries(ELEMENT_WIDTH_MAP).map(([value, pixels]) => ({ value, label: parseInt(pixels) + " px" })),
];
const heightLimits = [
  { value: "auto", label: "Auto" },
  { value: "screen", label: "Screen" },
  ...Object.entries(MIN_HEIGHT_MAP).filter(([value]) => value.startsWith("h-"))
    .map(([value, pixels]) => ({ value, label: parseInt(pixels) + " px" })),
];

type LengthProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  presets?: Option[];
  initialPixels: number;
  allowPercent?: boolean;
  children?: ReactNode;
};

// The host decides which sizing modes to offer and where to store the CSS length.
export function LengthField({ label, value, onChange, presets = [{ value: "auto", label: "Auto" }],
  initialPixels, allowPercent, children }: LengthProps) {
  const mode = value.endsWith("px") ? "px" : value.endsWith("%") ? "%" : value;
  const options = [...presets, { value: "px", label: "Custom pixels", display: "Pixels" }];
  if (allowPercent) options.push({ value: "%", label: "Percentage", display: "Percent" });
  return (
    <SettingsField label={label} dependents={(mode === "px" || mode === "%" || children) && (
      <>
        {(mode === "px" || mode === "%") && (
          <NumberField label={mode === "px" ? "Pixels" : "Percent"} name={label + " (" + mode + ")"}
            unit={mode} min={1} max={mode === "%" ? 100 : 4096} value={parseInt(value)}
            onChange={number => onChange(number + mode)} />
        )}
        {children}
      </>
    )}>
      <CustomSelect label={label} options={options} value={mode}
        onChange={next => {
          if (next === mode) return;
          onChange(next === "px" ? initialPixels + "px" : next === "%" ? "100%" : next);
        }} />
    </SettingsField>
  );
}

export default function SizeSection() {
  const { container, freeChild, controls: { handleStyleChange } } = useBlockSettings();
  const { minHeight } = container;
  const bind = (key: "containerWidth" | "containerHeight" | "widthMode" | "minWidth" | "minHeight" | "maxHeight") => ({
    value: container[key],
    onChange: (value: string) => handleStyleChange(key, value),
  });
  const maxWidth = bind("widthMode");
  return (
    <SettingsSection title={INSPECTOR_TITLES.size} icon="size">
      {!freeChild && (
        <>
          <LengthField label="Width" {...bind("containerWidth")} presets={sizeModes} initialPixels={320} allowPercent>
            <LengthField label="Min width" {...bind("minWidth")} initialPixels={160} />
            <LengthField label="Max width" {...maxWidth} presets={widthLimits}
              initialPixels={parseInt(ELEMENT_WIDTH_MAP[maxWidth.value]) || 512} />
          </LengthField>
          <SettingsDivider />
        </>
      )}
      <LengthField label="Height" {...bind("containerHeight")} presets={sizeModes} initialPixels={300}>
        <LengthField label="Min height" {...bind("minHeight")} presets={heightLimits}
          initialPixels={parseInt(MIN_HEIGHT_MAP[minHeight]) || 300} />
        <LengthField label="Max height" {...bind("maxHeight")} initialPixels={700} />
      </LengthField>
    </SettingsSection>
  );
}
