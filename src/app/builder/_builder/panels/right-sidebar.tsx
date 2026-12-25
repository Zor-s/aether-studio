"use client";

import React from "react";
import { getBlockLabel } from "../state/builder-labels";
import { fontStylesheet } from "@/lib/style-scope";
import { GOOGLE_FONTS_LIST, type CanvasElement, type PageSettings } from "@/types/builder";
import BlockIcon from "@/components/icons/block-icon";
import DirectionArrow from "@/components/icons/direction-arrow";
import PageFrameIcon from "@/components/icons/page-frame-icon";
import BlockSettingsPanel from "./right-sidebar/block-settings-panel";
import PageSettingsTab from "./right-sidebar/page-settings-tab";
import StyleInspectorTab from "./right-sidebar/style-inspector-tab";
import ContentInspectorTab from "./right-sidebar/content-inspector-tab";
import { ButtonInspector, ContainerInspector } from "./right-sidebar/block-inspectors";
import ImageInspector from "./right-sidebar/image-inspector";
import { isUrlImage } from "@/lib/image-block";
import sidebarStyles from "@/components/sidebar.module.css";

const ALL_FONTS_STYLESHEET = fontStylesheet(GOOGLE_FONTS_LIST, true);

interface RightSidebarProps {
  elements?: CanvasElement[];
  selectedElement: CanvasElement | null;
  onEditText: (element: CanvasElement) => void;
  onUpdateElement?: (id: string, updates: Partial<CanvasElement>) => void;
  pageSettings: PageSettings;
  onUpdatePageSettings?: (updates: Partial<PageSettings>) => void;
  onStartBlank?: () => void;
  onDeselect?: () => void;
}

export default function RightSidebar({
  elements = [], selectedElement,
  onEditText,
  onUpdateElement = () => {},
  pageSettings,
  onUpdatePageSettings = () => {},
  onDeselect,
  onStartBlank,
}: RightSidebarProps) {
  const blockType = selectedElement ? getBlockLabel(selectedElement.type) : null;
  const Inspector = selectedElement?.type === "button" ? ButtonInspector
    : selectedElement?.type === "container" ? ContainerInspector
    : selectedElement && isUrlImage(selectedElement) ? ImageInspector : StyleInspectorTab;

  return (
    <aside
      aria-label={selectedElement ? "Block settings" : "Page settings"}
      className="builder-ui z-(--layer-chrome) flex h-full min-h-0 w-sidebar-w max-w-full shrink-0 flex-col overflow-hidden border-l border-panel-border bg-background"
    >
      {selectedElement && <link rel="stylesheet" href={ALL_FONTS_STYLESHEET} />}
      <div className={`${sidebarStyles.header} ${sidebarStyles.inspectorHeader}`}>
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent-primary">
          {selectedElement ? <BlockIcon type={selectedElement.type} size={20} /> : <PageFrameIcon />}
        </span>
        <h2 className={`${sidebarStyles.title} line-clamp-2 flex-1`} title={selectedElement?.name}>
          {selectedElement?.name || blockType || "Page settings"}
        </h2>
        {selectedElement?.type === "paragraph" && <ContentInspectorTab onEditText={() => onEditText(selectedElement)} />}
        {selectedElement && onDeselect && (
          <button type="button" onClick={onDeselect}
            className="flex min-h-9 shrink-0 items-center gap-1 rounded-md px-1 text-xs font-medium text-text-muted hover:bg-accent-soft hover:text-accent-primary"
          >
            <DirectionArrow direction="left" />
            Page settings
          </button>
        )}
      </div>
      {selectedElement ? (
        <BlockSettingsPanel
          key={selectedElement.id}
          element={selectedElement}
          elements={elements}
          onUpdate={onUpdateElement}
          pageSettings={pageSettings}
        >
          <Inspector />
        </BlockSettingsPanel>
      ) : (
        <PageSettingsTab
          elements={elements}
          pageSettings={pageSettings}
          onUpdatePageSettings={onUpdatePageSettings}
          onStartBlank={onStartBlank}
        />
      )}
    </aside>
  );
}
