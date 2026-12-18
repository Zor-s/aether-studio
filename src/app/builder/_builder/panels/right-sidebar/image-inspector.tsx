"use client";

import { INSPECTOR_TITLES } from "../../state/builder-labels";
import { useId, useState } from "react";
import { getImageWidth, readImageLink, readImageUrl, toImageWidthPercentage } from "@/lib/image-block";
import { createStyleControls, type StyleControls, type UpdateBlock } from "./style-controls";
import { getInheritedTypography } from "@/lib/styles/style-utils";
import { CAPTION_TYPOGRAPHY_DEFAULTS, readTypographyStyles } from "@/lib/text-presentation";
import type { CanvasElement, PageSettings } from "@/types/builder";
import CustomSelect from "./custom-select";
import BorderSection from "./sections/border-section";
import SpacingSection from "./sections/spacing-section";
import TypographySection from "./sections/typography-section";
import SettingsPanel, { SettingsField, SettingsDivider, SettingsSection } from "./settings-panel";
import VisualChoice from "./visual-choice";

const fieldClass = "min-h-10 min-w-0 w-full rounded-lg border border-panel-border bg-background px-2 py-2 text-xs font-normal text-foreground";

const widthOptions = [
  { value: "full", label: "Full (100%)", display: "Full" },
  { value: "3/4", label: "3/4 (75%)", display: "3/4" },
  { value: "1/2", label: "1/2 (50%)", display: "1/2" },
  { value: "1/3", label: "1/3 (33%)", display: "1/3" },
  { value: "percentage", label: "Percentage" },
];

type ImageDraft = {
  src: string;
  alt: string;
  caption: string;
  linkLabel: string;
  link: string;
};

function getDraft({ src, alt, caption, link, imageLinkLabel }: CanvasElement): ImageDraft {
  return {
    src: src ?? "",
    alt: alt ?? "",
    caption: caption ?? "",
    linkLabel: imageLinkLabel ?? "",
    link: link ?? "",
  };
}

interface ImageInspectorProps {
  element: CanvasElement;
  onUpdate: UpdateBlock;
  pageSettings: PageSettings;
}

export default function ImageInspector(props: ImageInspectorProps) {
  const controls = createStyleControls(props.element, props.onUpdate);
  return (
    <SettingsPanel>
      <ImageContentSection {...props} {...controls} />
      <ImageLayoutSection {...controls} />
      <SpacingSection {...controls} />
      <BorderSection showCorners themePalette={props.pageSettings.themePalette} {...controls}>
        <ImageEffects {...controls} />
      </BorderSection>
    </SettingsPanel>
  );
}

