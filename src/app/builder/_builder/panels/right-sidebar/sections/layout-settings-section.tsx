"use client";

import { SettingsField } from "../settings-panel";
import type { CanvasElement, PageSettings } from "@/types/builder";
import { PAGE_WIDTH_MAP } from "@/lib/styles/style-maps";
import { getSpacingValues } from "@/lib/spacing";
import CustomSelect from "../custom-select";
import SpacingControl, { SPACING_OPTIONS } from "./spacing-control";

interface LayoutSettingsSectionProps {
  pageSettings: PageSettings;
  elements: CanvasElement[];
  onUpdatePageSettings: (updates: Partial<PageSettings>) => void;
}

export default function LayoutSettingsSection({ elements, pageSettings, onUpdatePageSettings }: LayoutSettingsSectionProps) {
  return (
    <>
      <SettingsField label="Content width">
        <CustomSelect
          label="Content width"
          value={pageSettings.widthMode}
          onChange={(val) => onUpdatePageSettings({ widthMode: val as PageSettings["widthMode"] })}
          options={Object.entries(PAGE_WIDTH_MAP).map(([value, width]) => ({
            value, label: value === "full" ? "Full width" : `Up to ${Number.parseInt(width).toLocaleString("en-US")} px`,
          }))}
        />
      </SettingsField>

      <SpacingControl
        label="Page padding"
        {...getSpacingValues(pageSettings.padding, "page")}
        onChange={padding => onUpdatePageSettings({ padding })}
      />

      {elements.filter(block => !block.parentId).length > 1 && (
        <SettingsField label="Block gap">
          <CustomSelect
            label="Block gap"
            value={pageSettings.gap}
            onChange={gap => onUpdatePageSettings({ gap })}
            options={SPACING_OPTIONS}
          />
        </SettingsField>
      )}
    </>
  );
}
