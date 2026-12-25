import { getHistoryActionLabel } from "../state/history-label";
import { PERSISTED_HISTORY_LIMIT, type EditorHistory, type EditorSnapshot } from "../state/editor-history";
import { valuesEqual } from "../state/value-equality";
import { isRecord, readElements, readSettings } from "./draft-validation";
import type { PageSettings } from "@/types/builder";

export const HISTORY_STORAGE_KEY = "aether_editor_history_v1";
export interface HistoryRecord { version: 1; timestamp: number; sourceId: string; history: EditorHistory }

/** Keep the current state and its nearest undo states; fill spare slots with redo. */
export function makeHistoryRecord(history: EditorHistory, timestamp: number, sourceId: string): HistoryRecord {
  const start = Math.max(0, history.index - PERSISTED_HISTORY_LIMIT + 1);
  return { version: 1, timestamp, sourceId, history: {
    entries: history.entries.slice(start, start + PERSISTED_HISTORY_LIMIT), index: history.index - start,
    startLabel: start ? getHistoryActionLabel(history.entries[start - 1].elements, history.entries[start].elements) : history.startLabel, selectedId: null, group: null,
  } };
}
export function parseHistoryRecord(raw: string | null, defaults: PageSettings): HistoryRecord | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value) || value.version !== 1 || !Number.isSafeInteger(value.timestamp) || Number(value.timestamp) < 0
      || typeof value.sourceId !== "string" || value.sourceId.length > 128 || !isRecord(value.history)) return null;
    const history = value.history;
    if (!Array.isArray(history.entries) || !history.entries.length || history.entries.length > PERSISTED_HISTORY_LIMIT
      || !Number.isInteger(history.index) || Number(history.index) < 0 || Number(history.index) >= history.entries.length) return null;
    const entries: EditorSnapshot[] = [];
    let index = 0;
    for (const [position, entry] of history.entries.entries()) {
      if (!isRecord(entry)) return null;
      const elements = readElements(entry.elements), settings = readSettings(entry.settings, defaults);
      if (!elements || !settings) return null;
      const snapshot = { elements, settings };
      if (!valuesEqual(entries.at(-1), snapshot)) entries.push(snapshot);
      if (position === history.index) index = entries.length - 1;
    }
    // Old saves discarded the first entry's original name; use the normal
    // generic edit label for those records rather than a special oldest-state row.
    const validLabel = typeof history.startLabel === "string" && /^(Starting page|Blank page|Saved draft|Move blocks|Clear page|(Add|Edit|Delete|Move) (text|image|button|container|block|page))$/.test(history.startLabel);
    return { version: 1, timestamp: Number(value.timestamp), sourceId: value.sourceId, history: {
      entries, index, startLabel: validLabel ? String(history.startLabel) : "Edit page",
      selectedId: null, group: null,
    } };
  } catch { return null; }
}
