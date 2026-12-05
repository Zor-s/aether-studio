interface Point { x: number; y: number }
const pending = new WeakMap<HTMLElement, { key: string; point: Point }>();

/** Read before React moves nodes, including any animation already in progress. */
export function captureLayoutMotion(parent: HTMLElement | null, nextKey: string, only?: HTMLElement) {
  if (!parent) return;
  const bounds = parent.getBoundingClientRect();
  for (const child of only ? [only] : Array.from(parent.children)) {
    if (!(child instanceof HTMLElement) || !child.dataset.canvasBlockId) continue;
    const rect = child.getBoundingClientRect();
    pending.set(child, { key: nextKey, point: { x: rect.left - bounds.left + parent.scrollLeft,
      y: rect.top - bounds.top + parent.scrollTop } });
  }
}

export function consumeLayoutMotion(element: HTMLElement, key: string): Point | undefined {
  const captured = pending.get(element);
  pending.delete(element);
  return captured?.key === key ? captured.point : undefined;
}
