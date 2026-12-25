"use client";

import React, { useState } from "react";
import { CanvasElement, PageSettings, TextContent } from "@/types/builder";
import { collectPageFonts, fontStylesheet, formatFontFamily } from "@/lib/style-scope";
import { resolvePageSettings } from "@/lib/styles/effective-settings";
import { mapColor } from "@/lib/styles/style-utils";
import {
  PAGE_WIDTH_MAP,
  SPACE_MAP,
} from "@/lib/styles/style-maps";
import { getPagePaddingCSS, getPageScrollbarGutter } from "@/lib/spacing";
import { IMAGE_BLOCK_CSS } from "@/lib/image-block";
import type { BuilderBlockType } from "../state/element-factory";
import { useCanvasDragActive, useCanvasDragPreview } from "./use-canvas-drag";
import { useSmallElementTargets } from "./use-small-element-targets";
import { indexChildren } from "../state/tree-utils";
import EmptyLayout from "./empty-layout";
import CanvasElementRenderer from "./canvas-element-renderer";

interface WorkspaceCanvasProps {
  selectedElementId: string | null;
  setSelectedElementId: (id: string | null) => void;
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
  onAddBlock: (type: BuilderBlockType, parentId?: string) => void;
}

export default function WorkspaceCanvas({
  selectedElementId,
  setSelectedElementId,
  canvasTextEdit,
  onEditText,
  onTextInput,
  onFinishTextEdit,
  canvasElements: committedElements,
  onSelectElement,
  onDeleteElement = () => {},
  onDuplicateElement = () => {},
  onMoveElement = () => {},
  pageSettings: authoredSettings,
  onAddBlock,
}: WorkspaceCanvasProps) {
  const pageSettings = resolvePageSettings(authoredSettings);
  const canvasElements = useCanvasDragPreview(committedElements);
  const isEditingText = canvasElements.some(element => element.id === canvasTextEdit?.id);
  const isBlockDragging = useCanvasDragActive();

  const viewportRef = React.useRef<HTMLDivElement>(null);
  const hitTargets = useSmallElementTargets(viewportRef, isBlockDragging, id => {
    const element=canvasElements.find(item=>item.id===id);
    if(element) onSelectElement(element);
  });
  const [viewportHeight, setViewportHeight] = useState(0);

  React.useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const measure = () => {
      const height = viewport.clientHeight;
      if (height > 0) setViewportHeight(previous => previous === height ? previous : height);
    };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(viewport);
    window.addEventListener("resize", measure);
    return () => { observer?.disconnect(); window.removeEventListener("resize", measure); };
  }, []);

  const themePalette = pageSettings.themePalette;

  const uniqueFonts = collectPageFonts(canvasElements, pageSettings);

  const children = indexChildren(canvasElements);
  function renderBlocks(parentId?: string, free = false): React.ReactNode {
    const siblings = children.get(parentId);
    if (!siblings) return <EmptyLayout onAddBlock={type => onAddBlock(type, parentId)} />;
    return siblings.map((el, index) => (
      <CanvasElementRenderer
        key={el.id}
        element={el}
        freeIndex={free ? index : undefined}
        renderChildren={el.type === "container" ? active => renderBlocks(el.id, active) : undefined}
        editingText={canvasTextEdit?.id === el.id}
        initialCaret={canvasTextEdit?.id === el.id ? canvasTextEdit.caret : undefined}
        onEditText={onEditText}
        onTextInput={onTextInput}
        onFinishTextEdit={onFinishTextEdit}
        canvasElements={canvasElements}
        selectedElementId={selectedElementId}
        onSelectElement={onSelectElement}
        onDeleteElement={onDeleteElement}
        onDuplicateElement={onDuplicateElement}
        onMoveElement={onMoveElement}
        setSelectedElementId={setSelectedElementId}
        themePalette={themePalette}
      />
    ));
  }

  const googleFontsUrl = fontStylesheet(uniqueFonts);

  return (
    <div
      className="isolate flex h-full min-w-0 flex-1 select-none items-center justify-center-safe overflow-x-auto overflow-y-hidden bg-background p-2 custom-scrollbar sm:p-4"
      onClick={() => setSelectedElementId(null)}
    >
      {googleFontsUrl && <link rel="stylesheet" href={googleFontsUrl} />}

      <div
        className="relative flex h-full w-full min-w-0 shrink-0 flex-col rounded-xl border border-panel-border bg-panel"
        style={
          {
            "--brand-ice-blue": themePalette.iceBlue,
            "--brand-sky-blue": themePalette.skyBlue,
            "--brand-cyan-active": themePalette.cyanActive,
            "--brand-deep-teal": themePalette.deepTeal,
            "--brand-dark-slate": themePalette.darkSlate,
          } as React.CSSProperties
        }
      >
        <div
          {...hitTargets}
          data-canvas-scroll
          data-canvas-highlights={!isBlockDragging && !isEditingText}
          data-canvas-has-selection={selectedElementId ? true : undefined}
          ref={viewportRef}
          className="light custom-scrollbar min-h-0 w-full flex-1 overflow-auto rounded-[inherit]"
          style={{
            overflowAnchor: "none",
            scrollbarGutter: getPageScrollbarGutter(pageSettings),
            "--canvas-viewport-height": viewportHeight > 0 ? `${viewportHeight}px` : undefined,
            padding: getPagePaddingCSS(pageSettings.padding),
            backgroundColor: mapColor(
              pageSettings.backgroundColor,
              themePalette
            ),
            color: mapColor(pageSettings.textColor, themePalette),
            fontFamily: formatFontFamily(pageSettings.fontFamily),
          } as React.CSSProperties}
        >
          <div
            className="portfolio-wrapper w-full"
            style={{
              containerType: "inline-size",
              display: "flex",
              flexDirection: "column",
              marginLeft: "auto",
              marginRight: "auto",
              maxWidth: PAGE_WIDTH_MAP[pageSettings.widthMode],
              gap: SPACE_MAP[pageSettings.gap],
            }}
          >
            <style>{IMAGE_BLOCK_CSS}</style>
            {renderBlocks()}
          </div>
        </div>
      </div>
    </div>
  );
}
