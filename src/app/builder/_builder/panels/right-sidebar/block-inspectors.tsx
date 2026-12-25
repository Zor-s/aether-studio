"use client";

import { getButtonValues, BUTTON_LABEL } from "@/lib/styles/effective-settings";
import { INSPECTOR_TITLES } from "../../state/builder-labels";
import { useBlockSettings } from "./block-settings-panel";
import ButtonLayoutSection from "./sections/button-layout-section";
import { inputClass, SettingsField, SettingsSection, SettingsDivider } from "./settings-panel";
import BorderSection from "./sections/border-section";
import TypographySection from "./sections/typography-section";
import SpacingSection from "./sections/spacing-section";
import ContainerLayoutSection from "./sections/container-layout-section";
import SizeSection from "./sections/size-section";
import BackgroundSection from "./sections/background-section";
import ShadowField from "./sections/shadow-field";
import { NumberField } from "./sections/number-field";
import LinkFields from "./sections/link-fields";
import CustomSelect from "./custom-select";

export function ButtonInspector() {
  const { element, onUpdate, controls } = useBlockSettings();
  const { id, content } = element;
  const button = getButtonValues(element);
  return (
    <>
      <SettingsSection title={INSPECTOR_TITLES.buttonContent} icon="link" initiallyOpen>
        <SettingsField native label="Label" dependents={<TypographySection source="button" initiallyOpen={false} />}>
          <input className={inputClass} value={content} placeholder={BUTTON_LABEL}
            onChange={event => onUpdate(id, { content: event.target.value })} />
        </SettingsField>
        <SettingsDivider />
        <LinkFields accessibleName={button.label} />
      </SettingsSection>
      <ButtonLayoutSection />
      <SpacingSection />
      <BorderSection showCorners showBackground>
        <SettingsField label="Hover effect">
          <CustomSelect label="Hover effect" value={button.hover}
            options={[
              { value: "none", label: "None" }, { value: "lift", label: "Lift" },
              { value: "scale", label: "Zoom" }, { value: "glow", label: "Glow" },
              { value: "shine", label: "Brighten" },
            ]}
            onChange={value => controls.handleStyleChange("hoverEffect", value)} />
        </SettingsField>
      </BorderSection>
    </>
  );
}

export function ContainerInspector() {
  const { controls, container } = useBlockSettings();
  return (
    <>
      <ContainerLayoutSection />
      <SizeSection />
      <SpacingSection />
      <BackgroundSection />
      <BorderSection showCorners />
      <SettingsSection title={INSPECTOR_TITLES.effects} icon="effects">
        <ShadowField value={container.shadow} onChange={value => controls.handleStyleChange("shadow", value)} />
        <NumberField label="Opacity" name="Opacity (%)" min={0} max={100} unit="%"
          value={Number(container.opacity)}
          onChange={value => controls.handleStyleChange("opacity", String(value))} />
      </SettingsSection>
    </>
  );
}
