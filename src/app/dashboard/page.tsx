"use client";

import React, { useCallback, useRef, useState } from "react";
import { CanvasDragProvider } from "@/hooks/use-canvas-drag";
import type { ResponsiveDevice } from "@/lib/responsive";
import { downloadPage } from "@/lib/download-page";
import { useTheme } from "@/components/theme-provider";
import PageFrameIcon from "@/components/icons/page-frame-icon";
import sidebarStyles from "@/components/builder/sidebar.module.css";
import {
  Header,
  LeftSidebar,
  RightSidebar,
  WorkspaceCanvas,
  DashboardNavbar,
  ToastContainer,
} from "@/components/builder";
import { useToast } from "@/hooks/use-toast";
import { useCanvasState } from "@/hooks/use-canvas-state";
import { usePublishState } from "@/hooks/use-publish-state";
import { useSyncState } from "@/hooks/use-sync-state";
import { PublishModal } from "./_components/publish-modal";

import { CanvasElement, PageSettings } from "@/types/builder";

const INITIAL_PAGE_SETTINGS: PageSettings = {
    seoTitle: "Alex Mercer Portfolio",
    seoDescription: "Designer and maker. Here’s a little of what I do.",
    customJs: "",
    faviconUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=80&auto=format&fit=crop",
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
    padding: "all space-lg",
    gap: "space-lg",
};

