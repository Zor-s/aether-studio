"use client";

import React from "react";

interface CanvasDeviceResizerProps {
  activeDevice: "desktop" | "tablet" | "mobile";
  previewMode: boolean;
  isDragging: boolean;
  currentWidth: number;
  handlePointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  setCustomWidth: (width: number | null) => void;
}

export default function CanvasDeviceResizer({
  activeDevice,
  previewMode,
  isDragging,
  currentWidth,
  handlePointerDown,
  setCustomWidth,
}: CanvasDeviceResizerProps) {
  if (previewMode || activeDevice === "desktop") {
    return null;
  }


  return (
    <>
      {/* Left Resizer Handle */}
      <div
        onClick={event => event.stopPropagation()}
        onPointerDown={handlePointerDown}
        style={{ touchAction: "none" }}
        onDoubleClick={() => setCustomWidth(null)}
        data-builder-cursor="resize"
        className="absolute top-0 bottom-0 -left-[6px] w-[12px] group/resizer z-40 flex items-center justify-center"
        title="Drag to resize, double-click to reset"
      >
        <div className="w-[4px] h-12 rounded-full bg-accent-primary/40 group-hover/resizer:bg-accent-primary group-hover/resizer:h-20 motion-safe:transition-[height,background-color] motion-safe:duration-200" />
      </div>

      {/* Right Resizer Handle */}
      <div
        onClick={event => event.stopPropagation()}
        onPointerDown={handlePointerDown}
        style={{ touchAction: "none" }}
        onDoubleClick={() => setCustomWidth(null)}
        data-builder-cursor="resize"
        className="absolute top-0 bottom-0 -right-[6px] w-[12px] group/resizer z-40 flex items-center justify-center"
        title="Drag to resize, double-click to reset"
      >
        <div className="w-[4px] h-12 rounded-full bg-accent-primary/40 group-hover/resizer:bg-accent-primary group-hover/resizer:h-20 motion-safe:transition-[height,background-color] motion-safe:duration-200" />
      </div>

      {/* Dynamic Width Indicator Tooltip */}
      <div
        className={`absolute -bottom-8 left-1/2 -translate-x-1/2 px-sm py-[3px] rounded bg-panel border border-panel-border text-foreground text-xs font-mono font-bold z-40 transition-opacity duration-200 ${
          isDragging
            ? "opacity-100"
            : "opacity-0 pointer-events-none group-hover/device:opacity-100"
        }`}
      >
        {Math.round(currentWidth)}px
      </div>
    </>
  );
}
