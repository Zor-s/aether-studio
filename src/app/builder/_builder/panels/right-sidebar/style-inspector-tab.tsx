"use client";

import { getInheritedTypography, getResolvedStyles } from "@/lib/compiler/style-utils";
import { updateStyleForDevice, type ElementStyleKey } from "@/lib/style-scope";
import type { ResponsiveDevice } from "@/lib/responsive";
import type { CanvasElement, PageSettings } from "@/types/builder";
import {
  changeTextRole, clearTextTypeOverrides, DEFAULT_TEXT_BORDER_COLOR, getTextDefaults,
  hasTextTypeOverrides, readTextLineHeight, TEXT_LINE_HEIGHTS,
} from "@/lib/text-presentation";
import CustomSelect from "./custom-select";
import SpacingSection from "./sections/spacing-section";
import TypographySection from "./sections/typography-section";
import AppearanceSection from "./sections/appearance-section";
import SettingsPanel, { SettingsSection } from "./settings-panel";

const deviceLabels: Record<ResponsiveDevice, string> = { desktop: "Desktop", tablet: "Tablet", mobile: "Phone" };
const lineHeightOptions = Object.entries(TEXT_LINE_HEIGHTS).map(([value, { label }]) => ({ value, label }));

interface StyleInspectorTabProps {
  activeDevice: ResponsiveDevice;
  canvasDevice: ResponsiveDevice;
  selectedElement: CanvasElement;
  onUpdateElement: (id: string, updates: Partial<CanvasElement>) => void;
  pageSettings: PageSettings;
}

export default function StyleInspectorTab({
  activeDevice,
  canvasDevice,
  selectedElement,
  onUpdateElement,
  pageSettings,
}: StyleInspectorTabProps) {
  const { id, styles } = selectedElement;
  const { themePalette } = pageSettings;
  const resolvedStyles = getResolvedStyles(selectedElement, activeDevice);
  const inherited = getInheritedTypography(selectedElement, [], activeDevice, pageSettings);
  const activeOverrides = activeDevice === "desktop" ? undefined : styles[activeDevice];
  const getStyleValue = (key: ElementStyleKey) => String(resolvedStyles[key] ?? "");

  const handleStyleChange = (key: ElementStyleKey, value: string) => {
    let nextStyles = updateStyleForDevice(styles, activeDevice, key, value);
    const enablesBorder = key === "borderStyle" && value !== "none";
    if ((enablesBorder || key === "borderColor") && resolvedStyles.borderWidth === undefined) {
      nextStyles = updateStyleForDevice(nextStyles, activeDevice, "borderWidth", "1");
    }
    if (enablesBorder && !resolvedStyles.borderColor) {
      nextStyles = updateStyleForDevice(nextStyles, activeDevice, "borderColor", DEFAULT_TEXT_BORDER_COLOR);
    }
    onUpdateElement(id, { styles: nextStyles });
  };

  const renderLabel = (key: ElementStyleKey, label: string) => {
    const widerDevice = activeDevice === "mobile" && styles.tablet?.[key] !== undefined ? "tablet" : "desktop";
    const widerLabel = deviceLabels[widerDevice];
    const overridden = activeOverrides?.[key] !== undefined;
    const value = getStyleValue(key);
    const followsWider = activeDevice !== "desktop" && value && value !== "inherit";

    return (
      <div className="mb-1 flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
        <span className="text-xs font-semibold text-foreground">{label}</span>
        {overridden ? (
          <button
            type="button"
            className="rounded-sm text-xs text-accent-primary hover:underline"
            title={`Use the ${widerLabel} setting`}
            aria-label={`Reset ${label.toLowerCase()} to ${widerLabel}`}
            onClick={() => {
              if (activeDevice === "desktop") return;
              const next = { ...styles };
              const overrides = { ...activeOverrides };
              delete overrides[key];
              if (Object.keys(overrides).length) next[activeDevice] = overrides;
              else delete next[activeDevice];
              onUpdateElement(id, { styles: next });
            }}
          >
            Reset
          </button>
        ) : followsWider ? (
          <span className="text-xs text-text-muted">From {widerLabel}</span>
        ) : null}
      </div>
    );
  };

  return (
    <>
      <div aria-live="polite">
        {canvasDevice !== activeDevice && (
          <p className="mx-3 mb-1.5 px-3 text-xs text-text-muted">
            Editing {deviceLabels[activeDevice]} styles. Canvas shows {deviceLabels[canvasDevice]}.
          </p>
        )}
      </div>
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
        <SettingsSection title="For review" collapsible>
          {renderLabel("lineHeight", "Line height")}
          <CustomSelect
            label="Line height"
            value={readTextLineHeight(resolvedStyles.lineHeight) ?? getTextDefaults(selectedElement.textRole).lineHeight}
            onChange={value => handleStyleChange("lineHeight", value)}
            options={lineHeightOptions}
          />
        </SettingsSection>
        <SettingsSection title="Spacing" collapsible>
          <SpacingSection {...{ getStyleValue, handleStyleChange, renderLabel }} />
        </SettingsSection>
        <SettingsSection title="Border" collapsible>
          <AppearanceSection {...{ themePalette, getStyleValue, handleStyleChange, renderLabel }} />
        </SettingsSection>
      </SettingsPanel>
    </>
  );
}
