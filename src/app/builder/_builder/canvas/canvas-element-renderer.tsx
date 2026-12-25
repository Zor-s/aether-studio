"use client";

import BlockIcon from "@/components/icons/block-icon";
import React, { useRef } from "react";
import { CanvasElement, PageSettings, TextContent } from "@/types/builder";
import { getTextRuns } from "@/lib/text-marks";
import { getTextTag } from "@/lib/text-presentation";
import { getStyleClasses, getStyleProps } from "@/lib/styles/style-utils";
import { getButtonValues } from "@/lib/styles/effective-settings";
import { getBlockMargin, getBlockPaddingCSS, getSpacingValues, formatSpacingDisplay } from "@/lib/spacing";
import { TEXT_BLOCK_TYPE } from "../state/element-factory";
import { getBlockLabel } from "../state/builder-labels";
import { isUrlImage } from "@/lib/image-block";
import layoutStyles from "./container.module.css";
import { getCanvasBoxStyles, useContainerLayout } from "./use-container-layout";
import CanvasButton from "./canvas-button";
import CanvasImage from "./canvas-image";
import { useCanvasDrag } from "./use-canvas-drag";
import { useLayoutMotion } from "./use-layout-motion";
import CanvasSelectionOverlay from "./canvas-selection-overlay";
import CanvasOpenSlot from "./canvas-open-slot";
import InlineTextEditor from "./inline-text-editor";

interface CanvasElementRendererProps {
  renderChildren?: (free: boolean) => React.ReactNode;
  freeIndex?: number;
  element: CanvasElement;
  canvasElements: CanvasElement[];
  selectedElementId: string | null;
  editingText: boolean;
  initialCaret?: number;
  onEditText: (element: CanvasElement, caret?: number) => void;
  onTextInput: (id: string, draft: TextContent) => void;
  onFinishTextEdit: (id: string, save: boolean) => void;
  onSelectElement: (element: CanvasElement) => void;
  onDeleteElement: (id: string) => void;
  onDuplicateElement: (id: string) => void;
  onMoveElement: (id: string, direction: "up" | "down") => void;
  setSelectedElementId: (id: string | null) => void;
  themePalette: PageSettings["themePalette"];
}

