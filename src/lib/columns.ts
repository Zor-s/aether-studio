import type { CanvasElement } from "@/types/builder";

export const MAX_COLUMNS = 4;
export function isColumnLayout(type: string, parentType?: string): boolean {
  return parentType === "grid-2" && (type === "container" || type === "section");
}

export function getColumns(elements: CanvasElement[], gridId: string): CanvasElement[] {
  if (!elements.some(element => element.id === gridId && element.type === "grid-2")) return [];
  return elements.filter(element => element.parentId === gridId && element.id !== gridId);
}
export function getColumnCount(elements: CanvasElement[], gridId: string): number {
  return getColumns(elements, gridId).length;
}
export function getResponsiveColumnCount(count: number, device: "desktop" | "tablet" | "mobile"): number {
  const safe = Number.isFinite(count) ? Math.max(1, Math.min(MAX_COLUMNS, Math.floor(count))) : 1;
  return device === "mobile" ? 1 : device === "tablet" ? Math.min(2, safe) : safe;
}
