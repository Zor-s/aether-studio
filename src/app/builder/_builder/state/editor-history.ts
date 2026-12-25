import { dropCanvasBlock, type CanvasDropPlacement, type FreePosition } from "./drag-utils";
import { initializeFreeLayout } from "./free-layout";
import { isUrlImage } from "@/lib/image-block";
import { isBuilderBlock, TEXT_BLOCK_TYPE } from "./element-factory";
import { valuesEqual } from "./value-equality";
import type { CanvasElement, PageSettings, TextMark } from "@/types/builder";
import { deleteElementTree, duplicateElementTree, moveElementTree } from "./tree-utils";

export const PERSISTED_HISTORY_LIMIT = 10;
export const EDIT_GROUP_MS = 750;
export interface EditorSnapshot { elements: CanvasElement[]; settings: PageSettings }
export interface EditorHistory {
  startLabel: string;
  entries: EditorSnapshot[];
  index: number;
  selectedId: string | null;
  group: { key: string; time: number } | null;
}
export type EditorAction =
  | { type: "update"; id: string; updates: Partial<CanvasElement>; time: number }
  | { type: "edit-text"; id: string; original: string; content: string; originalMarks?: TextMark[]; textMarks?: TextMark[] }
  | { type: "start-blank"; settings: PageSettings }
  | { type: "settings"; updates: Partial<PageSettings>; time: number }
  | { type: "add-block"; element: CanvasElement; parentId?: string }
  | { type: "delete"; id: string }
  | { type: "duplicate"; id: string; idSeed: string }
  | { type: "rename"; id: string; name: string }
  | { type: "move"; id: string; direction: "up" | "down" }
  | { type: "reorder"; sourceId: string; targetId: string; placement?: CanvasDropPlacement; position?: FreePosition }
  | { type: "undo" | "redo" }
  | { type: "jump"; index: number }
  | { type: "select"; id: string | null }
  | { type: "restore-history"; history: EditorHistory }
  | { type: "restore"; elements?: CanvasElement[]; settings?: PageSettings };

export function createEditorHistory(snapshot: EditorSnapshot, startLabel = snapshot.elements.length ? "Starting page" : "Blank page"): EditorHistory {
  return { startLabel, entries: [snapshot], index: 0, selectedId: null, group: null };
}


function changedFields(before: object, patch: object, prefix = ""): string[] {
  const original = before as Record<string, unknown>;
  return Object.entries(patch).flatMap(([key, value]) => {
    if (valuesEqual(original[key], value)) return [];
    const path = `${prefix}${key}`;
    if (["styles", "themePalette", "captionTypography"].includes(key)) {
      const old = original[key] && typeof original[key] === "object" ? original[key] as object : {};
      // A style object replaces its prior value, including removed overrides.
      const complete = { ...Object.fromEntries(Object.keys(old).map(k => [k, undefined])), ...value };
      return changedFields(old, complete, `${path}.`);
    }
    return [path];
  });
}

function groupingKey(prefix: string, fields: string[]): string | undefined {
  const field = fields[0];
  if (fields.length !== 1) return;
  return /^(content|src|alt|caption|link|seoTitle|styles\.backgroundImage)$/.test(field)
    || /(?:^|\.)(?:color|\w*Color)$/.test(field) || field.startsWith("themePalette.") ? `${prefix}:${field}` : undefined;
}

function commit(state: EditorHistory, snapshot: EditorSnapshot, selectedId = state.selectedId, key?: string, time = 0): EditorHistory {
  const current = state.entries[state.index];
  if (snapshot.elements === current.elements && snapshot.settings === current.settings) return state;
  const canGroup = key && state.group?.key === key && time >= state.group.time && time - state.group.time <= EDIT_GROUP_MS && state.index === state.entries.length - 1;
  const entries = canGroup
    ? [...state.entries.slice(0, -1), snapshot]
    : [...state.entries.slice(0, state.index + 1), snapshot];
  return {
    startLabel: state.startLabel,
    entries, index: entries.length - 1,
    selectedId: snapshot.elements.some(el => el.id === selectedId) ? selectedId : null,
    group: key ? { key, time } : null,
  };
}

function navigate(state: EditorHistory, index: number): EditorHistory {
  if (!Number.isInteger(index) || index < 0 || index >= state.entries.length || index === state.index) return state;
  return { ...state, index, group: null, selectedId: state.entries[index].elements.some(el => el.id === state.selectedId) ? state.selectedId : null };
}

