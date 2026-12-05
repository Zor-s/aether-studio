"use client";

import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import PageFrameIcon from "@/components/icons/page-frame-icon";
import sidebarStyles from "@/components/sidebar.module.css";
import { useTheme } from "@/components/theme-provider";
import type { ResponsiveDevice } from "@/lib/responsive";
import type { CanvasElement, TextContent } from "@/types/builder";
import { CanvasDragProvider } from "./canvas/use-canvas-drag";
import WorkspaceCanvas from "./canvas/workspace-canvas";
import { downloadPage } from "./export/download-page";
import { PublishModal } from "./export/publish-modal";
import { usePublishState } from "./export/use-publish-state";
import DashboardNavbar from "./panels/dashboard-navbar";
import LeftSidebar from "./panels/left-sidebar";
import RightSidebar from "./panels/right-sidebar";
import { useSyncState } from "./persistence/use-sync-state";
import { INITIAL_PAGE_SETTINGS } from "./state/initial-page-settings";
import { useCanvasState } from "./state/use-canvas-state";
import { valuesEqual } from "./state/value-equality";
import Header from "./toolbar/header";
import ToastContainer from "./toolbar/toast";
import { useToast } from "./toolbar/use-toast";

export default function BuilderWorkspace() {
  const [responsiveDevice, setResponsiveDevice] = useState<ResponsiveDevice>("desktop");
  const [canvasTextEdit, setCanvasTextEdit] = useState<{ id: string; caret?: number } | null>(null);
  const textEdit = useRef<{ id: string; original: TextContent; draft: TextContent } | null>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const pendingDuplicate = useRef<{ id: string; focusCanvas: boolean } | null>(null);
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

  const selectedId = selectedElement?.id;
  useLayoutEffect(() => {
    const duplicate = pendingDuplicate.current;
    pendingDuplicate.current = null;
    if (!duplicate || duplicate.id !== selectedId) return;
    const copy = workspaceRef.current?.querySelector<HTMLElement>("[data-canvas-selected]");
    if (copy?.dataset.canvasBlockId !== duplicate.id) return;
    copy.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (duplicate.focusCanvas) copy.focus({ preventScroll: true });
  }, [selectedId]);

  const duplicateBlock = (id: string, focusCanvas = false) => {
    pendingDuplicate.current = { id: handleDuplicateElement(id), focusCanvas };
  };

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
    if (!save || valuesEqual(edit.original, edit.draft)) return null;
    handleEditText({
      id: edit.id,
      original: edit.original.content,
      originalMarks: edit.original.textMarks,
      ...edit.draft,
    });
    return edit;
  };

  const startTextEdit = (element: CanvasElement, caret?: number) => {
    if (textEdit.current?.id === element.id) return;
    finishTextEdit(true);
    const original = { content: element.content, textMarks: element.textMarks };
    textEdit.current = { id: element.id, original, draft: original };
    setSelectedElement(element);
    closeTools();
    setCanvasTextEdit({ id: element.id, caret });
  };

  const pageTitle = pageSettings.seoTitle?.trim() || "Untitled page";

  return (
    <div ref={workspaceRef} data-builder-cursors className="flex h-dvh flex-col overflow-hidden bg-background text-foreground transition-colors duration-200">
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
          const elements = edit ? canvasElements.map(element => element.id === edit.id && element.content === edit.original.content &&
            valuesEqual(element.textMarks, edit.original.textMarks)
            ? { ...element, ...edit.draft }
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
              onDuplicateElement={duplicateBlock}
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
                onTextInput={(id, draft) => {
                  if (textEdit.current?.id === id) textEdit.current.draft = draft;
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
                onDuplicateElement={id => duplicateBlock(id, true)}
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
                  onDuplicateElement={duplicateBlock}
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
