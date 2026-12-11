"use client";

import { useId, useState } from "react";
import { getImageWidth, readImageLink, readImageUrl, toImageWidthPercentage } from "@/lib/image-block";
import { updateElementStyle, type ElementStyleKey } from "@/lib/style-scope";
import { DEFAULT_TEXT_BORDER_COLOR } from "@/lib/text-presentation";
import type { CanvasElement, PageSettings } from "@/types/builder";
import ColorPicker from "./color-picker";
import CustomSelect from "./custom-select";
import AppearanceSection from "./sections/appearance-section";
import SpacingSection from "./sections/spacing-section";
import SettingsPanel, { SettingsSection } from "./settings-panel";
import VisualChoice from "./visual-choice";

const fieldClass = "min-w-0 w-full rounded-lg border border-panel-border bg-background px-2 py-2 text-sm text-foreground";

const widthOptions = [
  { value: "full", label: "Full (100%)" },
  { value: "3/4", label: "3/4 (75%)" },
  { value: "1/2", label: "1/2 (50%)" },
  { value: "1/3", label: "1/3 (33%)" },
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
  onUpdate: (id: string, updates: Partial<CanvasElement>) => void;
  pageSettings: PageSettings;
}

export default function ImageInspector({
  element,
  onUpdate,
  pageSettings,
}: ImageInspectorProps) {
  const { id, src, alt, caption, link, linkTarget, imageLinkLabel, styles } = element;
  const { themePalette } = pageSettings;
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

  const getStyleValue = (key: ElementStyleKey) => String(styles[key] ?? "");

  const handleStyleChange = (key: ElementStyleKey, value: string) => {
    let nextStyles = updateElementStyle(styles, key, value);
    const enablesBorder = key === "borderStyle" && value !== "none";
    if ((enablesBorder || key === "borderColor") && styles.borderWidth === undefined) {
      nextStyles = updateElementStyle(nextStyles, "borderWidth", "1");
    }
    if (enablesBorder && !styles.borderColor) {
      nextStyles = updateElementStyle(nextStyles, "borderColor", DEFAULT_TEXT_BORDER_COLOR);
    }
    onUpdate(id, { styles: nextStyles });
  };

  const renderLabel = (_key: ElementStyleKey, label: string) => (
    <div className="mb-1 text-xs font-semibold text-foreground">{label}</div>
  );

  const savedWidth = getStyleValue("imageWidth");
  const imageWidth = getImageWidth(savedWidth);
  const widthMode = savedWidth.endsWith("%") ? "percentage" : savedWidth || "full";
  const widthValue = imageWidth === "auto" ? "" : imageWidth.slice(0, -1);
  const hasValidLink = Boolean(readImageLink(draft.link));
  const aspectRatio = getStyleValue("aspectRatio") || "auto";

  return (
    <SettingsPanel>
      <SettingsSection title="Image content">
        <div className="grid gap-3">
          <label className="grid gap-1 text-xs font-medium">
            Image URL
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
            {errors.src && (
              <p id={srcErrorId} role="alert" className="text-xs text-red-500">
                {errors.src}
              </p>
            )}
          </label>

          <SettingsSection title={link ? "Image link" : "Add link"} collapsible compact>
            <div className="grid gap-2.5">
              <label className="grid gap-1 text-xs font-medium">
                Destination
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
                {errors.link && (
                  <p id={linkErrorId} role="alert" className="text-xs text-red-500">
                    {errors.link}
                  </p>
                )}
              </label>

              {hasValidLink && !draft.alt.trim() && (
                <label className="grid gap-1 text-xs font-medium">
                  Link description
                  <input
                    value={draft.linkLabel}
                    onChange={event => {
                      const value = event.target.value;
                      setDraft(current => ({ ...current, linkLabel: value }));
                      onUpdate(id, { imageLinkLabel: value });
                    }}
                    required
                    placeholder="View the catalogue project"
                    className={fieldClass}
                  />
                </label>
              )}

              {hasValidLink && (
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={linkTarget === "_blank"}
                    onChange={event => onUpdate(id, { linkTarget: event.target.checked ? "_blank" : "_self" })}
                  />
                  Open in new tab
                </label>
              )}
            </div>
          </SettingsSection>

          <SettingsSection title="Image loading" collapsible compact>
            <div>
              {renderLabel("loading", "When to load")}
              <CustomSelect
                label="When to load"
                value={getStyleValue("loading") || "lazy"}
                onChange={value => handleStyleChange("loading", value)}
                options={[
                  { value: "lazy", label: "Lazy (default)" },
                  { value: "eager", label: "Eager (above the fold)" },
                ]}
              />
            </div>
          </SettingsSection>

          <label className="grid gap-1 text-xs font-medium">
            Image description (optional)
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
          </label>

          <label className="grid gap-1 text-xs font-medium">
            Caption (optional)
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
          </label>

          <SettingsSection title="Caption style" collapsible compact>
            <div className="flex flex-col gap-3">
              <div>
                {renderLabel("captionAlign", "Caption alignment")}
                <VisualChoice
                  value={getStyleValue("captionAlign") || "left"}
                  onChange={value => handleStyleChange("captionAlign", value)}
                />
              </div>

              <div>
                {renderLabel("captionColor", "Caption color")}
                <ColorPicker
                  label="Choose caption color"
                  value={getStyleValue("captionColor") || pageSettings.textColor || "#01303f"}
                  onChange={value => handleStyleChange("captionColor", value)}
                  themePalette={themePalette}
                />
              </div>
            </div>
          </SettingsSection>
        </div>
      </SettingsSection>

      <SettingsSection title="Layout & sizing" collapsible>
        <div className="flex flex-col gap-3">
          <div>
            {renderLabel("imageWidth", "Width")}
            <CustomSelect
              label="Width"
              value={widthMode}
              placeholder="Choose width"
              options={widthOptions}
              onChange={value => handleStyleChange("imageWidth", value === "percentage"
                ? imageWidth === "auto" ? "100%" : imageWidth
                : value)}
            />
            {widthMode === "percentage" && (
              <div className="relative mt-2">
                <input
                  key={imageWidth}
                  aria-label="Width percentage"
                  type="number"
                  min={1}
                  max={100}
                  step="any"
                  defaultValue={widthValue}
                  placeholder="Set width"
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
            )}
            {imageWidth === "auto" && <p className="mt-1 text-xs text-text-muted">This image uses its saved natural width.</p>}
          </div>

          <div>
            {renderLabel("align", "Alignment")}
            <VisualChoice
              value={getStyleValue("align") || "left"}
              onChange={value => handleStyleChange("align", value)}
            />
          </div>

          <div>
            {renderLabel("aspectRatio", "Aspect ratio")}
            <CustomSelect
              label="Aspect ratio"
              value={aspectRatio}
              onChange={value => handleStyleChange("aspectRatio", value)}
              options={[
                { value: "auto", label: "Original" },
                { value: "16/9", label: "16:9 (Widescreen)" },
                { value: "4/3", label: "4:3 (Standard)" },
                { value: "1/1", label: "1:1 (Square)" },
                { value: "3/4", label: "3:4 (Portrait)" },
                { value: "21/9", label: "21:9 (Ultrawide)" },
              ]}
            />
          </div>

          {aspectRatio !== "auto" && (
            <div>
              {renderLabel("objectFit", "Image fit")}
              <CustomSelect
                label="Image fit"
                value={getStyleValue("objectFit") || "cover"}
                onChange={value => handleStyleChange("objectFit", value)}
                options={[
                  { value: "cover", label: "Cover (crop to fill)" },
                  { value: "contain", label: "Contain (fit inside)" },
                  { value: "fill", label: "Fill (stretch)" },
                  { value: "scale-down", label: "Scale down" },
                  { value: "none", label: "None" },
                ]}
              />
            </div>
          )}
        </div>
      </SettingsSection>

      <SettingsSection title="Spacing" collapsible>
        <SpacingSection {...{ getStyleValue, handleStyleChange, renderLabel }} />
      </SettingsSection>

      <SettingsSection title="Appearance" collapsible>
        <div className="flex flex-col gap-3">
          <AppearanceSection {...{ themePalette, getStyleValue, handleStyleChange, renderLabel }} />
          <div>
            {renderLabel("borderRadius", "Corner radius")}
            <CustomSelect
              label="Corner radius"
              value={getStyleValue("borderRadius") || "rounded-none"}
              onChange={value => handleStyleChange("borderRadius", value)}
              options={[
                { value: "rounded-none", label: "None" },
                { value: "rounded-sm", label: "Small" },
                { value: "rounded-md", label: "Medium" },
                { value: "rounded-lg", label: "Large" },
                { value: "rounded-xl", label: "Extra large" },
                { value: "rounded-2xl", label: "2X large" },
                { value: "rounded-full", label: "Pill / Circle" },
              ]}
            />
          </div>

          <div>
            {renderLabel("imageShadow", "Shadow")}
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
          </div>

          <div>
            {renderLabel("imageHover", "Hover effect")}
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
          </div>
        </div>
      </SettingsSection>
    </SettingsPanel>
  );
}
