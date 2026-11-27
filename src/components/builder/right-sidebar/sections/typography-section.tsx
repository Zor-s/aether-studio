"use client";

import React from "react";
import type { CanvasElement, PageSettings } from "@/types/builder";
import type { getInheritedTypography } from "@/lib/compiler/style-utils";
import { usesInheritedTextStyle } from "@/lib/style-scope";
import ColorPicker from "../color-picker";
import CustomSelect from "../custom-select";
import FontPicker from "../font-picker";
import VisualChoice from "../visual-choice";

interface TypographySectionProps {
  inherited: ReturnType<typeof getInheritedTypography>;
  themePalette: PageSettings["themePalette"];
  getStyleValue: (key: Exclude<keyof NonNullable<CanvasElement["styles"]>, "mobile" | "tablet">) => string;
  handleStyleChange: (key: Exclude<keyof NonNullable<CanvasElement["styles"]>, "mobile" | "tablet">, value: string) => void;
  renderLabel: (key: Exclude<keyof NonNullable<CanvasElement["styles"]>, "mobile" | "tablet">, label: string) => React.ReactNode;
}

export default function TypographySection({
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

  return (
    <div className="space-y-2.5">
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
            value={getStyleValue("fontSize") || "text-md"}
            onChange={value => handleStyleChange("fontSize", value)}
            options={[
              { value: "text-xs", label: "Tiny" },
              { value: "text-sm", label: "Small" },
              { value: "text-md", label: "Medium" },
              { value: "text-lg", label: "Large" },
              { value: "text-xl", label: "Larger" },
              { value: "text-2xl", label: "Extra large" },
              { value: "text-3xl", label: "Largest" },
            ]}
          />
        </div>
        <div className="min-w-0">
          {renderLabel("fontWeight", "Weight")}
          <CustomSelect
            label="Font weight"
            value={getStyleValue("fontWeight") || "font-medium"}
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
