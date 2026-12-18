"use client";

import { getInheritedTypography } from "@/lib/styles/style-utils";
import { createStyleControls, type UpdateBlock } from "./style-controls";
import type { CanvasElement, PageSettings } from "@/types/builder";
import {
  changeTextRole, clearTextTypeOverrides, getTextDefaults,
  hasTextTypeOverrides, TEXT_ROLE_OPTIONS, updateTypographyStyle,
} from "@/lib/text-presentation";
import CustomSelect from "./custom-select";
import SpacingSection from "./sections/spacing-section";
import TypographySection from "./sections/typography-section";
import BorderSection from "./sections/border-section";
import SettingsPanel, { SettingsField } from "./settings-panel";

interface StyleInspectorTabProps {
  selectedElement: CanvasElement;
  onUpdateElement: UpdateBlock;
  pageSettings: PageSettings;
}

export default function StyleInspectorTab({
  selectedElement,
  onUpdateElement,
  pageSettings,
}: StyleInspectorTabProps) {
  const { id, styles } = selectedElement;
  const { themePalette } = pageSettings;
  const inherited = getInheritedTypography(selectedElement, [], pageSettings);
  const controls = createStyleControls(selectedElement, onUpdateElement);

  return (
    <SettingsPanel>
      <TypographySection
        {...{ styles, inherited, themePalette }}
        defaults={getTextDefaults(selectedElement.textRole)}
        fontWeightLabel="Block font weight"
        onStyleChange={(key, value) => onUpdateElement(id, { styles: updateTypographyStyle(styles, key, value) })}
      >
        <SettingsField label="Text type" action={hasTextTypeOverrides(styles) && (
          <button
            type="button"
            className="rounded-sm text-xs text-accent-primary hover:underline"
            title="Restore the size, weight, and line height for this text type"
            onClick={() => onUpdateElement(id, {
              textRole: selectedElement.textRole ?? "p",
              styles: clearTextTypeOverrides(styles),
            })}
          >
            Use type defaults
          </button>
        )}>
          <CustomSelect label="Text type" value={selectedElement.textRole ?? "p"} options={TEXT_ROLE_OPTIONS}
            onChange={value => {
              const updates = changeTextRole(selectedElement, value);
              if (updates) onUpdateElement(id, updates);
            }}
          />
        </SettingsField>
      </TypographySection>
      <SpacingSection {...controls} />
      <BorderSection themePalette={themePalette} {...controls} />
    </SettingsPanel>
  );
}
