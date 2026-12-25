import { toImageWidthPercentage } from "@/lib/image-block";
import { INSPECTOR_TITLES } from "../../../state/builder-labels";
import { useBlockSettings } from "../block-settings-panel";
import CustomSelect from "../custom-select";
import { getImageOptions } from "../option-visibility";
import { SettingsField, SettingsSection } from "../settings-panel";
import VisualChoice from "../visual-choice";
import { NumberField } from "./number-field";

const widthOptions = [
  { value: "full", label: "Full (100%)", display: "Full" },
  { value: "3/4", label: "3/4 (75%)", display: "3/4" },
  { value: "1/2", label: "1/2 (50%)", display: "1/2" },
  { value: "1/3", label: "1/3 (33%)", display: "1/3" },
  { value: "percentage", label: "Percentage" },
];

export default function ImageLayoutSection() {
  const { element, layout, controls: { handleStyleChange } } = useBlockSettings();
  const options = getImageOptions(element.styles, layout);
  const { width: imageWidth, widthMode, aspectRatio, align, fit } = options.image;
  const widthValue = imageWidth === "auto" ? "" : imageWidth.slice(0, -1);

  return (
    <SettingsSection title={INSPECTOR_TITLES.imageLayout} icon="layout">
      <SettingsField
        label="Width"
        dependents={options.percentage && (
          <NumberField label="Percent" name="Width percentage" unit="%" min={1} max={100}
            value={Number(widthValue)} allowDecimal
            onChange={value => {
              const width = toImageWidthPercentage(value);
              if (width) handleStyleChange("imageWidth", width);
            }} />
        )}
      >
        <CustomSelect
          label="Width"
          value={widthMode}
          placeholder={imageWidth === "auto" ? "Natural" : "Choose width"}
          options={widthOptions}
          onChange={value => handleStyleChange("imageWidth", value === "percentage"
            ? imageWidth === "auto" ? "100%" : imageWidth
            : value)}
        />
      </SettingsField>

      {options.alignment && (
        <SettingsField label="Alignment">
          <VisualChoice
            label="Image alignment"
            value={align}
            onChange={value => handleStyleChange("align", value)}
          />
        </SettingsField>
      )}

      <SettingsField
        label="Aspect ratio"
        dependents={options.fit && (
          <SettingsField label="Image fit">
            <CustomSelect
              label="Image fit"
              value={fit}
              onChange={value => handleStyleChange("objectFit", value)}
              options={[
                { value: "cover", label: "Cover (crop to fill)", display: "Cover" },
                { value: "contain", label: "Contain (fit inside)", display: "Contain" },
                { value: "fill", label: "Fill (stretch)", display: "Fill" },
                { value: "scale-down", label: "Scale down" },
                { value: "none", label: "None" },
              ]}
            />
          </SettingsField>
        )}
      >
        <CustomSelect
          label="Aspect ratio"
          value={aspectRatio}
          onChange={value => handleStyleChange("aspectRatio", value)}
          options={[
            { value: "auto", label: "Original" },
            { value: "16/9", label: "16:9 (Widescreen)", display: "16:9" },
            { value: "4/3", label: "4:3 (Standard)", display: "4:3" },
            { value: "1/1", label: "1:1 (Square)", display: "1:1" },
            { value: "3/4", label: "3:4 (Portrait)", display: "3:4" },
            { value: "21/9", label: "21:9 (Ultrawide)", display: "21:9" },
          ]}
        />
      </SettingsField>
    </SettingsSection>
  );
}
