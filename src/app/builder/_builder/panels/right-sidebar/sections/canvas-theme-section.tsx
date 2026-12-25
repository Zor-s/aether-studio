"use client";

import { PAGE_DEFAULTS } from "@/lib/styles/effective-settings";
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
          value={pageSettings.fontFamily}
          defaultLabel={`Default (${PAGE_DEFAULTS.fontFamily})`}
          defaultValue="Inter"
          onChange={(fontFamily) => onUpdatePageSettings({ fontFamily })}
        />
      </SettingsField>
      <SettingsField label="Text color">
        <ColorPicker
          label="Default text color"
          value={pageSettings.textColor}
          onChange={(textColor) => onUpdatePageSettings({ textColor })}
          themePalette={themePalette}
        />
      </SettingsField>
      <SettingsField label="Background">
        <ColorPicker
          label="Page background"
          value={pageSettings.backgroundColor}
          onChange={(backgroundColor) => onUpdatePageSettings({ backgroundColor })}
          themePalette={themePalette}
        />
      </SettingsField>
    </>
  );
}
