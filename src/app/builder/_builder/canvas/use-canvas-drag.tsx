"use client";

import { flushSync } from "react-dom";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { HTMLAttributes, PointerEvent, ReactNode, RefObject } from "react";
import type { CanvasElement } from "@/types/builder";
import { isBuilderBlock } from "../state/element-factory";
import { dropCanvasBlock, getCanvasMoveRules, reorderSiblingElements } from "../state/drag-utils";
import type { CanvasDropPlacement, DropAxis, FreePosition } from "../state/drag-utils";
import { captureDragGeometry } from "./drag-geometry";
import { captureLayoutMotion } from "./layout-motion-snapshot";
import { startPointerDrag } from "./pointer-drag";

interface DragSession { source: HTMLElement; sourceId: string; targetId: string | null; placement: CanvasDropPlacement | null; axis: DropAxis; transfer: boolean; openSlot: boolean; position?: FreePosition }
const orderKey = (elements: CanvasElement[]) => JSON.stringify(elements.map(element => [element.id, element.parentId ?? null]));
interface CanvasDragContextValue {
  session: DragSession | null;
  settledId: string | null;
  initialIds: Set<string>;
  layoutKey: string;
  previewElements: CanvasElement[];
  previewOrders: Map<string, number>;
  pointer: (event: PointerEvent<HTMLElement>, id: string, source: HTMLElement) => void;
  suppressClick: () => boolean;
}
const DragContext = createContext<CanvasDragContextValue | null>(null);
interface CanvasDragProviderProps {
  elements: CanvasElement[];
  onReorder: (sourceId: string, targetId: string, placement: CanvasDropPlacement, position?: FreePosition) => void;
  children: ReactNode;
}

export function CanvasDragProvider({ elements, onReorder, children }: CanvasDragProviderProps) {
  const [session, setSession] = useState<DragSession | null>(null);
  const [settledId, setSettledId] = useState<string | null>(null);
  const [initialIds] = useState(() => new Set(elements.map(element => element.id)));
  const current = useRef<DragSession | null>(null);
  const props = useRef({ elements, onReorder });
  const pointerCleanup = useRef<(() => void) | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clickUntil = useRef(0);
  useEffect(() => { props.current = { elements, onReorder }; }, [elements, onReorder]);

  const finish = useCallback((commit: boolean, geometry?: ReturnType<typeof captureDragGeometry>) => {
    const active = current.current;
    const { elements, onReorder } = props.current;
    const drop = commit && active?.targetId && active.placement
      ? { targetId: active.targetId, placement: active.placement, position: active.position } : null;
    const next = active && drop ? dropCanvasBlock(elements, active.sourceId, drop) : elements;
    const moved = next !== elements;
    if (active?.openSlot) {
      // Preserve the held block's last visible position even when the order
      // already matches the projected slot (or when the drag was a no-op).
      captureLayoutMotion(active.source.parentElement, orderKey(next), moved || !active.targetId ? active.source : undefined);
    }
    current.current = null;
    pointerCleanup.current?.(); pointerCleanup.current = null;
    if (active) clickUntil.current = Date.now() + 400;
    const complete = () => {
      setSession(null);
      if (!active || !drop || !moved) return;
      if (drop.position) onReorder(active.sourceId, drop.targetId, drop.placement, drop.position);
      else onReorder(active.sourceId, drop.targetId, drop.placement);
    };
    if (active?.openSlot) {
      flushSync(complete);
    } else if (active?.transfer && drop && moved && geometry?.keepTargetInView) {
      geometry.keepTargetInView(drop.targetId, () => flushSync(complete));
    } else {
      complete();
    }
    if (!active || active.openSlot || !moved) return;
    setSettledId(active.sourceId);
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => { setSettledId(null); settleTimer.current = null; }, 400);
  }, []);
  const pointer = useCallback((event: PointerEvent<HTMLElement>, id: string, source: HTMLElement) => {
    if (event.button !== 0 || event.isPrimary === false) return;
    event.preventDefault(); event.stopPropagation();
    finish(false);
    const original = props.current.elements;
    const openSlot = original.every(element => !element.parentId && element.type !== "container" && isBuilderBlock(element));
    const grab = { x: event.clientX, y: event.clientY };
    let rules: ReturnType<typeof getCanvasMoveRules>;
    // Measure after the movement threshold, not on every ordinary selection click.
    let geometry: ReturnType<typeof captureDragGeometry> = null;
    pointerCleanup.current = startPointerDrag(event.nativeEvent, source, {
      onStart: () => {
        rules = getCanvasMoveRules(original, id);
        geometry = captureDragGeometry(source, rules, openSlot ? grab.y : undefined, grab);
        if (settleTimer.current) clearTimeout(settleTimer.current);
        setSettledId(null);
        const next: DragSession = { source, sourceId: id, targetId: null, placement: null, axis: geometry?.axis ?? "vertical", transfer: false, openSlot };
        current.current = next;
        if (openSlot) flushSync(() => setSession(next));
        else setSession(next);
      },
      getFreePreview: () => geometry?.getFreePreview(),
      onMove: (x, y, checkLayout) => {
        const active = current.current;
        if (!active) return;
        if (original !== props.current.elements) { finish(false); return; }
        const slot = geometry?.resolve(id, x, y, checkLayout);
        const destination = slot && rules.resolve(slot);
        const targetId = destination && slot ? slot.targetId : null;
        const placement = destination && slot ? slot.placement : null;
        const transfer = !!destination && destination.parentId !== rules.sourceParentId;
        if (targetId !== active.targetId || placement !== active.placement) {
          const axis = targetId ? geometry?.axisFor?.(targetId) ?? active.axis : active.axis;
          const next = { ...active, targetId, placement, axis, transfer, position: slot?.position };
          const order = targetId && placement && placement !== "inside" && !transfer
            ? reorderSiblingElements(original, id, targetId, placement)
            : original;
          captureLayoutMotion(source.parentElement, orderKey(order));
          current.current = next;
          // Commit the visual slot before this animation frame paints, rather than
          // letting concurrent rendering postpone sibling movement until release.
          flushSync(() => setSession(next));
        } else if (slot?.position) {
          // Only the local landing preview and release coordinates change per frame.
          current.current = { ...active, position: slot.position };
        }
      },
      onEnd: () => finish(true, geometry), onCancel: () => finish(false),
    }, openSlot ? "slot" : "card");
  }, [finish]);
  useEffect(() => {
    const cancel = () => finish(false);
    window.addEventListener("blur", cancel); window.addEventListener("resize", cancel);
    return () => { current.current = null; window.removeEventListener("blur", cancel); window.removeEventListener("resize", cancel); pointerCleanup.current?.(); if (settleTimer.current) clearTimeout(settleTimer.current); };
  }, [finish]);
  useEffect(() => {
    // Also clean up threshold-pending gestures when the frame/mode/document changes.
    queueMicrotask(() => finish(false));
  }, [elements, finish]);
  const previewElements = useMemo(() => session?.targetId && session.placement && session.placement !== "inside" && !session.transfer
    ? reorderSiblingElements(elements, session.sourceId, session.targetId, session.placement) : elements, [elements, session]);
  const previewOrders = useMemo(() => new Map(previewElements.map((element, index) => [element.id, index])), [previewElements]);
  const layoutKey = useMemo(() => orderKey(previewElements), [previewElements]);
  const suppressClick = useCallback(() => Date.now() < clickUntil.current, []);
  const value = useMemo(() => ({ session, settledId, initialIds, layoutKey, previewElements, previewOrders, pointer, suppressClick }), [session, settledId, initialIds, layoutKey, previewElements, previewOrders, pointer, suppressClick]);
  return <DragContext.Provider value={value}>{children}</DragContext.Provider>;
}

