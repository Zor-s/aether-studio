"use client";

import React, { useState } from "react";
import { CanvasElement, PageSettings, TextContent } from "@/types/builder";
import { collectPageFonts, formatFontFamily } from "@/lib/style-scope";
import { mapColor } from "@/lib/compiler/style-utils";
import { compileLayout } from "@/lib/compiler";
import { clampDeviceWidth, DEVICE_FRAME_BORDER, DEVICE_WIDTHS, getPageScrollbarGutter, getResponsiveDevice, ResponsiveDevice } from "@/lib/responsive";
import {
  PAGE_WIDTH_MAP,
  SPACE_MAP,
} from "@/lib/compiler/style-maps";
import { getPagePaddingCSS } from "@/lib/spacing";
import { useCanvasDragActive, useCanvasDragPreview } from "./use-canvas-drag";
import { useSmallElementTargets } from "./use-small-element-targets";
import EmptyLayout from "./empty-layout";
import CanvasElementRenderer from "./canvas-element-renderer";
import CanvasDeviceResizer from "./canvas-device-resizer";

interface WorkspaceCanvasProps {
  activeDevice: "desktop" | "tablet" | "mobile";
  selectedElementId: string | null;
  setSelectedElementId: (id: string | null) => void;
  previewMode: boolean;
  canvasTextEdit: { id: string; caret?: number } | null;
  onEditText: (element: CanvasElement, caret?: number) => void;
  onTextInput: (id: string, draft: TextContent) => void;
  onFinishTextEdit: (id: string, save: boolean) => void;
  canvasElements: CanvasElement[];
  onSelectElement: (element: CanvasElement) => void;
  onDeleteElement?: (id: string) => void;
  onDuplicateElement?: (id: string) => void;
  onMoveElement?: (id: string, direction: "up" | "down") => void;
  pageSettings: PageSettings;
  onAddText?: () => void;
  onResponsiveDeviceChange?: (device: ResponsiveDevice, width: number) => void;
}

