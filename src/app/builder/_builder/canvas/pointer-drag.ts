import { createDragPreview } from "./drag-preview";

/** A pointer gesture owns its preview and listeners until release or cancellation. */
export function startPointerDrag(event: PointerEvent, source: HTMLElement, callbacks: {
  onStart: () => void;
  onMove: (x: number, y: number) => void;
  onEnd: () => void;
  onCancel: () => void;
}, previewType: "card" | "slot" = "card"): () => void {
  const start = { x: event.clientX, y: event.clientY };
  let point = start, active = false, ended = false, frame = 0;
  let preview: ReturnType<typeof createDragPreview> | null = null;
  const scrollArea = source.closest<HTMLElement>('[data-canvas-scroll]');
  const cleanup = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(frame);
    preview?.remove();
    if (active) {
      document.body.classList.remove("canvas-dragging");
      if (previewType === "slot") document.body.classList.remove("canvas-dragging-open-slot");
    }
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", abort);
    window.removeEventListener("keydown", key);
    window.removeEventListener("blur", abort);
    window.removeEventListener("dragstart", preventNativeDrag, true);
  };
  const cancel = () => { if (!ended) { cleanup(); callbacks.onCancel(); } };
  const tick = () => {
    if (!active || ended) return;
    if (source.isConnected === false) { cancel(); return; }
    preview?.move(point.x, point.y);
    if (scrollArea) {
      const rect = scrollArea.getBoundingClientRect();
      if (point.x >= rect.left && point.x <= rect.right) {
        if (point.y > rect.top && point.y < rect.top + 36) scrollArea.scrollTop -= 10;
        else if (point.y < rect.bottom && point.y > rect.bottom - 36) scrollArea.scrollTop += 10;
      }
      if (point.y >= rect.top && point.y <= rect.bottom) {
        if (point.x > rect.left && point.x < rect.left + 36) scrollArea.scrollLeft -= 10;
        else if (point.x < rect.right && point.x > rect.right - 36) scrollArea.scrollLeft += 10;
      }
    }
    callbacks.onMove(point.x, point.y);
    if (!ended) frame = requestAnimationFrame(tick);
  };
  const move = (next: PointerEvent) => {
    if (next.pointerId !== event.pointerId || ended) return;
    // Some browsers lose the release event when the pointer leaves the window.
    if (next.pointerType === "mouse" && next.buttons === 0) { cancel(); return; }
    point = { x: next.clientX, y: next.clientY };
    if (!active && Math.hypot(point.x - start.x, point.y - start.y) >= 6) {
      active = true;
      document.body.classList.add("canvas-dragging");
      if (previewType === "card") {
        preview = createDragPreview(source, start);
        preview.move(point.x, point.y);
      } else document.body.classList.add("canvas-dragging-open-slot");
      callbacks.onStart();
      if (!ended) frame = requestAnimationFrame(tick);
    }
    if (active) next.preventDefault();
  };
  const end = (next: PointerEvent) => {
    if (next.pointerId !== event.pointerId || ended) return;
    if (active) callbacks.onMove(next.clientX, next.clientY);
    cleanup();
    if (active) callbacks.onEnd();
  };
  const abort = (next: Event) => {
    if ("pointerId" in next && next.pointerId !== event.pointerId) return;
    cancel();
  };
  const key = (next: KeyboardEvent) => { if (next.key === "Escape") { next.preventDefault(); cancel(); } };
  const preventNativeDrag = (next: DragEvent) => { next.preventDefault(); next.stopPropagation(); };
  window.addEventListener("pointermove", move, { passive: false });
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", abort);
  window.addEventListener("keydown", key);
  window.addEventListener("blur", abort);
  window.addEventListener("dragstart", preventNativeDrag, true);
  return cleanup;
}
