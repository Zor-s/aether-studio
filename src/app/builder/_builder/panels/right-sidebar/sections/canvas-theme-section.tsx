"use client";

import { SettingsField } from "../settings-panel";
import type { PageSettings } from "@/types/builder";
import ColorPicker from "../color-picker";
import FontPicker from "../font-picker";

interface CanvasThemeSectionProps {
  pageSettings: PageSettings;
  onUpdatePageSettings: (updates: Partial<PageSettings>) => void;
  themePalette: PageSettings["themePalette"];
}

export default function CanvasThemeSection({ pageSettings, onUpdatePageSettings, themePalette }: CanvasThemeSectionProps) {
  return (
    <>
      <SettingsField label="Font family">
        <FontPicker
          label="Page font"
          value={pageSettings.fontFamily || ""}
          defaultLabel="Default (Inter)"
          defaultValue="Inter"
          onChange={(fontFamily) => onUpdatePageSettings({ fontFamily })}
        />
      </SettingsField>
      <SettingsField label="Text color">
        <ColorPicker
          label="Default text color"
          value={pageSettings.textColor || "#01303f"}
          onChange={(textColor) => onUpdatePageSettings({ textColor })}
          themePalette={themePalette}
        />
      </SettingsField>
      <SettingsField label="Background">
        <ColorPicker
          label="Page background"
          value={pageSettings.backgroundColor || "#ffffff"}
          onChange={(backgroundColor) => onUpdatePageSettings({ backgroundColor })}
          themePalette={themePalette}
        />
      </SettingsField>
    </>
  );
}
