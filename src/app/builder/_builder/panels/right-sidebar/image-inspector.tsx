"use client";

import { getImageValues } from "@/lib/image-block";
import { useState } from "react";
import { INSPECTOR_TITLES } from "../../state/builder-labels";
import type { CanvasElement } from "@/types/builder";
import { useBlockSettings } from "./block-settings-panel";
import ImageLayoutSection from "./sections/image-layout-section";
import CustomSelect from "./custom-select";
import BorderSection from "./sections/border-section";
import SpacingSection from "./sections/spacing-section";
import TypographySection from "./sections/typography-section";
import ImageUrlField from "./sections/image-url-field";
import ShadowField from "./sections/shadow-field";
import { inputClass as fieldClass, SettingsField, SettingsDivider, SettingsSection } from "./settings-panel";
import LinkFields from "./sections/link-fields";

type ImageDraft = {
  alt: string;
  caption: string;
};

function getDraft({ alt, caption }: CanvasElement): ImageDraft {
  return {
    alt: alt ?? "",
    caption: caption ?? "",
  };
}

export default function ImageInspector() {
  return (
    <>
      <ImageContentSection />
      <ImageLayoutSection />
      <SpacingSection />
      <BorderSection showCorners>
        <ImageEffects />
      </BorderSection>
    </>
  );
}

function ImageContentSection() {
  const { element, onUpdate, controls: { handleStyleChange } } = useBlockSettings();
  const { id, src, alt, caption } = element;
  const savedKey = JSON.stringify([alt, caption]);
  const [previousKey, setPreviousKey] = useState(savedKey);
  const [draft, setDraft] = useState(() => getDraft(element));
  if (savedKey !== previousKey) {
    setPreviousKey(savedKey);
    setDraft(getDraft(element));
  }

  return (
    <SettingsSection title={INSPECTOR_TITLES.imageContent} icon="image" initiallyOpen>
      <ImageUrlField value={src} onChange={url => onUpdate(id, { src: url })} />

      <SettingsField native label="Alt text">
        <input
          name="alt"
          value={draft.alt}
          onChange={event => {
            const value = event.target.value;
            setDraft(current => ({ ...current, alt: value }));
            onUpdate(id, { alt: value });
          }}
          className={fieldClass}
        />
      </SettingsField>

      <SettingsDivider />
      <SettingsField
        native
        label="Caption"
        dependents={<TypographySection source="caption" initiallyOpen={false} />}
      >
        <textarea
          rows={2}
          value={draft.caption}
          onChange={event => {
            const value = event.target.value;
            setDraft(current => ({ ...current, caption: value }));
            onUpdate(id, { caption: value });
          }}
          onBlur={() => {
            const trimmed = draft.caption.trim();
            if (trimmed !== draft.caption) {
              setDraft(current => ({ ...current, caption: trimmed }));
              onUpdate(id, { caption: trimmed });
            }
          }}
          className={`${fieldClass} resize-y`}
        />
      </SettingsField>

      <SettingsDivider />
      <SettingsSection title={INSPECTOR_TITLES.imageLink} icon="link">
        <LinkFields accessibleName={draft.alt} />
      </SettingsSection>

      <SettingsField label="Loading">
        <CustomSelect
          label="Loading"
          value={getImageValues(element.styles).loading}
          onChange={value => handleStyleChange("loading", value)}
          options={[
            { value: "lazy", label: "Lazy (default)", display: "Lazy" },
            { value: "eager", label: "Eager (above the fold)", display: "Eager" },
          ]}
        />
      </SettingsField>
    </SettingsSection>
  );
}

function ImageEffects() {
  const { element, controls: { handleStyleChange } } = useBlockSettings();
  const { hover, shadow } = getImageValues(element.styles);
  return (
    <>
      <ShadowField value={shadow} onChange={value => handleStyleChange("imageShadow", value)} />

      <SettingsField label="Hover effect">
        <CustomSelect
          label="Hover effect"
          value={hover}
          onChange={value => handleStyleChange("imageHover", value)}
          options={[
            { value: "none", label: "None" },
            { value: "zoom", label: "Zoom" },
            { value: "lift", label: "Lift" },
            { value: "glow", label: "Glow" },
            { value: "grayscale", label: "Grayscale to color" },
            { value: "opacity", label: "Fade" },
          ]}
        />
      </SettingsField>
    </>
  );
}
