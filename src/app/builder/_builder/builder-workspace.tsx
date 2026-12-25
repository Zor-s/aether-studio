"use client";

import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { UNTITLED_PAGE } from "@/lib/styles/effective-settings";
import PageFrameIcon from "@/components/icons/page-frame-icon";
import sidebarStyles from "@/components/sidebar.module.css";
import { useTheme } from "@/components/theme-provider";
import type { CanvasElement, TextContent } from "@/types/builder";
import { CanvasDragProvider } from "./canvas/use-canvas-drag";
import WorkspaceCanvas from "./canvas/workspace-canvas";
import DashboardNavbar from "./panels/dashboard-navbar";
import LeftSidebar from "./panels/left-sidebar";
import { InspectorLayoutContext, useInspectorLayout } from "./panels/right-sidebar/use-inspector-layout";
import RightSidebar from "./panels/right-sidebar";
import { useSyncState } from "./persistence/use-sync-state";
import { INITIAL_PAGE_SETTINGS } from "./state/initial-page-settings";
import type { BuilderBlockType } from "./state/element-factory";
import { useCanvasState } from "./state/use-canvas-state";
import { valuesEqual } from "./state/value-equality";
import Header from "./toolbar/header";
import ToastContainer from "./toolbar/toast";
import { useToast } from "./toolbar/use-toast";

export default function BuilderWorkspace() {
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
    selectedElement,
    setSelectedElement,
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
    handleAddBlock,
    handleEditText,
    handleDeleteElement,
    handleRenameElement,
    handleDuplicateElement,
    handleMoveElement,
    handleReorderElements,
  } = useCanvasState(INITIAL_PAGE_SETTINGS);

  const selectedId = selectedElement?.id;
  const inspectorLayout = useInspectorLayout(workspaceRef, selectedElement, canvasElements, pageSettings);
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

  const closeTools = useCallback(() => setSidebarOpen(false), [setSidebarOpen]);
  const addBlock = (type: BuilderBlockType, parentId?: string) => {
    handleAddBlock(type, parentId);
    if (window.innerWidth >= 1024) return;
    if (type !== "paragraph") {
      setActiveMobileDrawerTab("styles");
      setSidebarOpen(true);
    } else {
      closeTools();
    }
  };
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

  const pageTitle = pageSettings.seoTitle?.trim() || UNTITLED_PAGE;

  return (
    <div ref={workspaceRef} data-builder-cursors className="flex h-dvh flex-col overflow-hidden bg-background text-foreground transition-colors duration-200">
      {/* Visual Workspace Top Header */}
      <Header
        theme={theme}
        onThemeToggle={handleThemeToggle}
        toolsOpen={sidebarOpen}
        onUndo={handleUndo}
        onRedo={handleRedo}
        undoDisabled={historyIndex === 0}
        redoDisabled={historyIndex === history.length - 1}
        onMenuToggle={() => setSidebarOpen(true)}
        historyStartLabel={historyStartLabel}
        historyIndex={historyIndex}
        historyLength={history.length}
        historyList={history}
        onJumpToHistoryStep={handleJumpToHistoryStep}
      />

      <div className="flex flex-row flex-1 overflow-hidden relative">
        <InspectorLayoutContext value={inspectorLayout}>
        {/* Left Component Registry Sidebar (Hidden on mobile/tablet viewports) */}
        <div className="hidden lg:flex">
          <LeftSidebar onReorder={handleReorderElements}
            onAddBlock={addBlock}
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

        <div className="m-2 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-panel-border bg-panel lg:m-4">
          <div className="builder-ui flex h-10 lg:h-10.5 shrink-0 items-center gap-2 border-b border-panel-border px-3 sm:px-4">
            <PageFrameIcon />
            <h1 className="truncate text-sm font-semibold" title={pageTitle}>{pageTitle}</h1>
          </div>
          <div className="flex min-h-0 flex-1">
            <CanvasDragProvider elements={canvasElements} onReorder={handleReorderElements}>
              <WorkspaceCanvas
                onAddBlock={addBlock}
                canvasTextEdit={canvasTextEdit}
                onEditText={startTextEdit}
                onTextInput={(id, draft) => {
                  if (textEdit.current?.id === id) textEdit.current.draft = draft;
                }}
                onFinishTextEdit={(id, save) => {
                  if (textEdit.current?.id === id) finishTextEdit(save);
                }}
                selectedElementId={selectedElement?.id || null}
                setSelectedElementId={(id) => {
                  const el = canvasElements.find((item) => item.id === id);
                  setSelectedElement(el || null);
                }}
                canvasElements={canvasElements}
                onSelectElement={handleSelectElement}
                onDeleteElement={handleDeleteElement}
                onDuplicateElement={id => duplicateBlock(id, true)}
                onMoveElement={handleMoveElement}
                pageSettings={pageSettings}
              />
            </CanvasDragProvider>

            <div className="hidden lg:flex">
              <RightSidebar elements={canvasElements}
                onStartBlank={handleStartBlank}
                selectedElement={selectedElement}
                onUpdateElement={handleUpdateElement}
                onEditText={startTextEdit}
                pageSettings={pageSettings}
                onUpdatePageSettings={handleUpdatePageSettings}
                onDeselect={() => setSelectedElement(null)}
              />
            </div>
          </div>
        </div>

        {/* Mobile Slide-out sidebar drawer (LeftSidebar and RightSidebar combined) */}
        <DashboardNavbar isOpen={sidebarOpen} onClose={closeTools} shouldRestoreFocus={shouldRestoreToolsFocus}>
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
                <LeftSidebar onReorder={handleReorderElements}
                  onAddBlock={addBlock}
                  canvasElements={canvasElements}
                  selectedElementId={selectedElement?.id || null}
                  onSelectElement={(id) => {
                    const element = canvasElements.find((item) => item.id === id);
                    if (element) setSelectedElement(element);
                  }}
                  onRenameElement={handleRenameElement}
                  onDuplicateElement={duplicateBlock}
                  onMoveElement={handleMoveElement}
                  onDeleteElement={handleDeleteElement}
                />
              </div>
            ) : (
              <div className="flex-1 flex flex-col overflow-hidden [&>aside]:border-l-0 [&>aside]:w-full">
                <RightSidebar elements={canvasElements}
                  onStartBlank={handleStartBlank}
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
        </InspectorLayoutContext>
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}
