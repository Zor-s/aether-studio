"use client";

import { getInheritedTypography } from "@/lib/styles/style-utils";
import { updateElementStyle, type ElementStyleKey } from "@/lib/style-scope";
import type { CanvasElement, PageSettings } from "@/types/builder";
import {
  changeTextRole, clearTextTypeOverrides, DEFAULT_TEXT_BORDER_COLOR, hasTextTypeOverrides,
} from "@/lib/text-presentation";
import SpacingSection from "./sections/spacing-section";
import TypographySection from "./sections/typography-section";
import AppearanceSection from "./sections/appearance-section";
import SettingsPanel, { SettingsSection } from "./settings-panel";


interface StyleInspectorTabProps {
  selectedElement: CanvasElement;
  onUpdateElement: (id: string, updates: Partial<CanvasElement>) => void;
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
  const getStyleValue = (key: ElementStyleKey) => String(styles[key] ?? "");

  const handleStyleChange = (key: ElementStyleKey, value: string) => {
    let nextStyles = updateElementStyle(styles, key, value);
    const enablesBorder = key === "borderStyle" && value !== "none";
    if ((enablesBorder || key === "borderColor") && styles.borderWidth === undefined) {
      nextStyles = updateElementStyle(nextStyles, "borderWidth", "1");
    }
    if (enablesBorder && !styles.borderColor) {
      nextStyles = updateElementStyle(nextStyles, "borderColor", DEFAULT_TEXT_BORDER_COLOR);
    }
    onUpdateElement(id, { styles: nextStyles });
  };

  const renderLabel = (_key: ElementStyleKey, label: string) => (
    <div className="mb-1 text-xs font-semibold text-foreground">{label}</div>
  );

  return (
    <SettingsPanel>
      <SettingsSection title="Typography">
        <TypographySection
          {...{ inherited, themePalette, getStyleValue, handleStyleChange, renderLabel }}
          textRole={selectedElement.textRole}
          onTextRoleChange={value => {
            const updates = changeTextRole(selectedElement, value);
            if (updates) onUpdateElement(id, updates);
          }}
          onUseTypeDefaults={hasTextTypeOverrides(styles) ? () => onUpdateElement(id, {
            textRole: selectedElement.textRole ?? "p",
            styles: clearTextTypeOverrides(styles),
          }) : undefined}
        />
      </SettingsSection>
      <SettingsSection title="Spacing" collapsible>
        <SpacingSection {...{ getStyleValue, handleStyleChange, renderLabel }} />
      </SettingsSection>
      <SettingsSection title="Border" collapsible>
        <AppearanceSection {...{ themePalette, getStyleValue, handleStyleChange, renderLabel }} />
      </SettingsSection>
    </SettingsPanel>
  );
}
