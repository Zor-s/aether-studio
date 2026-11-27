let sequence = 0;

/** Event-time IDs remain unique even when several edits share a millisecond. */
export function createElementId(): string {
  return `el-${Date.now()}-${sequence++}`;
}
