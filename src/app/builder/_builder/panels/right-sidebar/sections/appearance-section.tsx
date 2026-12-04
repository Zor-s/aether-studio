"use client";

import type { ReactNode } from "react";
import type { PageSettings } from "@/types/builder";
import type { ElementStyleKey } from "@/lib/style-scope";
import { DEFAULT_TEXT_BORDER_COLOR } from "@/lib/text-presentation";
import CustomSelect from "../custom-select";
import ColorPicker from "../color-picker";

interface AppearanceSectionProps {
  getStyleValue: (key: ElementStyleKey) => string;
  handleStyleChange: (key: ElementStyleKey, value: string) => void;
  renderLabel: (key: ElementStyleKey, label: string) => ReactNode;
  themePalette: PageSettings["themePalette"];
}

export default function AppearanceSection({
  getStyleValue,
  handleStyleChange,
  renderLabel,
  themePalette,
}: AppearanceSectionProps) {

  return (
    <div className="flex flex-col gap-sm">
      <div className="flex flex-col gap-sm bg-background/20 border border-panel-border/40 rounded-xl p-sm">
        <div>
          {renderLabel("borderStyle", "Border style")}
          <CustomSelect
            label="Border style"
            value={getStyleValue("borderStyle") || "none"}
            onChange={value => handleStyleChange("borderStyle", value)}
            options={[
              { value: "none", label: "None" },
              { value: "solid", label: "Solid" },
              { value: "dashed", label: "Dashed" },
              { value: "dotted", label: "Dotted" },
            ]}
          />
        </div>

        {getStyleValue("borderStyle") && getStyleValue("borderStyle") !== "none" && (
          <div className="flex flex-col gap-sm border-t border-panel-border/20 pt-sm animate-slideDown">
            <div>
              {renderLabel("borderWidth", "Border thickness")}
              <div className="flex items-center gap-sm shrink-0">
                <input
                  type="range"
                  aria-label="Border thickness"
                  min="1"
                  max="8"
                  step="1"
                  value={getStyleValue("borderWidth") || "1"}
                  onChange={(e) => handleStyleChange("borderWidth", e.target.value)}
                  className="w-20 accent-accent-primary cursor-pointer"
                />
                <span className="text-xs font-mono font-bold text-foreground w-6 text-right">
                  {getStyleValue("borderWidth") || "1"}px
                </span>
              </div>
            </div>

            <div>
              {renderLabel("borderColor", "Border color")}
              <ColorPicker
                label="Choose border color"
                value={getStyleValue("borderColor") || DEFAULT_TEXT_BORDER_COLOR}
                onChange={value => handleStyleChange("borderColor", value)}
                themePalette={themePalette}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
