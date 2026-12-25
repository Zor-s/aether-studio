import { INSPECTOR_TITLES } from "../../../state/builder-labels";
import { useBlockSettings } from "../block-settings-panel";
import CustomSelect from "../custom-select";
import { getButtonOptions } from "../option-visibility";
import { SettingsField, SettingsSection } from "../settings-panel";
import VisualChoice from "../visual-choice";

export default function ButtonLayoutSection() {
  const { element, layout, controls: { handleStyleChange } } = useBlockSettings();
  const options = getButtonOptions(element, layout);
  return (
    <SettingsSection title={INSPECTOR_TITLES.buttonLayout} icon="layout">
      <SettingsField label="Width">
        <CustomSelect label="Button width" value={options.button.width}
          options={[{ value: "auto", label: "Fit label" }, { value: "full", label: "Full width" }]}
          onChange={value => handleStyleChange("buttonWidth", value)} />
      </SettingsField>
      {options.position && (
        <SettingsField label="Position">
          <VisualChoice label="Button position" value={options.button.position}
            onChange={value => handleStyleChange("buttonAlign", value)} />
        </SettingsField>
      )}
    </SettingsSection>
  );
}
