"use client";

import type { ReactNode } from "react";
import { INSPECTOR_TITLES } from "../../../state/builder-labels";
import { SettingsField, SettingsDivider, SettingsSection } from "../settings-panel";
import type { PageSettings } from "@/types/builder";
import type { StyleControls } from "../style-controls";
import { DEFAULT_TEXT_BORDER_COLOR } from "@/lib/text-presentation";
import CustomSelect from "../custom-select";
import ColorPicker from "../color-picker";

interface BorderSectionProps extends StyleControls {
  showCorners?: boolean;
  children?: ReactNode;
  themePalette: PageSettings["themePalette"];
}

export default function BorderSection({
  getStyleValue,
  handleStyleChange,
  themePalette,
  showCorners = false,
  children,
}: BorderSectionProps) {
  const borderStyle = getStyleValue("borderStyle") || "none";
  return (
    <SettingsSection title={children ? INSPECTOR_TITLES.bordersAndEffects : INSPECTOR_TITLES.border} icon="border">
      <SettingsField
        label="Border style"
        dependents={borderStyle !== "none" && (
          <>
            <SettingsField label="Thickness">
              <div className="flex items-center gap-sm shrink-0">
                <input
                  type="range"
                  aria-label="Border thickness"
                  min="1"
                  max="8"
                  step="1"
                  value={getStyleValue("borderWidth") || "1"}
                  onChange={(e) => handleStyleChange("borderWidth", e.target.value)}
                  className="min-w-0 flex-1 accent-accent-primary cursor-pointer"
                />
                <span className="text-xs font-mono text-foreground w-10 text-right">
                  {getStyleValue("borderWidth") || "1"} px
                </span>
              </div>
            </SettingsField>

            <SettingsField label="Color">
              <ColorPicker
                label="Choose border color"
                value={getStyleValue("borderColor") || DEFAULT_TEXT_BORDER_COLOR}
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
            value={getStyleValue("borderRadius") || "rounded-none"}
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
