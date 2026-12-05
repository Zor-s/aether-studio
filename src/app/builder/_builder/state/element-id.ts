let sequence = 0;

/** Event-time IDs remain unique even when several edits share a millisecond. */
export function createElementId(): string {
  return `el-${Date.now()}-${sequence++}`;
}

export function getDuplicateElementId(seed: string, index: number): string {
  return `${seed}-${index}`;
}
