"use client";

import type { ReactNode } from "react";
import type { ElementStyleKey } from "@/lib/style-scope";
import { getSpacingValues } from "@/lib/spacing";
import SpacingControl from "./spacing-control";

interface SpacingSectionProps {
  getStyleValue: (key: ElementStyleKey) => string;
  handleStyleChange: (key: ElementStyleKey, value: string) => void;
  renderLabel: (key: ElementStyleKey, label: string) => ReactNode;
}

export default function SpacingSection({ getStyleValue, handleStyleChange, renderLabel }: SpacingSectionProps) {
  const padding = getStyleValue("padding");
  return (
    <div className="flex flex-col gap-4">
      <SpacingControl
        label="Padding"
        heading={renderLabel("padding", "Padding")}
        description="Room inside this block."
        {...getSpacingValues(padding)}
        onChange={value => handleStyleChange("padding", value)}
      />
      <div className="border-t border-panel-border pt-4">
        <SpacingControl
          label="Margin"
          heading={renderLabel("margin", "Margin")}
          description="Room around this block."
          {...getSpacingValues(getStyleValue("margin"), "block")}
          onChange={value => handleStyleChange("margin", value)}
        />
      </div>
    </div>
  );
}
