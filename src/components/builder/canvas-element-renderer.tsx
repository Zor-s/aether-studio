"use client";

import React, { useRef } from "react";
import { CanvasElement, PageSettings } from "@/types/builder";
import {
  getStyleClasses,
  getStyleProps,
  getResolvedStyles,
} from "@/lib/compiler/style-utils";
import { getBlockMarginStyles, getBlockPaddingCSS, getSpacingValues, readExplicitSpacing, formatSpacingDisplay, fillsBlockWidth } from "@/lib/spacing";
import { TEXT_BLOCK_TYPE } from "@/lib/element-factory";
import { useCanvasDrag } from "@/hooks/use-canvas-drag";
import { useLayoutMotion } from "@/hooks/use-layout-motion";
import CanvasSelectionOverlay from "./canvas-selection-overlay";
import InlineTextEditor from "./inline-text-editor";

interface CanvasElementRendererProps {
  element: CanvasElement;
  canvasElements: CanvasElement[];
  activeDevice: "desktop" | "tablet" | "mobile";
  selectedElementId: string | null;
  editingText: boolean;
  initialCaret?: number;
  onEditText: (element: CanvasElement, caret?: number) => void;
  onTextInput: (id: string, content: string) => void;
  onFinishTextEdit: (id: string, save: boolean) => void;
  onSelectElement: (element: CanvasElement) => void;
  onDeleteElement: (id: string) => void;
  onDuplicateElement: (id: string) => void;
  onMoveElement: (id: string, direction: "up" | "down") => void;
  setSelectedElementId: (id: string | null) => void;
  themePalette: PageSettings["themePalette"];
}

export default function CanvasElementRenderer({
  element: el,
  canvasElements,
  activeDevice,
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
  const textRef = useRef<HTMLParagraphElement>(null);
  const drag = useCanvasDrag({ element: el, anchorRef, disabled: editingText });
  const layoutKey = `${activeDevice}:${drag.layoutKey}`;
  useLayoutMotion({ ref: anchorRef, id: el.id, layoutKey, captureKey: drag.layoutKey, suspend: drag.isDragging, enter: drag.animateEnter });
  const isSelected = selectedElementId === el.id;
  const resolvedStyles = getResolvedStyles(el, activeDevice);
  const margin = getSpacingValues(resolvedStyles.margin, "block").sides;
  const isTopEdge = canvasElements[0]?.id === el.id && ["space-none", "space-xs", "space-sm"].includes(margin[0]);
  const style = getStyleProps(el, activeDevice, themePalette);
  const marginStyles = readExplicitSpacing(resolvedStyles.margin)
    ? getBlockMarginStyles(TEXT_BLOCK_TYPE, resolvedStyles, fillsBlockWidth(TEXT_BLOCK_TYPE, resolvedStyles))
    : undefined;
  const padding = resolvedStyles.padding && readExplicitSpacing(resolvedStyles.padding)
    ? getBlockPaddingCSS(resolvedStyles.padding)
    : undefined;
  const textClass = `min-h-[1lh] whitespace-pre-wrap break-words leading-relaxed opacity-80 ${resolvedStyles.fontWeight ? "" : "font-medium"}`;

  return (
    <div
      ref={anchorRef}
      data-canvas-block-id={el.id}
      data-canvas-block-type={TEXT_BLOCK_TYPE}
      data-canvas-block-name={el.name || "Text"}
      data-canvas-drag-source={drag.isDragging || undefined}
      data-canvas-selected={isSelected && !editingText || undefined}
      tabIndex={editingText ? -1 : 0}
      {...drag.nativeHandlers}
      onClick={event => {
        event.stopPropagation();
        event.currentTarget.focus({ preventScroll: true });
        onSelectElement(el);
      }}
      onDoubleClick={event => {
        if (editingText || drag.isAnyDragging) return;
        event.preventDefault();
        event.stopPropagation();
        const textNode = textRef.current?.firstChild;
        const { clientX: x, clientY: y } = event;
        const position = document.caretPositionFromPoint?.(x, y);
        const range = position ? null : document.caretRangeFromPoint?.(x, y);
        const caret = textNode && position?.offsetNode === textNode ? position.offset
          : textNode && range?.startContainer === textNode ? range.startOffset
          : undefined;
        onEditText(el, caret);
      }}
      onKeyDown={event => {
        if (event.target !== event.currentTarget || editingText || drag.isAnyDragging) return;
        if (event.key === "Enter") {
          event.preventDefault();
          onEditText(el);
        } else if (event.key === "Escape" && isSelected) {
          event.stopPropagation();
          setSelectedElementId(null);
          event.currentTarget.blur();
        }
      }}
      style={{
        ...style,
        ...marginStyles,
        ...(padding ? { padding } : {}),
        order: drag.order,
        ...(drag.isDragging ? { background: "transparent", borderColor: "transparent", boxShadow: "none", transition: "none" } : {}),
      }}
      className={`group/item relative min-w-0 ${editingText ? "cursor-text" : "cursor-pointer"} transition-colors duration-200 ${getStyleClasses(el, activeDevice)} ${drag.isSettling ? "canvas-drop-settle" : ""}`}
    >
      {drag.showSourceSlot && <div data-canvas-placeholder aria-hidden="true" className="canvas-drop-slot" />}
      {drag.dropPlacement && (
        <div data-editor-controls data-canvas-drop-indicator={drag.dropPlacement} data-drop-axis={drag.dropAxis} aria-hidden="true" />
      )}
      {!isSelected && (
        <div
          data-canvas-label
          aria-hidden="true"
          className={`absolute ${
            isTopEdge ? "top-full mt-1.5 left-0" : "-top-8 left-0"
          } items-center pointer-events-none z-30 select-none px-0.5`}
        >
          <div className="bg-panel text-foreground text-xs font-medium rounded-md shadow-sm px-sm py-xs border border-panel-border">
            Text
          </div>
        </div>
      )}

      {/* Selection Overlay */}
      {!drag.isAnyDragging && isSelected && !editingText && (
        <CanvasSelectionOverlay
          layoutKey={layoutKey}
          dragHandleProps={drag.dragHandleProps}
          element={el}
          anchorRef={anchorRef}
          onMoveElement={onMoveElement}
          onDuplicateElement={onDuplicateElement}
          onDeleteElement={onDeleteElement}
          setSelectedElementId={setSelectedElementId}
          marginDisplay={formatSpacingDisplay(margin)}
          paddingDisplay={formatSpacingDisplay(getSpacingValues(resolvedStyles.padding).sides)}
        />
      )}

      {editingText ? (
        <InlineTextEditor
          content={el.content}
          initialCaret={initialCaret}
          className={textClass}
          onInput={content => onTextInput(el.id, content)}
          onFinish={(save, restoreFocus) => {
            onFinishTextEdit(el.id, save);
            if (restoreFocus) anchorRef.current?.focus({ preventScroll: true });
          }}
        />
      ) : (
        <p ref={textRef} className={`select-none ${textClass}`}>{el.content}</p>
      )}
    </div>
  );
}
