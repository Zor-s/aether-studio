"use client";

import { consumeLayoutMotion } from "./layout-motion-snapshot";
import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

interface Point { x: number; y: number }
interface MotionEntry {
  element: HTMLElement | null;
  last: { point: Point; key: string; disabled: boolean; suspend: boolean } | null;
  animation: Animation | null;
  group: MotionGroup | null;
}
interface MotionGroup {
  entries: Set<MotionEntry>;
  observer: ResizeObserver | null;
  frame: number;
  media: MediaQueryList;
  onPreference: () => void;
}
const groups = new WeakMap<HTMLElement, MotionGroup>();

function translation(element: HTMLElement): Point {
  const value = getComputedStyle(element).translate;
  const parts = value && value !== "none" ? value.split(/\s+/).map(Number.parseFloat) : [];
  return { x: Number.isFinite(parts[0]) ? parts[0] : 0, y: Number.isFinite(parts[1]) ? parts[1] : 0 };
}

/** Parent-relative geometry prevents nested blocks from moving twice with their parent. */
function naturalPoint(element: HTMLElement): Point {
  const rect = element.getBoundingClientRect();
  const parent = element.parentElement;
  const bounds = parent?.getBoundingClientRect();
  const offset = translation(element);
  return { x: rect.left - (bounds?.left ?? 0) + (parent?.scrollLeft ?? 0) - offset.x,
    y: rect.top - (bounds?.top ?? 0) + (parent?.scrollTop ?? 0) - offset.y };
}

function cancel(entry: MotionEntry) {
  entry.animation?.cancel();
  entry.animation = null;
}

function register(entry: MotionEntry, parent: HTMLElement) {
  let group = groups.get(parent);
  if (!group) {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fresh: MotionGroup = { entries: new Set(), observer: null, frame: 0, media, onPreference: () => {} };
    const capture = () => {
      fresh.frame = 0;
      for (const item of fresh.entries) if (item.element && item.last) item.last.point = naturalPoint(item.element);
    };
    fresh.observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => {
      cancelAnimationFrame(fresh.frame);
      fresh.frame = requestAnimationFrame(capture);
    });
    fresh.onPreference = () => { if (media.matches) for (const item of fresh.entries) cancel(item); };
    media.addEventListener("change", fresh.onPreference);
    groups.set(parent, fresh);
    group = fresh;
  }
  group.entries.add(entry);
  if (entry.element) group.observer?.observe(entry.element);
  entry.group = group;
  return () => {
    const element = entry.element;
    if (element) group.observer?.unobserve(element);
    group.entries.delete(entry);
    if (!group.entries.size) {
      cancelAnimationFrame(group.frame);
      group.observer?.disconnect();
      group.media.removeEventListener("change", group.onPreference);
      groups.delete(parent);
    }
    entry.group = null;
    // React can replay layout effects on a reordered DOM node in development.
    // Let it reattach before clearing the baseline or interrupting its motion.
    queueMicrotask(() => {
      if (entry.group || entry.element !== element) return;
      cancel(entry);
      entry.element = null;
      entry.last = null;
    });
  };
}

interface LayoutMotionOptions {
  ref: RefObject<HTMLElement | null>;
  id: string;
  /** IDs/order/parentage only; deliberately exclude text/style values. */
  layoutKey: string;
  captureKey?: string;
  disabled?: boolean;
  suspend?: boolean;
  enter?: boolean;
}

/** Short FLIP transitions for reorders/undo, without changing authored transforms or layout. */
export function useLayoutMotion({ ref, id, layoutKey, captureKey = layoutKey, disabled = false, suspend = false, enter = false }: LayoutMotionOptions) {
  const entry = useRef<MotionEntry>({ element: null, last: null, animation: null, group: null });
  useLayoutEffect(() => {
    const element = ref.current;
    const parent = element?.parentElement;
    if (!element || !parent) return;
    const item = entry.current;
    if (item.element !== element) {
      cancel(item);
      item.last = null;
      item.element = element;
    }
    return register(item, parent);
  }, [ref, id]);

  useLayoutEffect(() => {
    const item = entry.current;
    const element = item.element;
    if (!element) return;
    const previous = item.last;
    const captured = consumeLayoutMotion(element, captureKey);
    if (!captured && previous?.key === layoutKey && previous.disabled === disabled && previous.suspend === suspend) return;
    const offset = translation(element);
    cancel(item);
    const point = naturalPoint(element);
    item.last = { point, key: layoutKey, disabled, suspend };
    if (disabled || suspend || item.group?.media.matches || typeof element.animate !== "function") return;
    let animation: Animation | null = null;
    if (!previous && enter) {
      animation = element.animate([{ opacity: 0, translate: "0 8px" }, { opacity: 1, translate: "0 0" }],
        { duration: 180, easing: "cubic-bezier(.2,.8,.2,1)" });
    } else if (previous && (captured || previous.key !== layoutKey)) {
      const x = (captured?.x ?? previous.point.x + offset.x) - point.x, y = (captured?.y ?? previous.point.y + offset.y) - point.y;
      if (Math.abs(x) > .5 || Math.abs(y) > .5) animation = element.animate(
        [{ translate: `${x}px ${y}px` }, { translate: "0px 0px" }],
        { duration: 240, easing: "cubic-bezier(.2,.8,.2,1)", composite: "add" });
    }
    item.animation = animation;
    animation?.finished.then(() => { if (item.animation === animation) item.animation = null; }, () => {});
  }, [ref, id, layoutKey, captureKey, disabled, suspend, enter]);
}
