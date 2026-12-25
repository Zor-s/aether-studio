import { getBlockLabel } from "../state/builder-labels";

export interface FreePreview {
  parent: HTMLElement;
  left: number;
  top: number;
  width: number;
  height: number;
}

const HEADER = 28;
const PADDING = 12;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Scale a thumbnail without reflowing authored content; thin blocks get a usable card. */
export function getDragPreviewMetrics(width: number, height: number, grabX: number, grabY: number, type: string, viewportWidth: number) {
  const sourceWidth = Number.isFinite(width) && width > 0 ? width : 1;
  const sourceHeight = Number.isFinite(height) && height > 0 ? height : 1;
  const thin = type === "divider" || sourceHeight < 24;
  const maximumWidth = thin ? 220 : type === "paragraph" ? 360 : 480;
  const available = Math.max(64, Math.min(480, (Number.isFinite(viewportWidth) ? viewportWidth : 320) - 24));
  const cardWidth = Math.min(available, Math.max(thin ? 220 : 180, Math.min(sourceWidth + PADDING * 2, maximumWidth)));
  const scale = Math.min(1, Math.max(1, cardWidth - PADDING * 2) / sourceWidth);
  const mediaHeight = clamp(sourceHeight * scale, 20, 180);
  return { width: cardWidth, height: HEADER + PADDING * 2 + mediaHeight, mediaHeight, scale,
    offsetX: PADDING + clamp((Number.isFinite(grabX) ? grabX : 0) / sourceWidth, 0, 1) * (cardWidth - PADDING * 2),
    offsetY: thin || grabY < 0 ? -14 : HEADER + PADDING + clamp((Number.isFinite(grabY) ? grabY : 0) * scale, 0, mediaHeight), thin };
}

/** The card is editor chrome; the cloned content keeps its own page appearance. */
export function createDragPreview(source: HTMLElement, grab: { x: number; y: number }) {
  const rect = source.getBoundingClientRect();
  const metrics = getDragPreviewMetrics(rect.width, rect.height, grab.x - rect.left, grab.y - rect.top,
    source.dataset.canvasBlockType || "", window.innerWidth);
  const card = document.createElement("div");
  card.setAttribute("data-canvas-drag-preview", "");
  card.setAttribute("aria-hidden", "true"); card.setAttribute("inert", "");
  Object.assign(card.style, { position: "fixed", left: "0", top: "0", width: `${metrics.width}px`, height: `${metrics.height}px`,
    boxSizing: "border-box", overflow: "hidden", pointerEvents: "none", zIndex: "var(--layer-drag, 40)", opacity: ".98", borderRadius: "10px",
    background: "var(--panel-bg, #fff)", color: "var(--foreground, #202124)", border: "1px solid var(--panel-border, #dedee3)",
    boxShadow: "0 6px 20px rgb(0 0 0 / .16)", outline: "none", transition: "none", willChange: "transform" });
  const header = document.createElement("div");
  Object.assign(header.style, { height: `${HEADER}px`, boxSizing: "border-box", display: "flex", alignItems: "center", gap: "7px",
    padding: "0 10px", font: "500 12px/1.2 system-ui, sans-serif", borderBottom: "1px solid var(--panel-border, #dedee3)" });
  const grip = document.createElement("span"); grip.textContent = "⠿"; grip.style.opacity = ".5";
  const name = document.createElement("span"); name.textContent = source.dataset.canvasBlockName?.trim().slice(0, 60) || getBlockLabel(source.dataset.canvasBlockType || "");
  Object.assign(name.style, { minWidth: "0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" });
  // Use the source label so nested blocks and renamed containers keep their own icon.
  const icon = source.querySelector(":scope > [data-canvas-label] svg");
  header.append(icon?.cloneNode(true) ?? grip, name);
  card.append(header);

  const content = source.cloneNode(true) as HTMLElement;
  for (const node of content.querySelectorAll('[data-canvas-label], [data-canvas-placeholder], [data-editor-controls]')) node.remove();
  for (const node of [content, ...content.querySelectorAll("*")]) {
    for (const attr of [...node.attributes]) if (attr.name === "id" || attr.name === "draggable" || attr.name.startsWith("data-canvas-")) node.removeAttribute(attr.name);
  }
  const computed = getComputedStyle(source);
  const page = source.closest<HTMLElement>("[data-canvas-scroll]");
  const pageBackground = page ? getComputedStyle(page).backgroundColor : "#fff";
  Object.assign(content.style, { position: "absolute", left: "0", top: `${Math.max(0, (metrics.mediaHeight - rect.height * metrics.scale) / 2)}px`,
    margin: "0", width: `${rect.width}px`, height: `${rect.height}px`, maxWidth: "none", maxHeight: "none", boxSizing: "border-box",
    fontFamily: computed.fontFamily, fontSize: computed.fontSize, lineHeight: computed.lineHeight, color: computed.color,
    outline: "none", boxShadow: "none", opacity: "1", visibility: "visible", transition: "none", animation: "none", translate: "none",
    transform: `scale(${metrics.scale})`, transformOrigin: "top left" });
  for (const key of ["ice-blue", "sky-blue", "cyan-active", "deep-teal", "dark-slate"]) content.style.setProperty(`--brand-${key}`, computed.getPropertyValue(`--brand-${key}`));
  const media = document.createElement("div");
  Object.assign(media.style, { position: "relative", overflow: "hidden", margin: `${PADDING}px`, height: `${metrics.mediaHeight}px`,
    borderRadius: "4px", background: pageBackground, pointerEvents: "none" });
  media.append(content); card.append(media); document.body.append(card);
  let landing: HTMLElement | undefined;
  let removed = false;
  return {
    move(x: number, y: number, placement?: FreePreview) {
      // Direct placement uses a full-size ghost. A transfer keeps its thumbnail
      // since the block may wrap differently at the destination width.
      const direct = placement && placement.parent === source.parentElement;
      card.style.display = direct ? "none" : "block";
      if (landing && landing.parentElement !== placement?.parent) {
        landing.remove();
        landing = undefined;
      }
      if (placement) {
        if (!landing) {
          landing = direct ? content.cloneNode(true) as HTMLElement : document.createElement("div");
          landing.setAttribute("aria-hidden", "true");
          landing.setAttribute("inert", "");
          landing.setAttribute("data-editor-controls", "");
          Object.assign(landing.style, { position: "absolute", gridArea: "auto", pointerEvents: "none", zIndex: "20", opacity: ".8",
            transform: "none", outline: "2px dashed var(--brand-cyan-active)", outlineOffset: "-2px" });
          placement.parent.append(landing);
        }
        Object.assign(landing.style, { left: `${placement.left}px`, top: `${placement.top}px`,
          width: `${placement.width}px`, height: `${placement.height}px` });
        if (direct) return;
      }
      const left = clamp(x - metrics.offsetX, 8, Math.max(8, window.innerWidth - metrics.width - 8));
      const top = clamp(y - metrics.offsetY, 8, Math.max(8, window.innerHeight - metrics.height - 8));
      card.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    },
    remove() { if (removed) return; removed = true; landing?.remove(); card.remove(); },
  };
}
