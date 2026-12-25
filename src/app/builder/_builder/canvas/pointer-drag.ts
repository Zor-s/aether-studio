import { createDragPreview, type FreePreview } from "./drag-preview";

/** A pointer gesture owns its preview and listeners until release or cancellation. */
export function startPointerDrag(event: PointerEvent, source: HTMLElement, callbacks: {
  onStart: () => void;
  onMove: (x: number, y: number, checkLayout: boolean) => void;
  getFreePreview?: () => FreePreview | undefined;
  onEnd: () => void;
  onCancel: () => void;
}, previewType: "card" | "slot" = "card"): () => void {
  const start = { x: event.clientX, y: event.clientY };
  let point = start, active = false, ended = false, frame = 0;
  let preview: ReturnType<typeof createDragPreview> | null = null;
  const scrollArea = source.closest<HTMLElement>('[data-canvas-scroll]');
  const stack = previewType === "slot" ? source.parentElement : null;
  let resizeObserver: ResizeObserver | null = null;
  let stackHeight = 0;
  let lastPoint: typeof point | undefined;
  let lastScrollX: number | undefined, lastScrollY: number | undefined;
  let heldTop = 0, translation = 0;
  let scrollLimit = Infinity;
  let scrolled = false;
  const onScroll = () => { scrolled = true; };
  const cleanup = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(frame);
    resizeObserver?.disconnect();
    preview?.remove();
    if (active && previewType === "slot") source.style.removeProperty("--canvas-held-y");
    if (active) document.body.classList.remove("canvas-dragging");
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", abort);
    window.removeEventListener("keydown", key);
    window.removeEventListener("blur", abort);
    window.removeEventListener("dragstart", preventNativeDrag, true);
    window.removeEventListener("scroll", onScroll, true);
  };
  const cancel = () => { if (!ended) { callbacks.onCancel(); cleanup(); } };
  const update = (checkLayout = false) => {
    if (ended) return;
    if (checkLayout && scrollArea && stack) {
      const height = stack.getBoundingClientRect().height;
      if (height !== stackHeight) {
        stackHeight = height;
        // Measure the new scroll range without counting the held translation.
        source.style.removeProperty("--canvas-held-y");
        scrollLimit = scrollArea.scrollHeight - scrollArea.clientHeight;
        if (translation) source.style.setProperty("--canvas-held-y", `${translation}px`);
      }
    }
    const scrollX = scrollArea?.scrollLeft, scrollY = scrollArea?.scrollTop;
    if (!checkLayout && !scrolled && lastPoint?.x === point.x && lastPoint.y === point.y && lastScrollX === scrollX && lastScrollY === scrollY) return;
    scrolled = false;
    lastPoint = point;
    lastScrollX = scrollX;
    lastScrollY = scrollY;
    callbacks.onMove(point.x, point.y, checkLayout);
    if (!ended) preview?.move(point.x, point.y, callbacks.getFreePreview?.());
    if (ended || previewType !== "slot") return;
    // A slot change can move the source's layout box in this frame. Offset the
    // new box so the visible block keeps the same grab point through the swap.
    const next = heldTop + point.y - start.y - (source.getBoundingClientRect().top - translation);
    if (next !== translation) {
      translation = next;
      source.style.setProperty("--canvas-held-y", `${next}px`);
    }
  };
  const tick = () => {
    if (!active || ended) return;
    if (source.isConnected === false) { cancel(); return; }
    if (scrollArea) {
      const rect = scrollArea.getBoundingClientRect();
      if (point.x >= rect.left && point.x <= rect.right) {
        if (point.y > rect.top && point.y < rect.top + 36) scrollArea.scrollTop -= 10;
        else if (point.y < rect.bottom && point.y > rect.bottom - 36 && scrollArea.scrollTop < scrollLimit) {
          scrollArea.scrollTop = Math.min(scrollArea.scrollTop + 10, scrollLimit);
        }
      }
      if (previewType === "card" && point.y >= rect.top && point.y <= rect.bottom) {
        if (point.x > rect.left && point.x < rect.left + 36) scrollArea.scrollLeft -= 10;
        else if (point.x < rect.right && point.x > rect.right - 36) scrollArea.scrollLeft += 10;
      }
    }
    update();
    if (!ended) frame = requestAnimationFrame(tick);
  };
  const move = (next: PointerEvent) => {
    if (next.pointerId !== event.pointerId || ended) return;
    // Some browsers lose the release event when the pointer leaves the window.
    if (next.pointerType === "mouse" && next.buttons === 0) { cancel(); return; }
    point = { x: next.clientX, y: next.clientY };
    const distance = previewType === "slot" ? Math.abs(point.y - start.y) : Math.hypot(point.x - start.x, point.y - start.y);
    if (!active && distance >= 6) {
      active = true;
      document.body.classList.add("canvas-dragging");
      if (previewType === "card") {
        preview = createDragPreview(source, start);
        preview.move(point.x, point.y);
      } else {
        heldTop = source.getBoundingClientRect().top;
        if (scrollArea) scrollLimit = scrollArea.scrollHeight - scrollArea.clientHeight;
      }
      callbacks.onStart();
      if (!ended && stack && typeof ResizeObserver !== "undefined") {
        stackHeight = stack.getBoundingClientRect().height;
        resizeObserver = new ResizeObserver(() => update(true));
        for (const node of stack.children) {
          if (node.hasAttribute("data-canvas-block-id")) resizeObserver.observe(node, { box: "border-box" });
        }
      }
      if (!ended) frame = requestAnimationFrame(tick);
    }
    if (active) next.preventDefault();
  };
  const end = (next: PointerEvent) => {
    if (next.pointerId !== event.pointerId || ended) return;
    if (active) {
      point = { x: next.clientX, y: next.clientY };
      update(previewType === "slot");
      if (!ended) callbacks.onEnd();
    }
    cleanup();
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
  if (previewType === "card") window.addEventListener("scroll", onScroll, true);
  return cleanup;
}
