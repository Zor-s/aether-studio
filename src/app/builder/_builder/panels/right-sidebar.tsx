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
import ImageInspector from "./right-sidebar/image-inspector";
import { isUrlImage } from "@/lib/image-block";
import sidebarStyles from "@/components/sidebar.module.css";

const ALL_FONTS_STYLESHEET =
  "https://fonts.googleapis.com/css2?family=Inter&family=Roboto&family=Open+Sans&family=Montserrat&family=Lato&family=Poppins&family=Oswald&family=Raleway&family=Nunito&family=Georgia&family=Playfair+Display&family=Lora&family=Merriweather&family=PT+Sans&family=Rubik&family=Ubuntu&family=Outfit&family=Syne&family=Cormorant+Garamond&family=Cabin&family=Archivo&family=Roboto+Mono&family=Source+Code+Pro&family=Courier+Prime&family=Space+Grotesk&display=swap";

interface RightSidebarProps {
  selectedElement: CanvasElement | null;
  onEditText: (element: CanvasElement) => void;
  onUpdateElement?: (id: string, updates: Partial<CanvasElement>) => void;
  pageSettings: PageSettings;
  onUpdatePageSettings?: (updates: Partial<PageSettings>) => void;
  onStartBlank?: () => void;
  onDeselect?: () => void;
}

export default function RightSidebar({
  selectedElement,
  onEditText,
  onUpdateElement = () => {},
  pageSettings,
  onUpdatePageSettings = () => {},
  onDeselect,
  onStartBlank,
}: RightSidebarProps) {
  const blockType = selectedElement ? getBlockLabel(selectedElement.type) : null;
  const imageSelected = selectedElement && isUrlImage(selectedElement);

  return (
    <aside
      aria-label={selectedElement ? "Block settings" : "Page settings"}
      className="builder-ui z-(--layer-chrome) flex h-full min-h-0 w-sidebar-w max-w-full shrink-0 flex-col overflow-hidden border-l border-panel-border bg-panel"
    >
      {selectedElement && !imageSelected && <link rel="stylesheet" href={ALL_FONTS_STYLESHEET} />}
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
            <BlockIcon type={selectedElement.type} className="builder-ui-icon size-4 shrink-0 text-accent-primary" />
          ) : <PageFrameIcon />}
          <h2 className={`${sidebarStyles.title} line-clamp-2`}>
            {selectedElement?.name || blockType || "Page settings"}
          </h2>
        </div>
        {selectedElement && !imageSelected && <ContentInspectorTab onEditText={() => onEditText(selectedElement)} />}
      </div>
      {selectedElement ? (
        imageSelected ? (
          <ImageInspector
            key={selectedElement.id}
            element={selectedElement}
            onUpdate={onUpdateElement}
            pageSettings={pageSettings}
          />
        ) : (
        <StyleInspectorTab
          selectedElement={selectedElement}
          onUpdateElement={onUpdateElement}
          pageSettings={pageSettings}
        />
        )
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
