import { useState } from "react";
import BlockIcon from "@/components/icons/block-icon";
import { BORDER_RADIUS_MAP } from "@/lib/styles/style-maps";
import { mapColor } from "@/lib/styles/style-utils";
import {
  IMAGE_ASPECT_RATIO_MAP,
  IMAGE_HOVER_CLASS_MAP,
  IMAGE_SHADOW_MAP,
  getImageWidth,
  readImageFields,
} from "@/lib/image-block";
import { DEFAULT_TEXT_BORDER_COLOR } from "@/lib/text-presentation";
import type { CanvasElement, PageSettings } from "@/types/builder";

interface CanvasImageProps {
  element: CanvasElement;
  themePalette?: PageSettings["themePalette"];
}

export default function CanvasImage({ element, themePalette }: CanvasImageProps) {
  const { src, alt, caption } = readImageFields(element);
  const s = element.styles;
  const align = s.align === "center" ? "center" : s.align === "right" ? "flex-end" : "flex-start";
  const width = getImageWidth(s.imageWidth);
  const aspectRatio = s.aspectRatio && s.aspectRatio !== "auto" ? IMAGE_ASPECT_RATIO_MAP[s.aspectRatio] : undefined;
  const hoverClass = IMAGE_HOVER_CLASS_MAP[s.imageHover || "none"] || "";
  const borderRadius = s.borderRadius ? BORDER_RADIUS_MAP[s.borderRadius] || s.borderRadius : undefined;
  const boxShadow = s.imageShadow && s.imageShadow !== "none" ? IMAGE_SHADOW_MAP[s.imageShadow] : undefined;
  const hasBorder = Boolean(s.borderStyle && s.borderStyle !== "none");

  const mediaStyle: React.CSSProperties = {
    ...(aspectRatio ? { aspectRatio } : {}),
    ...(borderRadius ? { borderRadius } : {}),
    ...(boxShadow ? { boxShadow } : {}),
    ...(hasBorder
      ? {
          borderStyle: s.borderStyle as React.CSSProperties["borderStyle"],
          borderWidth: `${s.borderWidth || 1}px`,
          borderColor: s.borderColor ? mapColor(s.borderColor, themePalette) : DEFAULT_TEXT_BORDER_COLOR,
        }
      : {}),
  };

  const captionStyle: React.CSSProperties = {
    ...(s.captionAlign ? { textAlign: s.captionAlign } : {}),
    ...(s.captionColor ? { color: mapColor(s.captionColor, themePalette) } : {}),
  };

  return (
    <figure className="aether-image-block select-none" style={{ alignItems: align }}>
      <div className="aether-image-wrap" style={{ width }}>
        <div
          className={`aether-image-media ${hoverClass}`.trim()}
          data-has-aspect={aspectRatio ? "true" : undefined}
          style={mediaStyle}
        >
          <ImageMedia
            key={src}
            src={src}
            alt={alt}
            loading={s.loading === "eager" ? "eager" : "lazy"}
            objectFit={aspectRatio ? (s.objectFit || "cover") : undefined}
          />
        </div>
        {caption && (
          <figcaption className="aether-image-caption" style={captionStyle}>
            {caption}
          </figcaption>
        )}
      </div>
    </figure>
  );
}

function ImageMedia({
  src,
  alt,
  loading,
  objectFit,
}: {
  src?: string;
  alt: string;
  loading: "lazy" | "eager";
  objectFit?: React.CSSProperties["objectFit"];
}) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        loading={loading}
        draggable={false}
        referrerPolicy="no-referrer"
        style={objectFit ? { objectFit } : undefined}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <div role="status" className="flex min-h-24 items-center justify-center gap-2 rounded-lg border border-dashed border-panel-border bg-panel px-3 py-4 text-sm text-foreground">
      <BlockIcon type="image" className="size-5 shrink-0" />
      {failed ? "Image couldn’t load. Check the URL." : "Add an image URL in Block settings."}
    </div>
  );
}
