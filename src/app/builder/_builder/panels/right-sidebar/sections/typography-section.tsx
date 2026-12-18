"use client";

import { INSPECTOR_TITLES } from "../../../state/builder-labels";
import type { ReactNode } from "react";
import type { PageSettings, TypographyStyles } from "@/types/builder";
import { FONT_SIZE_MAP } from "@/lib/styles/style-maps";
import type { getInheritedTypography } from "@/lib/styles/style-utils";
import { usesInheritedTextStyle } from "@/lib/style-scope";
import { getTypographyValues, TEXT_LINE_HEIGHTS, type TypographyDefaults, type TypographyStyleKey } from "@/lib/text-presentation";
import ColorPicker from "../color-picker";
import CustomSelect, { type Option } from "../custom-select";
import FontPicker from "../font-picker";
import { SettingsField, SettingsDivider, SettingsSection } from "../settings-panel";
import VisualChoice from "../visual-choice";

const fontSizeLabel = (size: string) => size.endsWith("rem") ? `${parseFloat(size) * 16} px` : size;
const textSizeOptions = Object.entries(FONT_SIZE_MAP).map(([value, size]) => ({ value, label: fontSizeLabel(size) }));
const lineHeightOptions = Object.entries(TEXT_LINE_HEIGHTS).map(([value, { label }]) => ({ value, label }));
const fontWeightOptions = [
  { value: "font-light", label: "Light" },
  { value: "font-normal", label: "Normal" },
  { value: "font-medium", label: "Medium" },
  { value: "font-semibold", label: "Semi-bold" },
  { value: "font-bold", label: "Bold" },
  { value: "font-extrabold", label: "Extra bold" },
];

function selectProps(options: Option[], value: string, defaultValue: string, defaultLabel: string) {
  // A default outside the shared scale clears the override when selected.
  if (!options.some(option => option.value === defaultValue)) {
    const label = defaultLabel === "Default" ? defaultLabel : `${defaultLabel} (Default)`;
    options = [{ value: "", label, display: defaultLabel }, ...options];
    if (value === defaultValue) value = "";
  }
  // Display a saved value even when it is outside the options offered today.
  if (!options.some(option => option.value === value)) {
    options = [{ value, label: value }, ...options];
  }
  return { value, options };
}

interface TypographySectionProps {
  styles: TypographyStyles;
  defaults: TypographyDefaults;
  inherited: ReturnType<typeof getInheritedTypography>;
  themePalette: PageSettings["themePalette"];
  onStyleChange: (key: TypographyStyleKey, value: string) => void;
  fontWeightLabel?: string;
  initiallyOpen?: boolean;
  children?: ReactNode;
}

export default function TypographySection({
  styles,
  defaults,
  inherited,
  themePalette,
  onStyleChange,
  fontWeightLabel = "Font weight",
  initiallyOpen = true,
  children,
}: TypographySectionProps) {
  const { fontFamily: font, color } = styles;
  const { fontSize, fontWeight, lineHeight } = getTypographyValues(styles, defaults);
  const inheritsFont = usesInheritedTextStyle(font);
  const inheritsColor = usesInheritedTextStyle(color);
  const fontSource = inherited.fontSource.toLowerCase();
  const colorSource = inherited.colorSource.toLowerCase();

  return (
    <SettingsSection title={INSPECTOR_TITLES.typography} icon="typography" initiallyOpen={initiallyOpen}>
      {children}
      <SettingsField label="Font" hint={inheritsFont && `From ${fontSource}`}>
        <FontPicker
          label="Font"
          value={inheritsFont ? "" : font ?? ""}
          defaultLabel={`${inherited.font} · From ${fontSource}`}
          defaultDisplay={inherited.font}
          defaultValue="inherit"
          onChange={value => {
            if (!inheritsFont || value !== "inherit") onStyleChange("fontFamily", value);
          }}
        />
      </SettingsField>

      <SettingsField label="Size">
        <CustomSelect
          label="Text size"
          {...selectProps(textSizeOptions, fontSize, defaults.fontSize, fontSizeLabel(defaults.fontSize))}
          onChange={value => onStyleChange("fontSize", value)}
        />
      </SettingsField>
      <SettingsField label="Weight">
        <CustomSelect
          label={fontWeightLabel}
          {...selectProps(fontWeightOptions, fontWeight, defaults.fontWeight, "Inherited")}
          onChange={value => onStyleChange("fontWeight", value)}
        />
      </SettingsField>

      <SettingsDivider />
      <SettingsField label="Line height">
        <CustomSelect
          label="Line height"
          {...selectProps(lineHeightOptions, lineHeight, defaults.lineHeight, "Default")}
          onChange={value => onStyleChange("lineHeight", value)}
        />
      </SettingsField>

      <SettingsField label="Alignment">
        <VisualChoice value={styles.align ?? "left"} onChange={value => onStyleChange("align", value)} />
      </SettingsField>
      <SettingsField
        label="Color"
        hint={inheritsColor && `From ${colorSource}`}
        action={!inheritsColor && (
          <button type="button" className="rounded-sm text-xs text-accent-primary hover:underline"
            onClick={() => onStyleChange("color", "inherit")}>
            Use {colorSource} color
          </button>
        )}
      >
        <ColorPicker
          label="Choose text color"
          value={inheritsColor ? inherited.color : color ?? inherited.color}
          onChange={value => onStyleChange("color", value)}
          themePalette={themePalette}
        />
      </SettingsField>
    </SettingsSection>
  );
}
