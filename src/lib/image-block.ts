import { getLinkValues } from "./block-link";
import type { CanvasElement, ImageWidthPercentage } from "@/types/builder";

export function isUrlImage(element: CanvasElement): boolean {
  return element.type === "image" && element.imageMode === "url";
}

export function readImageUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || !/^https:\/\//i.test(value.trim())) return;
  try {
    const url = new URL(value.trim());
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch {
    return;
  }
}

export function readImageFields(element: CanvasElement) {
  return {
    src: readImageUrl(element.src),
    alt: typeof element.alt === "string" ? element.alt.trim() : "",
    linkLabel: typeof element.imageLinkLabel === "string" ? element.imageLinkLabel.trim() : "",
    caption: typeof element.caption === "string" ? element.caption.trim() || undefined : undefined,
    ...getLinkValues(element),
  };
}

const LEGACY_IMAGE_WIDTHS: Record<string, ImageWidthPercentage | "auto"> = {
  full: "100%",
  "3/4": "75%",
  "1/2": "50%",
  "1/3": "33.333%",
  auto: "auto",
};

export function toImageWidthPercentage(value: number): ImageWidthPercentage | undefined {
  if (Number.isFinite(value) && value >= 1 && value <= 100) return `${value}%`;
}

function resolveImageWidth(value?: string) {
  if (value && Object.hasOwn(LEGACY_IMAGE_WIDTHS, value)) {
    return { width: LEGACY_IMAGE_WIDTHS[value], widthMode: value };
  }
  const percent = typeof value === "string" && /^\d+(?:\.\d+)?%$/.test(value)
    && toImageWidthPercentage(Number.parseFloat(value));
  return percent ? { width: percent, widthMode: "percentage" }
    : { width: LEGACY_IMAGE_WIDTHS.full, widthMode: "full" };
}

export function getImageWidth(value?: string): ImageWidthPercentage | "auto" {
  return resolveImageWidth(value).width;
}

export const IMAGE_ASPECT_RATIO_MAP: Record<string, string> = {
  auto: "auto",
  "16/9": "16 / 9",
  "4/3": "4 / 3",
  "1/1": "1 / 1",
  "3/4": "3 / 4",
  "21/9": "21 / 9",
};

export const IMAGE_SHADOW_MAP: Record<string, string> = {
  none: "none",
  sm: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
  md: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
  lg: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
  xl: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
  "2xl": "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
  glow: "0 0 20px rgba(2, 169, 247, 0.35)",
};

export const IMAGE_HOVER_CLASS_MAP: Record<string, string> = {
  none: "",
  zoom: "aether-image-hover-zoom",
  lift: "aether-image-hover-lift",
  glow: "aether-image-hover-glow",
  grayscale: "aether-image-hover-grayscale",
  opacity: "aether-image-hover-opacity",
};

export const IMAGE_BLOCK_CSS = `
  .aether-image-block { margin: 0; min-width: 0; width: 100%; display: flex; flex-direction: column; }
  .aether-image-block > img { display: block; width: 100%; height: auto; }
  .aether-image-block > figcaption,
  .aether-image-caption {
    margin-top: 0.5rem;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
    width: 100%;
  }
  .aether-image-wrap { max-width: 100%; width: 100%; display: flex; flex-direction: column; }
  .aether-image-media {
    position: relative;
    overflow: hidden;
    width: 100%;
    transition: transform 0.3s ease, box-shadow 0.3s ease;
  }
  .aether-image-media img {
    display: block;
    width: 100%;
    height: auto;
    transition: transform 0.3s ease, filter 0.3s ease, opacity 0.3s ease;
  }
  .aether-image-media[data-has-aspect="true"] img { height: 100%; }
  .aether-image-media > a { display: block; width: 100%; height: 100%; }
  .aether-image-hover-zoom:hover img { transform: scale(1.03); }
  .aether-image-hover-lift:hover { transform: translateY(-4px); box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1); }
  .aether-image-hover-glow:hover { box-shadow: 0 0 25px rgba(2, 169, 247, 0.5); }
  .aether-image-hover-grayscale img { filter: grayscale(100%); }
  .aether-image-hover-grayscale:hover img { filter: grayscale(0%); }
  .aether-image-hover-opacity:hover img { opacity: 0.8; }
`;

/** Keep the selected preset separate from its rendered percentage. */
export function getImageValues(s: CanvasElement["styles"]) {
  const { aspectRatio, imageHover, imageShadow, objectFit, imageWidth } = s;
  return {
    ...resolveImageWidth(imageWidth),
    align: s.align === "center" || s.align === "right" ? s.align : "left",
    aspectRatio: aspectRatio && Object.hasOwn(IMAGE_ASPECT_RATIO_MAP, aspectRatio) ? aspectRatio : "auto",
    fit: objectFit && ["cover", "contain", "fill", "none", "scale-down"].includes(objectFit) ? objectFit : "cover",
    loading: s.loading === "eager" ? "eager" : "lazy",
    hover: imageHover && Object.hasOwn(IMAGE_HOVER_CLASS_MAP, imageHover) ? imageHover : "none",
    shadow: imageShadow && Object.hasOwn(IMAGE_SHADOW_MAP, imageShadow) ? imageShadow : "none",
  } as const;
}