export default function WorkspaceCanvas({
  activeDevice,
  selectedElementId,
  setSelectedElementId,
  previewMode,
  canvasTextEdit,
  onEditText,
  onTextInput,
  onFinishTextEdit,
  canvasElements: committedElements,
  onSelectElement,
  onDeleteElement = () => {},
  onDuplicateElement = () => {},
  onMoveElement = () => {},
  pageSettings,
  onResponsiveDeviceChange,
  onAddText = () => {},
}: WorkspaceCanvasProps) {
  const canvasElements = useCanvasDragPreview(committedElements);
  const isEditingText = canvasElements.some(element => element.id === canvasTextEdit?.id);
  const isBlockDragging = useCanvasDragActive();
  const [customWidth, setCustomWidth] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const viewportRef = React.useRef<HTMLDivElement>(null);
  const hitTargets = useSmallElementTargets(viewportRef, previewMode || isBlockDragging || isDragging, id => {
    const element=canvasElements.find(item=>item.id===id);
    if(element) onSelectElement(element);
  });
  const pointerCleanup = React.useRef<(() => void) | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(DEVICE_WIDTHS[activeDevice]);
  const [viewportHeight, setViewportHeight] = useState(0);
  const responsiveDevice = getResponsiveDevice(viewportWidth);

  React.useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const measure = () => {
      const width = viewport.getBoundingClientRect().width;
      if (width > 0) setViewportWidth(previous => previous === width ? previous : width);
      const height = viewport.clientHeight;
      if (height > 0) setViewportHeight(previous => previous === height ? previous : height);
    };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(viewport);
    window.addEventListener("resize", measure);
    return () => { observer?.disconnect(); window.removeEventListener("resize", measure); };
  }, []);

  React.useEffect(() => {
    onResponsiveDeviceChange?.(responsiveDevice, viewportWidth);
  }, [onResponsiveDeviceChange, responsiveDevice, viewportWidth]);

  React.useEffect(() => () => { pointerCleanup.current?.(); }, [activeDevice, previewMode]);

  const themePalette = pageSettings.themePalette;

  const [prevActiveDevice, setPrevActiveDevice] = useState(activeDevice);
  if (activeDevice !== prevActiveDevice) {
    setPrevActiveDevice(activeDevice);
    setCustomWidth(null);
  }

  const uniqueFonts = collectPageFonts(canvasElements, pageSettings);

  const googleFontsUrl =
    uniqueFonts.length > 0
      ? `https://fonts.googleapis.com/css2?family=${uniqueFonts
          .map((f) => `${encodeURIComponent(f)}:wght@300;400;500;600;700;800`)
          .join("&family=")}&display=swap`
      : "";

  const compiledHtml = previewMode ? compileLayout(canvasElements, pageSettings, { editorPreview: true }) : "";

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (previewMode || activeDevice === "desktop") return;
    event.preventDefault();
    event.stopPropagation();
    pointerCleanup.current?.();
    const handle = event.currentTarget;
    const wrapper = handle.parentElement;
    if (!wrapper) return;
    const startRect = wrapper.getBoundingClientRect();
    const borders = getComputedStyle(wrapper);
    const borderWidth = (parseFloat(borders.borderLeftWidth) || 0) + (parseFloat(borders.borderRightWidth) || 0);
    const startWidth = startRect.width - borderWidth;
    const startX = event.clientX;
    const side = startX < startRect.left + startRect.width / 2 ? -1 : 1;
    const workspace = wrapper.parentElement;
    const centered = workspace && Math.abs(startRect.left + startRect.width / 2
      - (workspace.getBoundingClientRect().left + workspace.clientWidth / 2)) < 2;
    const pointerId = event.pointerId;
    setIsDragging(true);
    try { handle.setPointerCapture(pointerId); } catch { /* Document listeners remain a fallback. */ }

    const onPointerMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId) return;
      setCustomWidth(clampDeviceWidth(startWidth + (moveEvent.clientX - startX) * side * (centered ? 2 : 1), activeDevice));
    };
    const cleanup = () => {
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerup", onPointerEnd);
      document.removeEventListener("pointercancel", onPointerEnd);
      handle.removeEventListener("lostpointercapture", onLostCapture);
      try { if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId); } catch { /* Capture may already be released. */ }
      pointerCleanup.current = null;
      setIsDragging(false);
    };
    const onPointerEnd = (endEvent: PointerEvent) => {
      if (endEvent.pointerId !== pointerId) return;
      cleanup();
    };
    const onLostCapture = cleanup;
    pointerCleanup.current = cleanup;
    document.addEventListener("pointermove", onPointerMove);
    document.addEventListener("pointerup", onPointerEnd);
    document.addEventListener("pointercancel", onPointerEnd);
    handle.addEventListener("lostpointercapture", onLostCapture);
  };

  const getDeviceFrameStyles = () => {
    if (activeDevice === "mobile") {
      return "w-[375px] h-full sm:h-[640px] max-h-full rounded-[28px] sm:rounded-[40px] border-8 border-panel-border shadow-lg relative bg-panel flex flex-col shrink-0";
    }
    if (activeDevice === "tablet") {
      return "w-[768px] h-full sm:h-[900px] max-h-full rounded-[18px] sm:rounded-[24px] border-8 border-panel-border shadow-lg relative bg-panel flex flex-col shrink-0";
    }
    return "w-full min-w-0 h-full rounded-xl border border-panel-border bg-panel flex flex-col shrink-0";
  };

  return (
    <div
      className="isolate flex h-full min-w-0 flex-1 select-none items-center justify-center-safe overflow-x-auto overflow-y-hidden bg-background p-2 custom-scrollbar sm:p-4"
      onClick={() => {
        if (!previewMode) {
          setSelectedElementId(null);
        }
      }}
    >
      {googleFontsUrl && <link rel="stylesheet" href={googleFontsUrl} />}

      <div
        data-canvas-resizing={isDragging || undefined}
        className={`group/device relative ${getDeviceFrameStyles()}`}
        style={
          {
            ...(activeDevice !== "desktop"
              ? { width: `${(customWidth ?? DEVICE_WIDTHS[activeDevice]) + DEVICE_FRAME_BORDER * 2}px`, minWidth: `${(customWidth ?? DEVICE_WIDTHS[activeDevice]) + DEVICE_FRAME_BORDER * 2}px` }
              : {}),
            "--brand-ice-blue": themePalette.iceBlue,
            "--brand-sky-blue": themePalette.skyBlue,
            "--brand-cyan-active": themePalette.cyanActive,
            "--brand-deep-teal": themePalette.deepTeal,
            "--brand-dark-slate": themePalette.darkSlate,
          } as React.CSSProperties
        }
      >
        <CanvasDeviceResizer
          activeDevice={activeDevice}
          previewMode={previewMode}
          isDragging={isDragging}
          currentWidth={viewportWidth}
          handlePointerDown={handlePointerDown}
          setCustomWidth={setCustomWidth}
        />

        <div
          {...hitTargets}
          data-canvas-scroll
          data-canvas-highlights={!previewMode && !isBlockDragging && !isDragging && !isEditingText}
          data-canvas-has-selection={selectedElementId ? true : undefined}
          data-canvas-resizing={isDragging || undefined}
          data-responsive-device={responsiveDevice}
          ref={viewportRef}
          className={`light w-full flex-1 min-h-0 rounded-[inherit] ${previewMode ? "flex flex-col overflow-hidden" : "overflow-y-auto overflow-x-auto custom-scrollbar"}`}
          style={{
            overflowAnchor: previewMode ? undefined : "none",
            scrollbarGutter: previewMode ? undefined : getPageScrollbarGutter(pageSettings),
            "--canvas-viewport-height": viewportHeight > 0 ? `${viewportHeight}px` : undefined,
            padding: previewMode ? 0 : getPagePaddingCSS(pageSettings.padding),
            backgroundColor: mapColor(
              pageSettings.backgroundColor || "#ffffff",
              themePalette
            ),
            color: mapColor(pageSettings.textColor || "#01303f", themePalette),
            fontFamily: formatFontFamily(pageSettings.fontFamily || "Inter"),
          } as React.CSSProperties}
        >
          <div className={`w-full h-full ${previewMode ? "flex-1 flex flex-col" : "flex flex-col"}`}>
            {previewMode ? (
              <iframe
                srcDoc={compiledHtml}
                className="w-full border-none bg-transparent flex-1"
                style={{ height: "100%", minHeight: "100%", display: "block" }}
                title="Portfolio Preview"
              />
            ) : (
              <div
                className="portfolio-wrapper w-full"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  marginLeft: "auto",
                  marginRight: "auto",
                  maxWidth: PAGE_WIDTH_MAP[pageSettings.widthMode ?? ""] ?? "768px",
                  gap: SPACE_MAP[pageSettings.gap ?? ""] ?? "1.5rem",
                }}
              >
                {!canvasElements.length && <EmptyLayout onAddText={onAddText} />}
                {canvasElements
                  .map((el) => (
                    <CanvasElementRenderer
                      key={el.id}
                      element={el}
                      editingText={canvasTextEdit?.id === el.id}
                      initialCaret={canvasTextEdit?.id === el.id ? canvasTextEdit.caret : undefined}
                      onEditText={onEditText}
                      onTextInput={onTextInput}
                      onFinishTextEdit={onFinishTextEdit}
                      canvasElements={canvasElements}
                      activeDevice={responsiveDevice}
                      selectedElementId={selectedElementId}
                      onSelectElement={onSelectElement}
                      onDeleteElement={onDeleteElement}
                      onDuplicateElement={onDuplicateElement}
                      onMoveElement={onMoveElement}
                      setSelectedElementId={setSelectedElementId}
                      themePalette={themePalette}
                    />
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