export default function DashboardPage() {
  const [responsiveDevice, setResponsiveDevice] = useState<ResponsiveDevice>("desktop");
  const [canvasTextEdit, setCanvasTextEdit] = useState<{ id: string; caret?: number } | null>(null);
  const textEdit = useRef<{ id: string; original: string; content: string } | null>(null);
  const { toasts, showToast, removeToast } = useToast();
  const { theme, toggleTheme: handleThemeToggle } = useTheme();

  const {
    pageSettings,
    setPageSettings,
    handleUpdatePageSettings,
    activeDevice,
    setActiveDevice,
    selectedElement,
    setSelectedElement,
    previewMode,
    setPreviewMode,
    sidebarOpen,
    setSidebarOpen,
    activeMobileDrawerTab,
    setActiveMobileDrawerTab,
    canvasElements,
    setCanvasElements,
    history,
    historyIndex,
    editorHistory,
    restoreHistory,
    historyStartLabel,
    handleStartBlank,
    initializeHistory,
    handleUndo,
    handleRedo,
    handleJumpToHistoryStep,
    handleSelectElement,
    handleUpdateElement,
    handleAddText,
    handleEditText,
    handleDeleteElement,
    handleRenameElement,
    handleDuplicateElement,
    handleMoveElement,
    handleReorderElements,
  } = useCanvasState(INITIAL_PAGE_SETTINGS);

  // Sync state across storage & BroadcastChannel
  useSyncState({
    editorHistory,
    restoreHistory,
    canvasElements,
    setCanvasElements,
    initializeHistory,
    pageSettings,
    setPageSettings,
    showToast,
  });

  const {
    isPublishing,
    publishStep,
    closeExport,
    compiledHtml,
    handlePublish,
  } = usePublishState(showToast);

  const closeTools = useCallback(() => setSidebarOpen(false), [setSidebarOpen]);
  const shouldRestoreToolsFocus = useCallback(() => !textEdit.current, []);
  const finishTextEdit = (save: boolean) => {
    const edit = textEdit.current;
    if (!edit) return null;
    textEdit.current = null;
    setCanvasTextEdit(null);
    if (!save || edit.original === edit.content) return null;
    handleEditText(edit.id, edit.original, edit.content);
    return edit;
  };

  const startTextEdit = (element: CanvasElement, caret?: number) => {
    if (textEdit.current?.id === element.id) return;
    finishTextEdit(true);
    textEdit.current = { id: element.id, original: element.content, content: element.content };
    setSelectedElement(element);
    closeTools();
    setCanvasTextEdit({ id: element.id, caret });
  };

  const pageTitle = pageSettings.seoTitle?.trim() || "Untitled page";

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground transition-colors duration-200">
      {/* Visual Workspace Top Header */}
      <Header
        theme={theme}
        onThemeToggle={handleThemeToggle}
        activeDevice={activeDevice}
        setActiveDevice={setActiveDevice}
        previewMode={previewMode}
        pageTitle={pageTitle}
        toolsOpen={!previewMode && sidebarOpen}
        setPreviewMode={(mode) => {
          finishTextEdit(true);
          closeTools();
          setPreviewMode(mode);
        }}
        onUndo={handleUndo}
        onRedo={handleRedo}
        undoDisabled={historyIndex === 0}
        redoDisabled={historyIndex === history.length - 1}
        onPublish={() => {
          const edit = finishTextEdit(true);
          const elements = edit ? canvasElements.map(element => element.id === edit.id && element.content === edit.original
            ? { ...element, content: edit.content }
            : element) : canvasElements;
          handlePublish(elements, pageSettings);
        }}
        onMenuToggle={() => setSidebarOpen(true)}
        historyStartLabel={historyStartLabel}
        historyIndex={historyIndex}
        historyLength={history.length}
        historyList={history}
        onJumpToHistoryStep={handleJumpToHistoryStep}
      />

      {/* Editor Body Wrapper */}
      <div className="flex flex-row flex-1 overflow-hidden relative">
        {/* Left Component Registry Sidebar (Hidden on mobile/tablet viewports) */}
        {!previewMode && (
          <div className="hidden lg:flex">
            <LeftSidebar
              onAddText={handleAddText}
              canvasElements={canvasElements}
              selectedElementId={selectedElement?.id || null}
              onSelectElement={(id) => {
                const element = canvasElements.find((item) => item.id === id);
                if (element) handleSelectElement(element);
              }}
              onRenameElement={handleRenameElement}
              onDuplicateElement={handleDuplicateElement}
              onMoveElement={handleMoveElement}
              onDeleteElement={handleDeleteElement}
            />
          </div>
        )}

        <div className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden ${previewMode ? "" : "m-2 rounded-2xl border border-panel-border bg-panel lg:m-4"}`}>
          {!previewMode && (
            <div className="builder-ui flex h-10 lg:h-10.5 shrink-0 items-center gap-2 border-b border-panel-border px-3 sm:px-4">
              <PageFrameIcon />
              <h1 className="truncate text-sm font-semibold" title={pageTitle}>{pageTitle}</h1>
            </div>
          )}
          <div className="flex min-h-0 flex-1">
            <CanvasDragProvider layoutScope={activeDevice} elements={canvasElements} onReorder={handleReorderElements} disabled={previewMode}>
              <WorkspaceCanvas
                onAddText={handleAddText}
                canvasTextEdit={canvasTextEdit}
                onEditText={startTextEdit}
                onTextInput={(id, content) => {
                  if (textEdit.current?.id === id) textEdit.current.content = content;
                }}
                onFinishTextEdit={(id, save) => {
                  if (textEdit.current?.id === id) finishTextEdit(save);
                }}
                onResponsiveDeviceChange={setResponsiveDevice}
                activeDevice={activeDevice}
                selectedElementId={selectedElement?.id || null}
                setSelectedElementId={(id) => {
                  const el = canvasElements.find((item) => item.id === id);
                  setSelectedElement(el || null);
                }}
                previewMode={previewMode}
                canvasElements={canvasElements}
                onSelectElement={handleSelectElement}
                onDeleteElement={handleDeleteElement}
                onDuplicateElement={handleDuplicateElement}
                onMoveElement={handleMoveElement}
                pageSettings={pageSettings}
              />
            </CanvasDragProvider>

            {!previewMode && (
              <div className="hidden lg:flex">
                <RightSidebar
                  onStartBlank={handleStartBlank}
                  activeDevice={activeDevice}
                  canvasDevice={responsiveDevice}
                  selectedElement={selectedElement}
                  onUpdateElement={handleUpdateElement}
                  onEditText={startTextEdit}
                  pageSettings={pageSettings}
                  onUpdatePageSettings={handleUpdatePageSettings}
                  onDeselect={() => setSelectedElement(null)}
                />
              </div>
            )}
          </div>
        </div>

        {/* Mobile Slide-out sidebar drawer (LeftSidebar and RightSidebar combined) */}
        <DashboardNavbar isOpen={!previewMode && sidebarOpen} onClose={closeTools} shouldRestoreFocus={shouldRestoreToolsFocus}>
          <div role="group" aria-label="Editing tools sections" className={`${sidebarStyles.switcher} mx-4 mb-2 mt-3 shrink-0 grid-cols-2`}>
            <button
              type="button"
              aria-pressed={activeMobileDrawerTab === "blocks"}
              onClick={() => setActiveMobileDrawerTab("blocks")}
              className={sidebarStyles.switchButton}
            >
              Build
            </button>
            <button
              type="button"
              aria-pressed={activeMobileDrawerTab === "styles"}
              onClick={() => setActiveMobileDrawerTab("styles")}
              className={sidebarStyles.switchButton}
            >
              Edit
            </button>
          </div>

          {/* Drawer Panel Container */}
          <div className="flex-1 overflow-hidden flex flex-col bg-panel">
            {activeMobileDrawerTab === "blocks" ? (
              <div className="flex-1 flex flex-col overflow-hidden [&>aside]:border-r-0 [&>aside]:w-full">
                <LeftSidebar
                  onAddText={() => {
                    handleAddText();
                    setSidebarOpen(false); // Auto close drawer on insert
                  }}
                  canvasElements={canvasElements}
                  selectedElementId={selectedElement?.id || null}
                  onSelectElement={(id) => {
                    const element = canvasElements.find((item) => item.id === id);
                    if (element) handleSelectElement(element);
                  }}
                  onRenameElement={handleRenameElement}
                  onDuplicateElement={handleDuplicateElement}
                  onMoveElement={handleMoveElement}
                  onDeleteElement={handleDeleteElement}
                />
              </div>
            ) : (
              <div className="flex-1 flex flex-col overflow-hidden [&>aside]:border-l-0 [&>aside]:w-full">
                <RightSidebar
                  onStartBlank={handleStartBlank}
                  activeDevice={activeDevice}
                  canvasDevice={responsiveDevice}
                  selectedElement={selectedElement}
                  onUpdateElement={handleUpdateElement}
                  onEditText={startTextEdit}
                  pageSettings={pageSettings}
                  onUpdatePageSettings={handleUpdatePageSettings}
                  onDeselect={() => setSelectedElement(null)}
                />
              </div>
            )}
          </div>
        </DashboardNavbar>
      </div>

      {/* Publishing Modal Overlay */}
      {isPublishing && (
        <PublishModal
          publishStep={publishStep}
          onDownload={() => downloadPage(compiledHtml, pageSettings.seoTitle)}
          onClose={closeExport}
        />
      )}

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}
