"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { InspectorLayout } from "./option-visibility";
import { InspectorLayoutContext } from "./use-inspector-layout";
import { getFreePosition, resolveContainerStyles } from "@/lib/container-layout";
import type { CanvasElement, PageSettings } from "@/types/builder";
import { INSPECTOR_TITLES } from "../../state/builder-labels";
import SettingsPanel, { SettingsSection } from "./settings-panel";
import { NumberField } from "./sections/number-field";
import { createStyleControls, type StyleControls, type UpdateBlock } from "./style-controls";

interface BlockData {
  element: CanvasElement;
  elements: CanvasElement[];
  pageSettings: PageSettings;
  onUpdate: UpdateBlock;
}

interface BlockSettings extends BlockData {
  controls: StyleControls;
  layout: InspectorLayout;
  container: ReturnType<typeof resolveContainerStyles>;
  freeChild: boolean;
}

const BlockSettingsContext = createContext<BlockSettings | null>(null);

export function useBlockSettings() {
  const settings = useContext(BlockSettingsContext);
  if (!settings) throw new Error("Block settings require a BlockSettingsPanel");
  return settings;
}

// Both inspector surfaces bind the selection once. Sections own their visibility rules.
export default function BlockSettingsPanel({ children, ...data }: BlockData & { children: ReactNode }) {
  const { element, elements, onUpdate } = data;
  const controls = createStyleControls(element, onUpdate);
  const layout = useContext(InspectorLayoutContext);
  const container = resolveContainerStyles(element.styles, layout.stacked);
  const parent = element.parentId ? elements.find(item => item.id === element.parentId) : undefined;
  // The measured parent wins when a Free layout stacks on narrow screens.
  const freeChild = layout.freeParent ?? (parent?.styles.direction === "free");
  return (
    <BlockSettingsContext value={{ ...data, controls, layout, container, freeChild }}>
      <SettingsPanel>
        {freeChild && <PositionSection />}
        {children}
      </SettingsPanel>
    </BlockSettingsContext>
  );
}

function PositionSection() {
  const { element, elements, controls, layout: { canMoveVertically } } = useBlockSettings();
  const index = elements.filter(item => item.parentId === element.parentId).findIndex(item => item.id === element.id);
  const { x, y, width } = getFreePosition(element, Math.max(0, index));
  return (
    <SettingsSection title={INSPECTOR_TITLES.freePosition} icon="spacing" initiallyOpen>
      {width < 100 && (
        <NumberField label="Horizontal" name="Horizontal position (%)" unit="%" min={0} max={100} value={x}
          onChange={value => controls.handleStyleChange("freeX", String(value))} />
      )}
      {canMoveVertically !== false && (
        <NumberField label="Vertical" name="Vertical position (%)" unit="%" min={0} max={100} value={y}
          onChange={value => controls.handleStyleChange("freeY", String(value))} />
      )}
      <NumberField label="Width" name="Free width (%)" unit="%" min={10} max={100} value={width}
        onChange={value => controls.handleStyleChange("freeWidth", String(value))} />
      {(width < 100 || canMoveVertically !== false) && (
        <p className="text-xs text-text-muted">Positions use the available space, from 0% at the start to 100% at the end.</p>
      )}
    </SettingsSection>
  );
}
