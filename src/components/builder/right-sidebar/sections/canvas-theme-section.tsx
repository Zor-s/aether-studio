"use client";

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
    <div className="flex flex-col gap-md">
      <div className="flex flex-col gap-xs">
        <span className="text-xs font-semibold text-foreground">Font</span>
        <FontPicker
          label="Page font"
          value={pageSettings.fontFamily || ""}
          defaultLabel="Default (Inter)"
          defaultValue="Inter"
          onChange={(fontFamily) => onUpdatePageSettings({ fontFamily })}
        />
      </div>
      <div className="flex flex-col gap-2">
        <ColorPicker
          label="Page background"
          showLabel
          value={pageSettings.backgroundColor || "#ffffff"}
          onChange={(backgroundColor) => onUpdatePageSettings({ backgroundColor })}
          themePalette={themePalette}
        />
        <ColorPicker
          label="Default text color"
          showLabel
          value={pageSettings.textColor || "#01303f"}
          onChange={(textColor) => onUpdatePageSettings({ textColor })}
          themePalette={themePalette}
        />
      </div>
    </div>
  );
}
