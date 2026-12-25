"use client";

import { getBlockFill } from "@/lib/styles/effective-settings";
import { INSPECTOR_TITLES } from "../../../state/builder-labels";
import ColorPicker from "../color-picker";
import CustomSelect from "../custom-select";
import { SettingsField, SettingsSection } from "../settings-panel";
import { useBlockSettings } from "../block-settings-panel";
import ImageUrlField from "./image-url-field";

export function BackgroundColorField() {
  const { element, controls: { handleStyleChange }, pageSettings: { themePalette } } = useBlockSettings();
  return (
    <SettingsField label="Background">
      <ColorPicker label="Choose background color" themePalette={themePalette}
        value={getBlockFill(element) ?? "#ffffff00"}
        onChange={value => handleStyleChange("backgroundColor", value)} />
    </SettingsField>
  );
}

export default function BackgroundSection() {
  const { container, controls: { handleStyleChange } } = useBlockSettings();
  const { backgroundImage: image, backgroundPosition, backgroundSize, backgroundRepeat } = container;
  return (
    <SettingsSection title={INSPECTOR_TITLES.background} icon="palette">
      <BackgroundColorField />
      <ImageUrlField value={image || undefined} onChange={url => handleStyleChange("backgroundImage", url ?? "")}>
        {image && (
          <>
            <SettingsField label="Image size">
              <CustomSelect label="Background image size" value={backgroundSize}
                options={[
                  { value: "cover", label: "Cover" }, { value: "contain", label: "Contain" },
                  { value: "auto", label: "Original" },
                ]}
                onChange={value => handleStyleChange("backgroundSize", value)} />
            </SettingsField>
            <SettingsField label="Position">
              <CustomSelect label="Background image position" value={backgroundPosition}
                options={[
                  { value: "center", label: "Center" }, { value: "top", label: "Top" }, { value: "bottom", label: "Bottom" },
                  { value: "left", label: "Left" }, { value: "right", label: "Right" },
                ]}
                onChange={value => handleStyleChange("backgroundPosition", value)} />
            </SettingsField>
            {backgroundSize !== "cover" && (
              <SettingsField native label="Repeat">
                <input type="checkbox" className="size-4 accent-accent-primary" checked={backgroundRepeat === "repeat"}
                  onChange={event => handleStyleChange("backgroundRepeat", event.target.checked ? "repeat" : "no-repeat")} />
              </SettingsField>
            )}
          </>
        )}
      </ImageUrlField>
    </SettingsSection>
  );
}