export function editorHistoryReducer(state: EditorHistory, action: EditorAction): EditorHistory {
  const current = state.entries[state.index];
  switch (action.type) {
    case "undo": return navigate(state, state.index - 1);
    case "redo": return navigate(state, state.index + 1);
    case "jump": return navigate(state, action.index);
    case "select": {
      const id = current.elements.some(el => el.id === action.id) ? action.id : null;
      return id === state.selectedId ? state : { ...state, selectedId: id, group: null };
    }
    case "restore-history": return { ...action.history, selectedId: null, group: null };
    case "restore": {
      const snapshot = { elements: action.elements ?? current.elements, settings: action.settings ?? current.settings };
      if (valuesEqual(current, snapshot)) return state;
      return { ...createEditorHistory(snapshot, "Saved draft"), selectedId: snapshot.elements.some(el => el.id === state.selectedId) ? state.selectedId : null };
    }
    case "start-blank": {
      if (!current.elements.length && valuesEqual(current.settings, action.settings)) return state;
      return commit(state, { elements: [], settings: action.settings }, null);
    }
    case "settings": {
      const fields = changedFields(current.settings, action.updates);
      if (!fields.length) return state;
      return commit(state, { ...current, settings: { ...current.settings, ...action.updates } }, state.selectedId, groupingKey("page", fields), action.time);
    }
    case "update": {
      const original = current.elements.find(el => el.id === action.id);
      if (!original) return state;
      const fields = changedFields(original, action.updates);
      if (!fields.length) return state;
      let elements = current.elements.map(el => el.id === action.id ? { ...el, ...action.updates, id: el.id } : el);
      if (action.updates.styles?.direction === "free" && original.styles.direction !== "free") {
        elements = initializeFreeLayout(elements, original.id);
      }
      const canGroup = !isUrlImage(original) || fields[0].startsWith("captionTypography.");
      return commit(state, { ...current, elements }, state.selectedId, canGroup ? groupingKey(action.id, fields) : undefined, action.time);
    }
    case "edit-text": {
      const { id, original, content, originalMarks, textMarks } = action;
      const element = current.elements.find(item => item.id === id);
      if (element?.type !== TEXT_BLOCK_TYPE || element.content !== original ||
        !valuesEqual(element.textMarks, originalMarks) || (content === original && valuesEqual(textMarks, originalMarks))) return state;
      const updated = { ...element, content };
      if (textMarks?.length) updated.textMarks = textMarks;
      else delete updated.textMarks;
      const elements = current.elements.map(item => item.id === id ? updated : item);
      return commit(state, { ...current, elements });
    }
    case "add-block": {
      const { element } = action;
      if (!isBuilderBlock(element) || element.parentId || current.elements.some(el => el.id === element.id)) return state;
      const selectedIndex = current.elements.findIndex(el => el.id === state.selectedId);
      const selected = current.elements[selectedIndex];
      const destination = action.parentId ?? (selected?.type === "container" ? selected.id : undefined);
      const parentId = destination ?? selected?.parentId;
      if (parentId && !current.elements.some(item => item.id === parentId && item.type === "container")) return state;
      const index = destination || !selected ? current.elements.length : selectedIndex + 1;
      const added = parentId ? { ...element, parentId } : element;
      const elements = [...current.elements.slice(0, index), added, ...current.elements.slice(index)];
      return commit(state, { ...current, elements: initializeFreeLayout(elements, parentId) }, element.id);
    }
    case "delete": {
      if (!current.elements.some(el => el.id === action.id)) return state;
      return commit(state, { ...current, elements: deleteElementTree(current.elements, action.id).nextElements });
    }
    case "rename": return editorHistoryReducer(state, { type: "update", id: action.id, updates: { name: action.name }, time: 0 });
    case "duplicate": {
      const { nextElements, clonedRoot } = duplicateElementTree(current.elements, action.id, action.idSeed);
      if (!clonedRoot) return state;
      const elements = initializeFreeLayout(nextElements, clonedRoot.parentId, clonedRoot.id);
      return commit(state, { ...current, elements }, clonedRoot.id);
    }
    case "move": return commit(state, { ...current, elements: moveElementTree(current.elements, action.id, action.direction) });
    case "reorder": {
      const elements = dropCanvasBlock(current.elements, action.sourceId, {
        targetId: action.targetId,
        placement: action.placement ?? "before",
        position: action.position,
      });
      const before = current.elements.find(element => element.id === action.sourceId);
      const after = elements.find(element => element.id === action.sourceId);
      const transferred = (before?.parentId || undefined) !== (after?.parentId || undefined);
      const placed = transferred ? initializeFreeLayout(elements, after?.parentId) : elements;
      return commit(state, { ...current, elements: placed }, transferred ? action.sourceId : state.selectedId);
    }
  }
}
