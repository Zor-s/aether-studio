"use client";

import type { ReactNode } from "react";
import { INSPECTOR_TITLES } from "../../../state/builder-labels";
import { SettingsField, SettingsDivider, SettingsSection } from "../settings-panel";
import { useBlockSettings } from "../block-settings-panel";
import { getBorderValues } from "@/lib/styles/effective-settings";
import CustomSelect from "../custom-select";
import ColorPicker from "../color-picker";
import { BackgroundColorField } from "./background-section";

interface BorderSectionProps {
  showBackground?: boolean;
  showCorners?: boolean;
  children?: ReactNode;
}

export default function BorderSection({
  showBackground = false,
  showCorners = false,
  children,
}: BorderSectionProps) {
  const { element, controls: { handleStyleChange }, pageSettings: { themePalette } } = useBlockSettings();
  const { style: borderStyle, color, width, radius } = getBorderValues(element);
  const title = showBackground
    ? children ? INSPECTOR_TITLES.fillBorderEffects : INSPECTOR_TITLES.fillAndBorder
    : children ? INSPECTOR_TITLES.bordersAndEffects : INSPECTOR_TITLES.border;
  return (
    <SettingsSection title={title} icon="border">
      {showBackground && <BackgroundColorField />}
      <SettingsField
        label="Border style"
        dependents={borderStyle !== "none" && (
          <>
            <SettingsField label="Thickness">
              <div className="flex items-center gap-sm shrink-0">
                <input
                  type="range"
                  aria-label="Border thickness"
                  min={Number(width) < 1 ? 0 : 1}
                  max={Math.max(8, Number(width))}
                  step={Number.isInteger(Number(width)) ? 1 : "any"}
                  value={width}
                  onChange={(e) => handleStyleChange("borderWidth", e.target.value)}
                  className="min-w-0 flex-1 accent-accent-primary cursor-pointer"
                />
                <span className="text-xs font-mono text-foreground w-10 text-right">
                  {width} px
                </span>
              </div>
            </SettingsField>

            <SettingsField label="Color">
              <ColorPicker
                label="Choose border color"
                value={color}
                onChange={value => handleStyleChange("borderColor", value)}
                themePalette={themePalette}
              />
            </SettingsField>
          </>
        )}
      >
        <CustomSelect
          label="Border style"
          value={borderStyle}
          placeholder={borderStyle}
          onChange={value => handleStyleChange("borderStyle", value)}
          options={[
            { value: "none", label: "None" },
            { value: "solid", label: "Solid" },
            { value: "dashed", label: "Dashed" },
            { value: "dotted", label: "Dotted" },
          ]}
        />
      </SettingsField>
      {showCorners && (
        <SettingsField label="Corner radius">
          <CustomSelect
            label="Corner radius"
            value={radius}
            placeholder={radius}
            onChange={value => handleStyleChange("borderRadius", value)}
            options={[
              { value: "rounded-none", label: "None" },
              { value: "rounded-sm", label: "Small" },
              { value: "rounded-md", label: "Medium" },
              { value: "rounded-lg", label: "Large" },
              { value: "rounded-xl", label: "Extra large" },
              { value: "rounded-2xl", label: "2X large" },
              { value: "rounded-full", label: "Pill / Circle" },
            ]}
          />
        </SettingsField>
      )}
      {children && (
        <>
          <SettingsDivider />
          {children}
        </>
      )}
    </SettingsSection>
  );
}
