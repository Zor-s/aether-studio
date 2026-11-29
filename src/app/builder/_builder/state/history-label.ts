import { valuesEqual } from "./value-equality";
import { getBlockLabel } from "./builder-labels";
import type { CanvasElement } from "@/types/builder";

/** Compare each snapshot once; unchanged immutable blocks skip their fields. */
export function getHistoryActionLabel(previous: CanvasElement[] | undefined, current: CanvasElement[], startLabel = current.length ? "Starting page" : "Blank page"): string {
  if (!previous) return startLabel;
  if (previous === current) return "Edit page";
  const previousById = new Map(previous.map((block) => [block.id, block]));
  const added = current.find((block) => !previousById.has(block.id));
  if (added) return `Add ${getBlockLabel(added.type).toLowerCase()}`;
  if (previous.length && !current.length) return "Clear page";
  if (current.length < previous.length) {
    const currentIds = new Set(current.map((block) => block.id));
    const deleted = previous.find((block) => !currentIds.has(block.id));
    return deleted ? `Delete ${getBlockLabel(deleted.type).toLowerCase()}` : "Delete block";
  }
  const moved = current.filter(block => (block.parentId || undefined) !== (previousById.get(block.id)?.parentId || undefined));
  if (moved.length === 1) return `Move ${getBlockLabel(moved[0].type).toLowerCase()}`;
  if (current.some((block, index) => previous[index]?.id !== block.id)) return "Move blocks";
  const edited = current.find((block) => !valuesEqual(previousById.get(block.id), block));
  return edited ? `Edit ${getBlockLabel(edited.type).toLowerCase()}` : "Edit page";
}
