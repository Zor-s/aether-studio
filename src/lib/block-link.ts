import type { CanvasElement } from "@/types/builder";

export function readBlockLink(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes("\\") || /[\r\n\t]/.test(trimmed)) return;
  if (/^(\/(?!\/)|#)/.test(trimmed)) return trimmed;
  if (/^(mailto:|tel:).+/i.test(trimmed) && !/\s/.test(trimmed)) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      if ((url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password) {
        return url.href;
      }
    } catch {
      return;
    }
  }
}

export function getLinkValues(element: CanvasElement) {
  const link = readBlockLink(element.link);
  return { link, linkTarget: link && element.linkTarget === "_blank" ? "_blank" : "_self" } as const;
}
