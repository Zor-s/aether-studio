"use client";

import { INSPECTOR_TITLES } from "../../../state/builder-labels";
import { SettingsDivider, SettingsSection } from "../settings-panel";
import type { StyleControls } from "../style-controls";
import { getSpacingValues } from "@/lib/spacing";
import SpacingControl from "./spacing-control";

export default function SpacingSection({ getStyleValue, handleStyleChange }: StyleControls) {
  const padding = getStyleValue("padding");
  return (
    <SettingsSection title={INSPECTOR_TITLES.spacing} icon="spacing">
      <SpacingControl
        label="Padding"
        {...getSpacingValues(padding)}
        onChange={value => handleStyleChange("padding", value)}
      />
      <SettingsDivider />
      <SpacingControl
        label="Margin"
        {...getSpacingValues(getStyleValue("margin"), "block")}
        onChange={value => handleStyleChange("margin", value)}
      />
    </SettingsSection>
  );
}