export default function CanvasElementRenderer({
  renderChildren, freeIndex,
  element: el,
  canvasElements,
  selectedElementId,
  editingText,
  initialCaret,
  onEditText,
  onTextInput,
  onFinishTextEdit,
  onSelectElement,
  onDeleteElement,
  onDuplicateElement,
  onMoveElement,
  setSelectedElementId,
  themePalette,
}: CanvasElementRendererProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement & HTMLHeadingElement>(null);
  const drag = useCanvasDrag({ element: el, anchorRef, disabled: editingText });
  const usesDragCard = drag.isDragging && !drag.showOpenSlot;
  const layoutKey = drag.layoutKey;
  useLayoutMotion({ ref: anchorRef, id: el.id, layoutKey, captureKey: drag.layoutKey, suspend: drag.isDragging, enter: drag.animateEnter });
  const isSelected = selectedElementId === el.id;
  const isText = el.type === TEXT_BLOCK_TYPE;
  const label = getBlockLabel(el.type);
  const resolvedStyles = el.styles;
  const margin = getBlockMargin(el.type, resolvedStyles.margin).sides;
  const isTopEdge = canvasElements[0]?.id === el.id && ["space-none", "space-xs", "space-sm"].includes(margin[0]);
  const isButton = el.type === "button";
  const container = el.type === "container";
  const { effective, free, stacked } = useContainerLayout(anchorRef, el);
  const style = isButton || isUrlImage(el) ? {} : getStyleProps(effective, themePalette);
  const blockClass = isText ? getStyleClasses(el) : container && effective.styles.direction === "row" ? layoutStyles.row : "";
  const marginStyles = getCanvasBoxStyles(el, freeIndex, style.maxWidth);
  const padding = getBlockPaddingCSS(resolvedStyles.padding ?? "");
  const textClass = "min-h-[1lh] whitespace-pre-wrap break-words";
  const textTag = getTextTag(el.textRole);

  return (
    <div
      ref={anchorRef}
      data-canvas-block-id={el.id}
      data-free-layout={free || undefined}
      data-stacked={stacked || undefined}
      data-canvas-block-type={el.type}
      data-canvas-block-name={el.name || label}
      data-canvas-drag-source={usesDragCard || undefined}
      data-canvas-open-slot={drag.showOpenSlot || undefined}
      data-canvas-selected={isSelected && !editingText || undefined}
      tabIndex={editingText ? -1 : 0}
      {...drag.nativeHandlers}
      onClick={event => {
        event.stopPropagation();
        event.currentTarget.focus({ preventScroll: true });
        onSelectElement(el);
      }}
      onDoubleClick={event => {
        if (!isText || editingText || drag.isAnyDragging) return;
        event.preventDefault();
        event.stopPropagation();
        const { clientX: x, clientY: y } = event;
        const position = document.caretPositionFromPoint?.(x, y);
        const hit = position ? null : document.caretRangeFromPoint?.(x, y);
        const node = position?.offsetNode ?? hit?.startContainer;
        let caret: number | undefined;
        if (node && textRef.current?.contains(node)) {
          const range = document.createRange();
          range.setStart(textRef.current, 0);
          range.setEnd(node, position?.offset ?? hit?.startOffset ?? 0);
          caret = range.toString().length;
        }
        onEditText(el, caret);
      }}
      onKeyDown={event => {
        if (event.target !== event.currentTarget || editingText || drag.isAnyDragging) return;
        if (event.key === "Enter") {
          event.preventDefault();
          if (isText) onEditText(el);
          else onSelectElement(el);
        } else if (event.key === "Escape" && isSelected) {
          event.stopPropagation();
          setSelectedElementId(null);
          event.currentTarget.blur();
        }
      }}
      style={{
        ...style,
        ...marginStyles,
        padding: isButton ? undefined : padding,
        ...(isButton ? { textAlign: getButtonValues(el).position } : {}),
        order: drag.order,
        ...(usesDragCard ? { background: "transparent", borderColor: "transparent", boxShadow: "none", transition: "none" } : {}),
      }}
      data-builder-cursor={editingText ? "text" : "point"}
      className={`group/item relative min-w-0 transition-colors duration-200 ${blockClass} ${drag.isSettling ? "canvas-drop-settle" : ""}`}
    >
      {usesDragCard && drag.showSourceSlot && <div data-canvas-placeholder aria-hidden="true" className="canvas-drop-slot" />}
      {drag.showOpenSlot && <CanvasOpenSlot anchorRef={anchorRef} textRef={textRef} canDrop={drag.hasDropTarget} />}
      {drag.dropPlacement && (
        <div className={layoutStyles.inside} data-editor-controls data-canvas-drop-indicator={drag.dropPlacement} data-drop-axis={drag.dropAxis} aria-hidden="true" />
      )}
      <div
        data-canvas-label
        aria-hidden="true"
        className={`absolute ${
          isTopEdge ? "top-full mt-1.5 left-0" : "-top-8 left-0"
        } items-center pointer-events-none z-30 select-none px-0.5`}
      >
        <div className="flex items-center gap-1 bg-panel text-foreground text-xs font-medium rounded-md shadow-sm px-sm py-xs border border-panel-border">
          <BlockIcon type={el.type} size={16} className="shrink-0" />
          {label}
        </div>
      </div>

      {/* Selection Overlay */}
      {!drag.isAnyDragging && isSelected && !editingText && (
        <CanvasSelectionOverlay
          layoutKey={layoutKey}
          dragHandleProps={drag.dragHandleProps}
          element={el}
          elements={canvasElements}
          anchorRef={anchorRef}
          onMoveElement={onMoveElement}
          onDuplicateElement={onDuplicateElement}
          onDeleteElement={onDeleteElement}
          setSelectedElementId={setSelectedElementId}
          marginDisplay={formatSpacingDisplay(margin)}
          paddingDisplay={formatSpacingDisplay(getSpacingValues(resolvedStyles.padding).sides)}
        />
      )}

      {container ? renderChildren?.(free) : isButton ? <CanvasButton element={el} themePalette={themePalette} /> : !isText ? <CanvasImage element={el} themePalette={themePalette} /> : editingText ? (
        <InlineTextEditor
          content={el.content}
          textMarks={el.textMarks}
          initialCaret={initialCaret}
          className={textClass}
          onInput={draft => onTextInput(el.id, draft)}
          onFinish={(save, restoreFocus) => {
            onFinishTextEdit(el.id, save);
            if (restoreFocus) anchorRef.current?.focus({ preventScroll: true });
          }}
        />
      ) : (
        React.createElement(textTag, { ref: textRef, className: `select-none ${textClass}` },
          getTextRuns(el.content, el.textMarks).map(({ start, text, bold, italic, href }) => {
            let content: React.ReactNode = text;
            if (bold) content = <strong>{content}</strong>;
            if (italic) content = <em>{content}</em>;
            return <React.Fragment key={start}>{href ? <span className="underline">{content}</span> : content}</React.Fragment>;
          })
        )
      )}
    </div>
  );
}
