"use client";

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
    <div className="flex flex-col gap-4">
      <SpacingControl
        label="Page padding"
        description="Space between the page edges and its content."
        {...getSpacingValues(pageSettings.padding, "page")}
        onChange={padding => onUpdatePageSettings({ padding })}
      />

      <div className="space-y-1.5 border-t border-panel-border pt-4">
        <p className="text-xs font-semibold text-foreground">Gap between blocks</p>
        <CustomSelect
          label="Gap between blocks"
          value={pageSettings.gap || "space-lg"}
          onChange={gap => onUpdatePageSettings({ gap })}
          options={SPACING_OPTIONS.slice(0, -1)}
        />
      </div>

      <div className="space-y-1.5 border-t border-panel-border pt-4">
        <p className="text-xs font-semibold text-foreground">Content area</p>
        <CustomSelect
          label="Content area"
          value={pageSettings.widthMode || "boxed-md"}
          onChange={(val) => onUpdatePageSettings({ widthMode: val as PageSettings["widthMode"] })}
          options={[
            { value: "boxed-md", label: "Up to 768 px" },
            { value: "boxed-lg", label: "Up to 1,024 px" },
            { value: "boxed-xl", label: "Up to 1,280 px" },
            { value: "full", label: "Full width" },
          ]}
        />
      </div>
    </div>
  );
}
