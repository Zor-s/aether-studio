"use client";
import { useEffect, useRef } from "react";
import type { MouseEvent, PointerEvent, RefObject } from "react";
import { findSmallTarget, isSmallTarget } from "@/lib/small-element-target";
import { useCanvasClickSuppressed, useCanvasPointerDrag } from "./use-canvas-drag";

/** Give small blocks extra pointer tolerance without changing their visible bounds. */
export function useSmallElementTargets(ref: RefObject<HTMLDivElement | null>, disabled: boolean, onSelect: (id: string) => void) {
  const small = useRef(new Set<HTMLElement>());
  const hover = useRef<HTMLElement | null>(null);
  const frame = useRef(0);
  const pointerDrag = useCanvasPointerDrag();
  const suppressClick = useCanvasClickSuppressed();
  const clear = () => { cancelAnimationFrame(frame.current); hover.current?.removeAttribute("data-canvas-near-hover"); hover.current=null; };
  useEffect(() => {
    const root = ref.current;
    if (!root || disabled) { clear(); return; }
    const observed = new Set<HTMLElement>();
    const measure = (node: HTMLElement) => {
      if (isSmallTarget(node.getBoundingClientRect())) small.current.add(node);
      else small.current.delete(node);
    };
    const observer = new ResizeObserver(entries => entries.forEach(entry => measure(entry.target as HTMLElement)));
    const register = () => {
      for (const node of root.querySelectorAll<HTMLElement>('[data-canvas-block-id]')) {
        if (!observed.has(node)) { observed.add(node); measure(node); observer.observe(node); }
      }
      for (const node of observed) if (!root.contains(node)) { observer.unobserve(node); observed.delete(node); small.current.delete(node); }
      if (hover.current && !root.contains(hover.current)) clear();
    };
    register();
    const mutations = new MutationObserver(register);
    mutations.observe(root,{childList:true,subtree:true});
    root.addEventListener("scroll",clear,true); window.addEventListener("blur",clear); window.addEventListener("resize",clear);
    const candidates = small.current;
    return () => { clear(); observer.disconnect(); mutations.disconnect(); candidates.clear(); root.removeEventListener("scroll",clear,true); window.removeEventListener("blur",clear); window.removeEventListener("resize",clear); };
  }, [ref,disabled]);

  const targetAt = (target: EventTarget, x: number, y: number) => {
    const root = ref.current;
    if (disabled || !root || !(target instanceof Element) || target.closest('[data-editor-controls],input,textarea,select,[contenteditable="true"]')) return null;
    const actual = target.closest<HTMLElement>('[data-canvas-block-id]');
    // Never steal a direct hit from content, controls, or an adjacent block.
    if (actual && !["section","container","grid-2"].includes(actual.dataset.canvasBlockType || "")) return null;
    const clip = root.getBoundingClientRect();
    return findSmallTarget(Array.from(small.current).flatMap(node => {
      if (!node.isConnected || actual && (node === actual || !actual.contains(node))) return [];
      const r=node.getBoundingClientRect();
      if (r.right<clip.left || r.left>clip.right || r.bottom<clip.top || r.top>clip.bottom) return [];
      // Do not reach through a clipping container's hidden content.
      for(let parent=node.parentElement;parent && parent!==root;parent=parent.parentElement){
        const style=getComputedStyle(parent),bounds=parent.getBoundingClientRect();
        if (/(hidden|clip|auto|scroll)/.test(style.overflowX) && (x<bounds.left || x>bounds.right)
          || /(hidden|clip|auto|scroll)/.test(style.overflowY) && (y<bounds.top || y>bounds.bottom)) return [];
      }
      let depth=0;for(let parent=node.parentElement;parent;parent=parent.parentElement)depth++;
      return [{value:node,rect:r,depth}];
    }),x,y);
  };
  return {
    onPointerMoveCapture(event: PointerEvent<HTMLDivElement>) {
      if (event.pointerType === "touch") { clear(); return; }
      cancelAnimationFrame(frame.current);
      const {target,clientX,clientY}=event;
      frame.current=requestAnimationFrame(()=>{const next=targetAt(target,clientX,clientY);if(next!==hover.current){clear();next?.setAttribute("data-canvas-near-hover","true");hover.current=next;}});
    },
    onPointerLeave: clear,
    onPointerDownCapture(event: PointerEvent<HTMLDivElement>) {
      const node=targetAt(event.target,event.clientX,event.clientY);
      if(node && event.pointerType!=="touch") pointerDrag?.(event,node.dataset.canvasBlockId!,node);
    },
    onClickCapture(event: MouseEvent<HTMLDivElement>) {
      if (suppressClick?.()) { event.preventDefault(); event.stopPropagation(); return; }
      const node=targetAt(event.target,event.clientX,event.clientY);
      if(node){event.stopPropagation();onSelect(node.dataset.canvasBlockId!);}
    },
  };
}
