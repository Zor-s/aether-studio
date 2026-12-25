"use client";

import { getContainerOptions } from "../option-visibility";
import { STACK_WIDTH } from "@/lib/container-layout";
import { INSPECTOR_TITLES } from "../../../state/builder-labels";
import CustomSelect from "../custom-select";
import { SettingsDivider, SettingsField, SettingsSection } from "../settings-panel";
import { useBlockSettings } from "../block-settings-panel";
import { SPACING_OPTIONS } from "./spacing-control";

const modes = [
  { value: "column", label: "Vertical stack", display: "Stack", path: "M3 3h18v7H3zM3 14h18v7H3z" },
  { value: "row", label: "Horizontal row", display: "Row", path: "M3 3h7v18H3zM14 3h7v18h-7z" },
  { value: "grid", label: "Grid", path: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" },
  { value: "free", label: "Free positioning", display: "Free", path: "M3 3h11v11H3zM14 10h7v11H10v-7" },
].map(({ path, ...option }) => ({
  ...option,
  icon: (
    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round">
      <path d={path} />
    </svg>
  ),
}));

const columnCounts = Array.from({ length: 6 }, (_, index) => ({
  value: String(index + 1), label: String(index + 1),
}));

function positions(horizontal: boolean) {
  return [
    { value: "start", label: horizontal ? "Left" : "Top" },
    { value: "center", label: "Center" },
    { value: "end", label: horizontal ? "Right" : "Bottom" },
  ];
}

export default function ContainerLayoutSection() {
  const { element, elements, layout, container, controls: { handleStyleChange } } = useBlockSettings();
  const options = getContainerOptions(element, elements, layout);
  const mode = options.mode;
  const row = options.horizontal;
  const { responsive } = container;
  const hint = options.stacked ? "Stacked at this width. Choose Keep layout to see the original layout."
    : mode === "free" && "Select a child to set its position and width.";
  return (
    <SettingsSection title={INSPECTOR_TITLES.containerLayout} icon="layout" initiallyOpen>
      <SettingsField label="Mode" hint={hint}
        dependents={options.columns ? (
          <SettingsField label="Columns">
            <CustomSelect label="Columns" options={columnCounts} value={container.columns}
              onChange={value => handleStyleChange("columns", value)} />
          </SettingsField>
        ) : options.wrap && (
          <SettingsField label="Wrap">
            <CustomSelect label="Wrap" value={container.wrap}
              options={[{ value: "nowrap", label: "One row" }, { value: "wrap", label: "Wrap to new rows", display: "Wrap" }]}
              onChange={value => handleStyleChange("wrap", value)} />
          </SettingsField>
        )}>
        <CustomSelect label="Layout mode" options={modes} value={mode}
          onChange={value => handleStyleChange("direction", value)} />
      </SettingsField>
      {options.distribution && (
        <SettingsField label="Distribution">
          <CustomSelect label="Distribution" value={container.justify}
            options={[...positions(row), { value: "between", label: "Space between", display: "Between" }]}
            onChange={value => handleStyleChange("justify", value)} />
        </SettingsField>
      )}
      {options.alignment && (
        <SettingsField label="Alignment">
          <CustomSelect label="Child alignment" value={container.alignItems}
            options={[...positions(!row && mode !== "grid"), { value: "stretch", label: "Stretch" }]}
            onChange={value => handleStyleChange("alignItems", value)} />
        </SettingsField>
      )}
      {options.gap && (
        <SettingsField label="Gap">
          <CustomSelect label="Gap" value={container.gap} options={SPACING_OPTIONS}
            onChange={value => handleStyleChange("gap", value)} />
        </SettingsField>
      )}
      {options.responsive && (
        <>
          <SettingsDivider />
          <SettingsField label="When narrow" hint={responsive !== "keep" &&
            `At ${STACK_WIDTH} px or less of ${responsive === "page" ? "page" : "container"} width`}>
            <CustomSelect label="When narrow" value={responsive}
              options={[
                { value: "stack", label: "Stack vertically", display: "Stack" },
                { value: "page", label: "Stack on narrow pages", display: "By page" },
                { value: "keep", label: "Keep layout", display: "Keep" },
              ]}
              onChange={value => handleStyleChange("responsive", value)} />
          </SettingsField>
        </>
      )}
    </SettingsSection>
  );
}
