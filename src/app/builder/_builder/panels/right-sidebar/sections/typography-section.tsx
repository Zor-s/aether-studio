"use client";

import React from "react";
import type { PageSettings, TextRole } from "@/types/builder";
import { FONT_SIZE_MAP } from "@/lib/styles/style-maps";
import type { getInheritedTypography } from "@/lib/styles/style-utils";
import { usesInheritedTextStyle, type ElementStyleKey } from "@/lib/style-scope";
import { getTextDefaults, readTextLineHeight, TEXT_LINE_HEIGHTS, TEXT_ROLE_OPTIONS } from "@/lib/text-presentation";
import ColorPicker from "../color-picker";
import CustomSelect from "../custom-select";
import FontPicker from "../font-picker";
import VisualChoice from "../visual-choice";

const textSizeOptions = Object.entries(FONT_SIZE_MAP).map(([value, size]) => ({
  value,
  label: `${parseFloat(size) * 16} px`,
}));
const lineHeightOptions = Object.entries(TEXT_LINE_HEIGHTS).map(([value, { label }]) => ({ value, label }));

interface TypographySectionProps {
  textRole?: TextRole;
  onTextRoleChange: (value: string) => void;
  onUseTypeDefaults?: () => void;
  inherited: ReturnType<typeof getInheritedTypography>;
  themePalette: PageSettings["themePalette"];
  getStyleValue: (key: ElementStyleKey) => string;
  handleStyleChange: (key: ElementStyleKey, value: string) => void;
  renderLabel: (key: ElementStyleKey, label: string) => React.ReactNode;
}

export default function TypographySection({
  textRole,
  onTextRoleChange,
  onUseTypeDefaults,
  inherited,
  themePalette,
  getStyleValue,
  handleStyleChange,
  renderLabel,
}: TypographySectionProps) {
  const font = getStyleValue("fontFamily");
  const color = getStyleValue("color");
  const inheritsFont = usesInheritedTextStyle(font);
  const inheritsColor = usesInheritedTextStyle(color);
  const fontSource = inherited.fontSource.toLowerCase();
  const colorSource = inherited.colorSource.toLowerCase();
  const defaults = getTextDefaults(textRole);

  return (
    <div className="space-y-2.5">
      <div>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
          <p className="text-xs font-semibold text-foreground">Text type</p>
          {onUseTypeDefaults && (
            <button
              type="button"
              className="rounded-sm text-xs text-accent-primary hover:underline"
              title="Reset size, weight, and line height on all devices"
              onClick={onUseTypeDefaults}
            >
              Use type defaults
            </button>
          )}
        </div>
        <CustomSelect label="Text type" value={textRole ?? "p"} onChange={onTextRoleChange} options={TEXT_ROLE_OPTIONS} />
      </div>
      <div>
        {renderLabel("fontFamily", "Font")}
        <FontPicker
          label="Font"
          value={inheritsFont ? "" : font}
          defaultLabel={`${inherited.font} · From ${fontSource}`}
          defaultValue="inherit"
          onChange={value => {
            if (!inheritsFont || value !== "inherit") handleStyleChange("fontFamily", value);
          }}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="min-w-0">
          {renderLabel("fontSize", "Size")}
          <CustomSelect
            label="Text size"
            value={getStyleValue("fontSize") || defaults.fontSize}
            onChange={value => handleStyleChange("fontSize", value)}
            options={textSizeOptions}
          />
        </div>
        <div className="min-w-0">
          {renderLabel("fontWeight", "Block font weight")}
          <CustomSelect
            label="Block font weight"
            value={getStyleValue("fontWeight") || defaults.fontWeight}
            onChange={value => handleStyleChange("fontWeight", value)}
            options={[
              { value: "font-light", label: "Light" },
              { value: "font-normal", label: "Normal" },
              { value: "font-medium", label: "Medium" },
              { value: "font-semibold", label: "Semi-bold" },
              { value: "font-bold", label: "Bold" },
              { value: "font-extrabold", label: "Extra bold" },
            ]}
          />
        </div>
      </div>

      <div>
        {renderLabel("lineHeight", "Line height")}
        <CustomSelect
          label="Line height"
          value={readTextLineHeight(getStyleValue("lineHeight")) ?? defaults.lineHeight}
          onChange={value => handleStyleChange("lineHeight", value)}
          options={lineHeightOptions}
        />
      </div>

      <div>
        {renderLabel("align", "Text alignment")}
        <VisualChoice
          value={getStyleValue("align") || "left"}
          onChange={value => handleStyleChange("align", value)}
        />
      </div>

      <div>
        {renderLabel("color", "Text color")}
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          {inheritsColor ? (
            <span className="text-xs text-text-muted">From {colorSource}</span>
          ) : (
            <button
              type="button"
              className="rounded-sm text-xs text-accent-primary hover:underline"
              onClick={() => handleStyleChange("color", "inherit")}
            >
              Use {colorSource} color
            </button>
          )}
          <ColorPicker
            label="Choose block text color"
            value={inheritsColor ? inherited.color : color}
            onChange={value => handleStyleChange("color", value)}
            themePalette={themePalette}
          />
        </div>
      </div>
    </div>
  );
}