/** Keep React nodes in committed order while held; CSS order previews the destination.
 * Moving DOM nodes during FLIP can interrupt the very siblings making room. */
export function useCanvasDragPreview(elements: CanvasElement[]) {
  return elements;
}

export function useCanvasClickSuppressed() {
  return useContext(DragContext)?.suppressClick;
}

export function useCanvasPointerDrag() {
  return useContext(DragContext)?.pointer;
}

export function useCanvasDragActive() {
  return useContext(DragContext)?.session != null;
}

export function useCanvasDrag({ element, anchorRef, disabled = false }: { element: CanvasElement; anchorRef: RefObject<HTMLElement | null>; disabled?: boolean }) {
  const context = useContext(DragContext);
  if (!context) throw new Error("Canvas drag controls require CanvasDragProvider");
  const nativeHandlers: HTMLAttributes<HTMLDivElement> = {
    draggable: false,
    onDragStart: event => { event.preventDefault(); event.stopPropagation(); },
    onPointerDown: event => {
      if (disabled || event.pointerType === "touch" || !anchorRef.current) return;
      const target = event.target as HTMLElement;
      if (target.closest('[data-editor-controls],input,textarea,select,[contenteditable="true"]')
        || target.closest('[data-canvas-block-id]') !== event.currentTarget) return;
      context.pointer(event, element.id, anchorRef.current);
    },
    onClickCapture: event => { if (context.suppressClick()) { event.preventDefault(); event.stopPropagation(); } },
  };
  return {
    nativeHandlers, layoutKey: context.layoutKey,
    order: context.session ? context.previewOrders.get(element.id) : undefined,
    dragHandleProps: { onPointerDown: (event: PointerEvent<HTMLElement>) => { if (!disabled && anchorRef.current) context.pointer(event, element.id, anchorRef.current); }, style: { touchAction: "none" as const }, "aria-label": "Drag block", title: "Drag to move this block" },
    isDragging: context.session?.sourceId === element.id,
    showOpenSlot: context.session?.sourceId === element.id && context.session.openSlot,
    hasDropTarget: context.session?.targetId != null,
    isAnyDragging: context.session !== null,
    isSettling: context.settledId === element.id,
    showSourceSlot: context.session?.sourceId === element.id && !context.session.transfer,
    dropPlacement: context.session?.transfer && context.session.targetId === element.id ? context.session.placement : null,
    dropAxis: context.session?.targetId === element.id ? context.session.axis : "vertical" as DropAxis,
    animateEnter: !context.initialIds.has(element.id),
  };
}
