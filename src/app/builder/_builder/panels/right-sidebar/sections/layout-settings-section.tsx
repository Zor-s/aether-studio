"use client";

import { SettingsField } from "../settings-panel";
import type { PageSettings } from "@/types/builder";
import { getSpacingValues } from "@/lib/spacing";
import CustomSelect from "../custom-select";
import SpacingControl, { SPACING_OPTIONS } from "./spacing-control";

interface LayoutSettingsSectionProps {
  pageSettings: PageSettings;
  onUpdatePageSettings: (updates: Partial<PageSettings>) => void;
}

export default function LayoutSettingsSection({ pageSettings, onUpdatePageSettings }: LayoutSettingsSectionProps) {
  return (
    <>
      <SettingsField label="Content width">
        <CustomSelect
          label="Content width"
          value={pageSettings.widthMode || "boxed-md"}
          onChange={(val) => onUpdatePageSettings({ widthMode: val as PageSettings["widthMode"] })}
          options={[
            { value: "boxed-md", label: "Up to 768 px" },
            { value: "boxed-lg", label: "Up to 1,024 px" },
            { value: "boxed-xl", label: "Up to 1,280 px" },
            { value: "full", label: "Full width" },
          ]}
        />
      </SettingsField>

      <SpacingControl
        label="Page padding"
        {...getSpacingValues(pageSettings.padding, "page")}
        onChange={padding => onUpdatePageSettings({ padding })}
      />

      <SettingsField label="Block gap">
        <CustomSelect
          label="Block gap"
          value={pageSettings.gap || "space-lg"}
          onChange={gap => onUpdatePageSettings({ gap })}
          options={SPACING_OPTIONS.slice(0, -1)}
        />
      </SettingsField>
    </>
  );
}
