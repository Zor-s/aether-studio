export const MIN_CANVAS_TARGET = 48;
export interface TargetRect { left: number; top: number; width: number; height: number }
export interface SmallTarget<T> { value: T; rect: TargetRect; depth: number }
export const SMALL_COMPONENT_SIZE = 24;
export const isSmallTarget = (rect: TargetRect) => rect.width < SMALL_COMPONENT_SIZE || rect.height < SMALL_COMPONENT_SIZE;

/** Shared geometry for the outlined editor area and pointer hit testing. */
export function getSmallTargetRect(rect: TargetRect): TargetRect {
  const extraX = rect.width < SMALL_COMPONENT_SIZE ? (MIN_CANVAS_TARGET-rect.width)/2 : 0;
  const extraY = rect.height < SMALL_COMPONENT_SIZE ? (MIN_CANVAS_TARGET-rect.height)/2 : 0;
  return {left:rect.left-extraX,top:rect.top-extraY,width:rect.width+extraX*2,height:rect.height+extraY*2};
}

/** Expand each small axis only; prefer the nearest actual edge, then the deepest block. */
export function findSmallTarget<T>(targets: SmallTarget<T>[], x: number, y: number): T | null {
  let best: SmallTarget<T> | undefined, distance = Infinity;
  for (const candidate of targets) {
    const r = candidate.rect;
    if (![r.left,r.top,r.width,r.height,x,y].every(Number.isFinite) || r.width < 0 || r.height < 0 || !isSmallTarget(r)) continue;
    const area = getSmallTargetRect(r);
    if (x < area.left || x > area.left+area.width || y < area.top || y > area.top+area.height) continue;
    const dx = Math.max(r.left-x,0,x-r.left-r.width), dy = Math.max(r.top-y,0,y-r.top-r.height);
    const next = dx*dx+dy*dy;
    if (next < distance || next === distance && candidate.depth > (best?.depth ?? -1)) { best=candidate; distance=next; }
  }
  return best?.value ?? null;
}
