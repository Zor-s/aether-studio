"use client";

import React from "react";
import { getBlockLabel } from "../state/builder-labels";
import { CanvasElement, PageSettings } from "@/types/builder";
import BlockIcon from "@/components/icons/block-icon";
import DirectionArrow from "@/components/icons/direction-arrow";
import PageFrameIcon from "@/components/icons/page-frame-icon";
import PageSettingsTab from "./right-sidebar/page-settings-tab";
import StyleInspectorTab from "./right-sidebar/style-inspector-tab";
import ContentInspectorTab from "./right-sidebar/content-inspector-tab";
import type { ResponsiveDevice } from "@/lib/responsive";
import sidebarStyles from "@/components/sidebar.module.css";

const ALL_FONTS_STYLESHEET =
  "https://fonts.googleapis.com/css2?family=Inter&family=Roboto&family=Open+Sans&family=Montserrat&family=Lato&family=Poppins&family=Oswald&family=Raleway&family=Nunito&family=Georgia&family=Playfair+Display&family=Lora&family=Merriweather&family=PT+Sans&family=Rubik&family=Ubuntu&family=Outfit&family=Syne&family=Cormorant+Garamond&family=Cabin&family=Archivo&family=Roboto+Mono&family=Source+Code+Pro&family=Courier+Prime&family=Space+Grotesk&display=swap";

interface RightSidebarProps {
  activeDevice: ResponsiveDevice;
  canvasDevice: ResponsiveDevice;
  selectedElement: CanvasElement | null;
  onEditText: (element: CanvasElement) => void;
  onUpdateElement?: (id: string, updates: Partial<CanvasElement>) => void;
  pageSettings?: PageSettings;
  onUpdatePageSettings?: (updates: Partial<PageSettings>) => void;
  onStartBlank?: () => void;
  onDeselect?: () => void;
}

export default function RightSidebar({
  activeDevice,
  canvasDevice,
  selectedElement,
  onEditText,
  onUpdateElement = () => {},
  pageSettings = {
    seoTitle: "Alex Mercer Portfolio",
    seoDescription: "Designer and maker. Here’s a little of what I do.",
    customJs: "",
    faviconUrl: "",
    themePalette: {
      iceBlue: "#d4f0fc",
      skyBlue: "#89d6fb",
      cyanActive: "#02a9f7",
      deepTeal: "#02577a",
      darkSlate: "#01303f",
    },
    backgroundColor: "#ffffff",
    textColor: "#01303f",
    fontFamily: "Inter",
    widthMode: "boxed-md",
    padding: "space-lg",
    gap: "space-lg",
  },
  onUpdatePageSettings = () => {},
  onDeselect,
  onStartBlank,
}: RightSidebarProps) {
  const blockType = selectedElement ? getBlockLabel(selectedElement.type) : null;

  return (
    <aside
      aria-label={selectedElement ? "Block settings" : "Page settings"}
      className="builder-ui z-(--layer-chrome) flex h-full min-h-0 w-sidebar-w max-w-full shrink-0 flex-col overflow-hidden border-l border-panel-border bg-panel"
    >
      {selectedElement && <link rel="stylesheet" href={ALL_FONTS_STYLESHEET} />}
      <div className={`${sidebarStyles.header} ${sidebarStyles.inspectorHeader}`}>
        {selectedElement && onDeselect && (
          <button type="button" onClick={onDeselect}
            className="-ml-1 flex min-h-7 cursor-pointer items-center gap-1 rounded-md px-1 text-xs font-medium text-text-muted hover:bg-accent-soft hover:text-accent-primary"
          >
            <DirectionArrow direction="left" />
            Page settings
          </button>
        )}
        <div className="flex min-w-0 items-center gap-2">
          {selectedElement ? (
            <BlockIcon className="builder-ui-icon size-4 shrink-0 text-accent-primary" />
          ) : <PageFrameIcon />}
          <h2 className={`${sidebarStyles.title} line-clamp-2`}>
            {selectedElement?.name || blockType || "Page settings"}
          </h2>
        </div>
        {selectedElement && <ContentInspectorTab onEditText={() => onEditText(selectedElement)} />}
      </div>
      {selectedElement ? (
        <StyleInspectorTab
          activeDevice={activeDevice}
          canvasDevice={canvasDevice}
          selectedElement={selectedElement}
          onUpdateElement={onUpdateElement}
          pageSettings={pageSettings}
        />
      ) : (
        <PageSettingsTab
          pageSettings={pageSettings}
          onUpdatePageSettings={onUpdatePageSettings}
          onStartBlank={onStartBlank}
        />
      )}
    </aside>
  );
}
