import type { AnchorHTMLAttributes } from "react";
import { getLinkValues } from "@/lib/block-link";
import type { CanvasElement } from "@/types/builder";

export function canvasLinkProps(element: CanvasElement): AnchorHTMLAttributes<HTMLAnchorElement> {
  const { link, linkTarget } = getLinkValues(element);
  return {
    href: link,
    target: link ? linkTarget : undefined,
    rel: linkTarget === "_blank" ? "noopener noreferrer" : undefined,
    tabIndex: -1,
    draggable: false,
    onClick(event) {
      // Ordinary clicks select the block. A modified click can test the destination.
      if (!event.metaKey && !event.ctrlKey) event.preventDefault();
    },
  };
}
