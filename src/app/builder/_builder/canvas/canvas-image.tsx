import { useState } from "react";
import BlockIcon from "@/components/icons/block-icon";
import { canvasLinkProps } from "./canvas-link";
import { getBlockTypographyProps, getBorderStyleProps } from "@/lib/styles/style-utils";
import {
  IMAGE_ASPECT_RATIO_MAP,
  IMAGE_HOVER_CLASS_MAP,
  IMAGE_SHADOW_MAP,
  getImageValues,
  readImageFields,
} from "@/lib/image-block";
import type { CanvasElement, PageSettings } from "@/types/builder";

interface CanvasImageProps {
  element: CanvasElement;
  themePalette?: PageSettings["themePalette"];
}

export default function CanvasImage({ element, themePalette }: CanvasImageProps) {
  const { src, alt, caption, link, linkLabel } = readImageFields(element);
  const image = getImageValues(element.styles);
  const align = image.align === "center" ? "center" : image.align === "right" ? "flex-end" : "flex-start";
  const { width, loading, hover, shadow } = image;
  const aspectRatio = image.aspectRatio === "auto" ? undefined : IMAGE_ASPECT_RATIO_MAP[image.aspectRatio];
  const hoverClass = IMAGE_HOVER_CLASS_MAP[hover];
  const mediaStyle: React.CSSProperties = {
    aspectRatio,
    boxShadow: IMAGE_SHADOW_MAP[shadow],
    ...getBorderStyleProps(element, themePalette),
  };
  const media = <ImageMedia key={src} src={src} alt={alt} loading={loading}
    objectFit={aspectRatio ? image.fit : undefined} />;

  return (
    <figure className="aether-image-block select-none" style={{ alignItems: align }}>
      <div className="aether-image-wrap" style={{ width }}>
        <div
          className={`aether-image-media ${hoverClass}`.trim()}
          data-has-aspect={aspectRatio ? "true" : undefined}
          style={mediaStyle}
        >
          {link ? (
            <a {...canvasLinkProps(element)} className="block h-full" aria-label={alt || linkLabel || link}>
              {media}
            </a>
          ) : media}
        </div>
        {caption && (
          <figcaption className="aether-image-caption" style={getBlockTypographyProps(element, "caption", themePalette)}>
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
      <BlockIcon type="image" size={20} className="shrink-0" />
      {failed ? "Image couldn’t load. Check the URL." : "Add an image URL"}
    </div>
  );
}