function ImageContentSection({
  element, onUpdate, pageSettings, getStyleValue, handleStyleChange,
}: ImageInspectorProps & StyleControls) {
  const { id, src, alt, caption, link, linkTarget, imageLinkLabel } = element;
  const { themePalette } = pageSettings;
  const captionTypography = element.captionTypography ?? {};
  const inherited = getInheritedTypography(element, [], pageSettings);
  const savedKey = JSON.stringify([src, alt, caption, link, linkTarget, imageLinkLabel]);
  const [previousKey, setPreviousKey] = useState(savedKey);
  const [draft, setDraft] = useState(() => getDraft(element));
  const [errors, setErrors] = useState<{ src?: string; link?: string }>({});
  const srcErrorId = useId();
  const linkErrorId = useId();

  if (savedKey !== previousKey) {
    setPreviousKey(savedKey);
    setDraft(getDraft(element));
    setErrors({});
  }

  const hasValidLink = Boolean(readImageLink(draft.link));

  return (
    <SettingsSection title={INSPECTOR_TITLES.imageContent} icon="image" initiallyOpen>
      <SettingsField
        native
        label="Image URL"
        hint={errors.src && (
          <span id={srcErrorId} role="alert" className="text-xs text-red-500">
            {errors.src}
          </span>
        )}
      >
        <input
          name="src"
          type="text"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          value={draft.src}
          onChange={event => {
            const value = event.target.value;
            setDraft(current => ({ ...current, src: value }));
            setErrors(current => ({ ...current, src: undefined }));
            if (!value.trim()) {
              onUpdate(id, { src: undefined });
              return;
            }
            const valid = readImageUrl(value);
            if (valid) onUpdate(id, { src: valid });
          }}
          onBlur={() => {
            if (draft.src.trim() && !readImageUrl(draft.src)) {
              setErrors(current => ({ ...current, src: "Enter an HTTPS image URL." }));
            }
          }}
          aria-invalid={Boolean(errors.src) || undefined}
          aria-describedby={errors.src ? srcErrorId : undefined}
          placeholder="https://example.com/photo.jpg"
          className={fieldClass}
        />
      </SettingsField>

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
        dependents={
          <TypographySection
            initiallyOpen={false}
            styles={captionTypography}
            defaults={CAPTION_TYPOGRAPHY_DEFAULTS}
            {...{ inherited, themePalette }}
            onStyleChange={(key, value) => {
              const next = readTypographyStyles({ ...captionTypography, [key]: value });
              onUpdate(id, { captionTypography: Object.keys(next).length ? next : undefined });
            }}
          />
        }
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
        <SettingsField
          native
          label="Destination"
          hint={errors.link && (
            <span id={linkErrorId} role="alert" className="text-xs text-red-500">
              {errors.link}
            </span>
          )}
          dependents={hasValidLink && (
            <>
              {!draft.alt.trim() && (
                <SettingsField native label="Link label">
                  <input
                    value={draft.linkLabel}
                    onChange={event => {
                      const value = event.target.value;
                      setDraft(current => ({ ...current, linkLabel: value }));
                      onUpdate(id, { imageLinkLabel: value });
                    }}
                    required
                    placeholder="View project"
                    className={fieldClass}
                  />
                </SettingsField>
              )}
              <SettingsField native label="Open in new tab">
                <input
                  type="checkbox"
                  className="size-4 accent-accent-primary"
                  checked={linkTarget === "_blank"}
                  onChange={event => onUpdate(id, { linkTarget: event.target.checked ? "_blank" : "_self" })}
                />
              </SettingsField>
            </>
          )}
        >
          <input
            name="link"
            type="text"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            value={draft.link}
            onChange={event => {
              const value = event.target.value;
              setDraft(current => ({ ...current, link: value }));
              setErrors(current => ({ ...current, link: undefined }));
              if (!value.trim()) {
                onUpdate(id, { link: undefined, linkTarget: undefined, imageLinkLabel: undefined });
                return;
              }
              const valid = readImageLink(value);
              if (valid) onUpdate(id, { link: valid });
            }}
            onBlur={() => {
              if (draft.link.trim() && !readImageLink(draft.link)) {
                setErrors(current => ({ ...current, link: "Enter a valid destination." }));
              }
            }}
            aria-invalid={Boolean(errors.link) || undefined}
            aria-describedby={errors.link ? linkErrorId : undefined}
            placeholder="https://example.com"
            className={fieldClass}
          />
        </SettingsField>
      </SettingsSection>

      <SettingsField label="Loading">
        <CustomSelect
          label="Loading"
          value={getStyleValue("loading") || "lazy"}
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

function ImageLayoutSection({ getStyleValue, handleStyleChange }: StyleControls) {
  const savedWidth = getStyleValue("imageWidth");
  const imageWidth = getImageWidth(savedWidth);
  const widthMode = savedWidth.endsWith("%") ? "percentage" : savedWidth || "full";
  const widthValue = imageWidth === "auto" ? "" : imageWidth.slice(0, -1);
  const aspectRatio = getStyleValue("aspectRatio") || "auto";

  return (
    <SettingsSection title={INSPECTOR_TITLES.imageLayout} icon="layout">
      <SettingsField
        label="Width"
        dependents={widthMode === "percentage" && (
          <SettingsField label="Percent">
            <div className="relative">
              <input
                key={imageWidth}
                aria-label="Width percentage"
                type="number"
                min={1}
                max={100}
                step="any"
                defaultValue={widthValue}
                className={`${fieldClass} pr-9`}
                onBlur={event => {
                  const input = event.currentTarget;
                  const width = toImageWidthPercentage(input.valueAsNumber);
                  input.value = width ? width.slice(0, -1) : widthValue;
                  if (width && width !== imageWidth) handleStyleChange("imageWidth", width);
                }}
                onKeyDown={event => {
                  if (event.key === "Enter") event.currentTarget.blur();
                }}
              />
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-text-muted">%</span>
            </div>
          </SettingsField>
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

      <SettingsField label="Alignment">
        <VisualChoice
          label="Image alignment"
          value={getStyleValue("align") || "left"}
          onChange={value => handleStyleChange("align", value)}
        />
      </SettingsField>

      <SettingsField
        label="Aspect ratio"
        dependents={aspectRatio !== "auto" && (
          <SettingsField label="Image fit">
            <CustomSelect
              label="Image fit"
              value={getStyleValue("objectFit") || "cover"}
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

function ImageEffects({ getStyleValue, handleStyleChange }: StyleControls) {
  return (
    <>
      <SettingsField label="Shadow">
        <CustomSelect
          label="Shadow"
          value={getStyleValue("imageShadow") || "none"}
          onChange={value => handleStyleChange("imageShadow", value)}
          options={[
            { value: "none", label: "None" },
            { value: "sm", label: "Small" },
            { value: "md", label: "Medium" },
            { value: "lg", label: "Large" },
            { value: "xl", label: "Extra large" },
            { value: "2xl", label: "2X large" },
            { value: "glow", label: "Glow" },
          ]}
        />
      </SettingsField>

      <SettingsField label="Hover effect">
        <CustomSelect
          label="Hover effect"
          value={getStyleValue("imageHover") || "none"}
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
