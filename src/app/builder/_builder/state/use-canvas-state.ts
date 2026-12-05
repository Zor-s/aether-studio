import type { CanvasDropPlacement } from "./drag-utils";
import { useState, useEffect, useCallback, useMemo, useReducer } from "react";
import { CanvasElement, PageSettings } from "@/types/builder";
import { INITIAL_ELEMENTS, createTextElement } from "./element-factory";
import { createElementId, getDuplicateElementId } from "./element-id";
import { createEditorHistory, editorHistoryReducer, type EditorAction } from "./editor-history";

export function useCanvasState(initialSettings: PageSettings) {
  const [activeDevice, setActiveDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [previewMode, setPreviewMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeMobileDrawerTab, setActiveMobileDrawerTab] = useState<"blocks" | "styles">("blocks");
  const [editor, dispatch] = useReducer(editorHistoryReducer, { elements: INITIAL_ELEMENTS, settings: initialSettings }, createEditorHistory);
  const current = editor.entries[editor.index];
  const selectedElement = current.elements.find(el => el.id === editor.selectedId) ?? null;
  const history = useMemo(() => editor.entries.map(entry => entry.elements), [editor.entries]);

  const setSelectedElement = useCallback((element: CanvasElement | null) => dispatch({ type: "select", id: element?.id ?? null }), []);
  const restoreHistory = useCallback((history: import("./editor-history").EditorHistory) => dispatch({ type: "restore-history", history }), []);
  const initializeHistory = useCallback((elements: CanvasElement[], settings?: PageSettings) => dispatch({ type: "restore", elements, settings }), []);
  const setCanvasElements = useCallback((elements: CanvasElement[]) => dispatch({ type: "restore", elements }), []);
  const setPageSettings = useCallback((settings: PageSettings) => dispatch({ type: "restore", settings }), []);
  const handleUpdatePageSettings = useCallback((updates: Partial<PageSettings>) => dispatch({ type: "settings", updates, time: Date.now() }), []);
  const handleStartBlank = useCallback(() => dispatch({ type: "start-blank", settings: { ...initialSettings, seoTitle: "Untitled page", seoDescription: "", faviconUrl: "", customJs: "" } }), [initialSettings]);
  const handleUndo = useCallback(() => dispatch({ type: "undo" }), []);
  const handleRedo = useCallback(() => dispatch({ type: "redo" }), []);
  const handleJumpToHistoryStep = useCallback((index: number) => dispatch({ type: "jump", index }), []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (event.defaultPrevented || event.isComposing || !(target instanceof HTMLElement)
        || target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false']), [role='textbox']")) return;
      if (event.key === "Escape") { dispatch({ type: "select", id: null }); return; }
      if (event.altKey || !(event.metaKey || event.ctrlKey)) return;
      const key = event.key.toLowerCase();
      if (key === "z" || key === "y") {
        event.preventDefault();
        dispatch({ type: key === "y" || event.shiftKey ? "redo" : "undo" });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSelectElement = useCallback((element: CanvasElement) => {
    dispatch({ type: "select", id: element.id });
    if (window.innerWidth < 1024) { setActiveMobileDrawerTab("styles"); setSidebarOpen(true); }
  }, []);
  const handleUpdateElement = useCallback((id: string, updates: Partial<CanvasElement>) => dispatch({ type: "update", id, updates, time: Date.now() }), []);
  const handleEditText = useCallback((edit: Omit<Extract<EditorAction, { type: "edit-text" }>, "type">) =>
    dispatch({ type: "edit-text", ...edit }), []);
  const handleAddText = useCallback(() => {
    dispatch({ type: "add-text", element: createTextElement() });
  }, []);
  const handleDeleteElement = useCallback((id: string) => dispatch({ type: "delete", id }), []);
  const handleRenameElement = useCallback((id: string, name: string) => dispatch({ type: "rename", id, name }), []);
  const handleDuplicateElement = useCallback((id: string) => {
    const idSeed = createElementId();
    dispatch({ type: "duplicate", id, idSeed });
    return getDuplicateElementId(idSeed, 0);
  }, []);
  const handleMoveElement = useCallback((id: string, direction: "up" | "down") => dispatch({ type: "move", id, direction }), []);
  const handleReorderElements = useCallback((sourceId: string, targetId: string, placement?: CanvasDropPlacement) => dispatch({ type: "reorder", sourceId, targetId, placement }), []);

  return {
    activeDevice, setActiveDevice, selectedElement, setSelectedElement,
    previewMode, setPreviewMode, sidebarOpen, setSidebarOpen,
    activeMobileDrawerTab, setActiveMobileDrawerTab,
    canvasElements: current.elements, setCanvasElements,
    pageSettings: current.settings, setPageSettings, handleUpdatePageSettings,
    editorHistory: editor, restoreHistory, history, historyIndex: editor.index, historyStartLabel: editor.startLabel, initializeHistory, handleStartBlank,
    handleUndo, handleRedo, handleJumpToHistoryStep, handleSelectElement, handleUpdateElement,
    handleAddText, handleEditText, handleDeleteElement, handleRenameElement, handleDuplicateElement,
    handleMoveElement, handleReorderElements,
  };
}
