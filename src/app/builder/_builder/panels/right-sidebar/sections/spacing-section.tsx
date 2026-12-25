"use client";

import { INSPECTOR_TITLES } from "../../../state/builder-labels";
import { SettingsDivider, SettingsSection } from "../settings-panel";
import { useBlockSettings } from "../block-settings-panel";
import { getBlockMargin, getSpacingValues } from "@/lib/spacing";
import SpacingControl from "./spacing-control";

export default function SpacingSection() {
  const { element, controls: { handleStyleChange } } = useBlockSettings();
  const { padding } = element.styles;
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
        {...getBlockMargin(element.type, element.styles.margin)}
        onChange={value => handleStyleChange("margin", value)}
      />
    </SettingsSection>
  );
}
