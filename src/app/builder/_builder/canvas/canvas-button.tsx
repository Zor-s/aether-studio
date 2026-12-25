import type { CanvasElement, PageSettings } from "@/types/builder";
import { BUTTON_HOVER_CLASSES, getButtonValues } from "@/lib/styles/effective-settings";
import { canvasLinkProps } from "./canvas-link";
import { getBlockPaddingCSS } from "@/lib/spacing";
import { getStyleProps } from "@/lib/styles/style-utils";

export default function CanvasButton({ element, themePalette }: {
  element: CanvasElement;
  themePalette: PageSettings["themePalette"];
}) {
  const { width, hover, label } = getButtonValues(element);
  return (
    <a
      {...canvasLinkProps(element)}
      className={`inline-block max-w-full align-middle motion-safe:transition duration-200 ${BUTTON_HOVER_CLASSES[hover]}`}
      style={{
        ...getStyleProps(element, themePalette),
        padding: getBlockPaddingCSS(element.styles.padding ?? ""),
        width: width === "full" ? "100%" : "auto",
      }}
    >
      {label}
    </a>
  );
}
