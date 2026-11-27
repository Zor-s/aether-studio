import { isRecord, readElements, readSettings } from "@/lib/draft-validation";
import { HISTORY_STORAGE_KEY, parseHistoryRecord, makeHistoryRecord } from "@/lib/history-persistence";
import type { EditorHistory } from "@/lib/editor-history";
import { useEffect, useRef } from "react";
import { CanvasElement, PageSettings } from "@/types/builder";

interface SyncStateProps {
  editorHistory?: EditorHistory;
  restoreHistory?: (history: EditorHistory) => void;
  canvasElements: CanvasElement[];
  setCanvasElements: (elements: CanvasElement[]) => void;
  initializeHistory?: (elements: CanvasElement[], settings?: PageSettings) => void;
  pageSettings: PageSettings;
  setPageSettings: (settings: PageSettings) => void;
  showToast: (message: string, type?: "success" | "warning" | "info") => void;
}

function compareVersions(timestamp: number, sourceId: string, otherTimestamp: number, otherSourceId: string): number {
  return timestamp === otherTimestamp ? (sourceId > otherSourceId ? 1 : sourceId < otherSourceId ? -1 : 0) : timestamp - otherTimestamp;
}

const fingerprint = (elements: CanvasElement[], settings: PageSettings) => JSON.stringify({ elements, settings });

export function useSyncState(props: SyncStateProps) {
  const { canvasElements, pageSettings } = props;
  const latest = useRef(props);
  const initial = useRef({ canvasElements, pageSettings });
  const skipInitialSave = useRef(true);
  const baseline = useRef("");
  const baselineReferences = useRef({ elements: canvasElements, settings: pageSettings });
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const localTimestamp = useRef(0);
  const sourceId = useRef("");
  const versionSourceId = useRef("");
  const channelRef = useRef<BroadcastChannel | null>(null);
  const storageWarningShown = useRef(false);
  const historyWarningShown = useRef(false);
  const savedHistory = useRef<{ entries: EditorHistory["entries"]; index: number } | null>(null);
  const pendingSave = useRef<(() => void) | null>(null);
  const persistHistory = (history: EditorHistory | undefined, shared = true) => {
    if (!history) return;
    const envelope = makeHistoryRecord(history, localTimestamp.current, versionSourceId.current);
    const record = JSON.stringify(envelope);
    try { if (typeof sessionStorage !== "undefined") sessionStorage.setItem(HISTORY_STORAGE_KEY, record); } catch { /* Shared storage remains a fallback. */ }
    if (shared) {
      try { localStorage.setItem(HISTORY_STORAGE_KEY, record); historyWarningShown.current = false; }
      catch {
        if (!historyWarningShown.current) { historyWarningShown.current = true; latest.current.showToast("Couldn't save undo history. Keep this tab open.", "warning"); }
      }
    }
    savedHistory.current = { entries: history.entries, index: history.index };
    return envelope;
  };

  // Event subscriptions stay mounted when parent callbacks change identity.
  useEffect(() => { latest.current = props; }, [props]);

  useEffect(() => {
    // Stable for this mounted tab; equal-millisecond edits have a total order.
    if (!sourceId.current) sourceId.current = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    let elements = initial.current.canvasElements;
    let settings = initial.current.pageSettings;
    let restored = false;
    try {
      const savedElements = localStorage.getItem("aether_canvas_elements");
      const savedSettings = localStorage.getItem("aether_page_settings");
      const timestamp = Number(localStorage.getItem("aether_canvas_timestamp"));
      if (Number.isSafeInteger(timestamp) && timestamp > 0) {
        localTimestamp.current = timestamp;
        versionSourceId.current = localStorage.getItem("aether_canvas_source_id") || "";
      }
      if (savedElements) {
        try {
          const parsed = readElements(JSON.parse(savedElements));
          if (parsed) { elements = parsed; restored = true; }
        } catch { /* Ignore invalid JSON without replacing a valid in-memory page. */ }
      }
      if (savedSettings) {
        try {
          const parsed = readSettings(JSON.parse(savedSettings), settings);
          if (parsed) { settings = parsed; restored = true; }
        } catch { /* A damaged settings entry must not prevent canvas recovery. */ }
      }
    } catch { /* Storage may be disabled; editing and tab sync can still work. */ }

    // The atomic history record also carries the current page. Older legacy writers
    // can still win by version; stale session history must never replace a newer page.
    let recovered: ReturnType<typeof parseHistoryRecord> = null;
    try { recovered = parseHistoryRecord(localStorage.getItem(HISTORY_STORAGE_KEY), settings); } catch { /* Legacy page recovery still works. */ }
    try {
      const own = typeof sessionStorage !== "undefined" ? parseHistoryRecord(sessionStorage.getItem(HISTORY_STORAGE_KEY), settings) : null;
      if (own && (!recovered || compareVersions(own.timestamp, own.sourceId, recovered.timestamp, recovered.sourceId) >= 0)) recovered = own;
    } catch { /* Session storage is optional. */ }
    if (recovered && compareVersions(recovered.timestamp, recovered.sourceId, localTimestamp.current, versionSourceId.current) >= 0) {
      const snapshot = recovered.history.entries[recovered.history.index];
      elements = snapshot.elements; settings = snapshot.settings; restored = true;
      localTimestamp.current = recovered.timestamp; versionSourceId.current = recovered.sourceId;
    } else recovered = null;

    baseline.current = fingerprint(elements, settings);
    baselineReferences.current = { elements, settings };
    skipInitialSave.current = true;
    if (restored) {
      const current = latest.current;
      if (recovered && current.restoreHistory) {
        savedHistory.current = { entries: recovered.history.entries, index: recovered.history.index };
        current.restoreHistory(recovered.history);
      } else if (current.initializeHistory) current.initializeHistory(elements, settings);
      else {
        current.setCanvasElements(elements);
        current.setPageSettings(settings);
      }
    }

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") channel = new BroadcastChannel("aether_canvas_sync");
    } catch { /* Local persistence does not depend on BroadcastChannel support. */ }
    channelRef.current = channel;
    if (channel) channel.onmessage = (event: MessageEvent<unknown>) => {
      const data = event.data;
      if (!isRecord(data) || data.type !== "STATE_MUTATED"
        || typeof data.timestamp !== "number" || !Number.isSafeInteger(data.timestamp) || data.timestamp <= 0
        || (data.sourceId !== undefined && (typeof data.sourceId !== "string" || data.sourceId.length > 128))) return;
      const incomingSourceId = typeof data.sourceId === "string" ? data.sourceId : "";
      if (compareVersions(data.timestamp, incomingSourceId, localTimestamp.current, versionSourceId.current) <= 0) return;
      const incomingElements = readElements(data.elements);
      const incomingSettings = readSettings(data.settings, initial.current.pageSettings);
      if (!incomingElements || !incomingSettings) return;
      let incomingFingerprint: string;
      try { incomingFingerprint = fingerprint(incomingElements, incomingSettings); }
      catch { return; }
      // History travels only as recovery metadata; the receiver keeps its own undo baseline.
      let incomingHistory: ReturnType<typeof parseHistoryRecord> = null;
      if (data.historyRecord) {
        incomingHistory = parseHistoryRecord(JSON.stringify(data.historyRecord), initial.current.pageSettings);
        if (incomingHistory) {
          const head = incomingHistory.history.entries[incomingHistory.history.index];
          if (incomingHistory.timestamp !== data.timestamp || incomingHistory.sourceId !== incomingSourceId
            || fingerprint(head.elements, head.settings) !== incomingFingerprint) incomingHistory = null;
        }
      }
      localTimestamp.current = data.timestamp;
      versionSourceId.current = incomingSourceId;
      // A losing simultaneous edit may have written last before messages arrived.
      // Repair storage to the winner's original version without creating an echo.
      try {
        if (incomingHistory) {
          const saved = parseHistoryRecord(localStorage.getItem(HISTORY_STORAGE_KEY), initial.current.pageSettings);
          if (!saved || compareVersions(incomingHistory.timestamp, incomingHistory.sourceId, saved.timestamp, saved.sourceId) > 0) {
            localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(incomingHistory));
          }
        }
        const savedTimestamp = Number(localStorage.getItem("aether_canvas_timestamp")) || 0;
        const savedSourceId = localStorage.getItem("aether_canvas_source_id") || "";
        if (compareVersions(data.timestamp, incomingSourceId, savedTimestamp, savedSourceId) > 0) {
          localStorage.setItem("aether_canvas_elements", JSON.stringify(incomingElements));
          localStorage.setItem("aether_page_settings", JSON.stringify(incomingSettings));
          localStorage.setItem("aether_canvas_timestamp", String(data.timestamp));
          localStorage.setItem("aether_canvas_source_id", incomingSourceId);
        }
      } catch { /* Restricted storage must not prevent in-memory convergence. */ }
      const local = latest.current;
      if (incomingFingerprint === fingerprint(local.canvasElements, local.pageSettings)) {
        if (debounceTimer.current !== null) clearTimeout(debounceTimer.current);
        debounceTimer.current = null; pendingSave.current = null;
        baseline.current = incomingFingerprint;
        baselineReferences.current = { elements: local.canvasElements, settings: local.pageSettings };
        persistHistory(local.editorHistory, false);
        return;
      }
      if (debounceTimer.current !== null) {
        clearTimeout(debounceTimer.current);
        debounceTimer.current = null;
      }
      pendingSave.current = null;
      // Record the received snapshot before dispatch. The resulting render must
      // neither write a new timestamp nor echo the same page back to other tabs.
      baseline.current = incomingFingerprint;
      baselineReferences.current = { elements: incomingElements, settings: incomingSettings };
      const current = latest.current;
      if (current.initializeHistory) current.initializeHistory(incomingElements, incomingSettings);
      else {
        current.setCanvasElements(incomingElements);
        current.setPageSettings(incomingSettings);
      }
    };

    const flush = () => {
      if (debounceTimer.current !== null) clearTimeout(debounceTimer.current);
      debounceTimer.current = null;
      pendingSave.current?.(); pendingSave.current = null;
    };
    const visibility = () => { if (document.visibilityState === "hidden") flush(); };
    if (typeof window !== "undefined") window.addEventListener("pagehide", flush);
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", visibility);
    return () => {
      flush();
      if (typeof window !== "undefined") window.removeEventListener("pagehide", flush);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", visibility);
      if (debounceTimer.current !== null) clearTimeout(debounceTimer.current);
      debounceTimer.current = null;
      channel?.close();
      channelRef.current = null;
    };
  }, []);

  useEffect(() => {
    // The first effect hydrates state, but this render still contains defaults.
    if (skipInitialSave.current) { skipInitialSave.current = false; return; }
    // Hydration and unchanged snapshots can be skipped by identity. Keep full
    // serialization off the typing/undo path and inside the debounce below.
    if (canvasElements === baselineReferences.current.elements
      && pageSettings === baselineReferences.current.settings) {
      const history = props.editorHistory;
      if (history && (history.entries !== savedHistory.current?.entries || history.index !== savedHistory.current?.index)) persistHistory(history, versionSourceId.current === sourceId.current);
      return;
    }
    if (debounceTimer.current !== null) clearTimeout(debounceTimer.current);
    // Reserve a version immediately so an old message cannot replace a pending edit.
    const timestamp = Math.max(Date.now(), localTimestamp.current + 1);
    localTimestamp.current = timestamp;
    versionSourceId.current = sourceId.current;
    const outgoingSourceId = sourceId.current;
    const save = () => {
      pendingSave.current = null;
      debounceTimer.current = null;
      const serializedElements = JSON.stringify(canvasElements);
      const serializedSettings = JSON.stringify(pageSettings);
      const snapshot = `{"elements":${serializedElements},"settings":${serializedSettings}}`;
      baselineReferences.current = { elements: canvasElements, settings: pageSettings };
      // A series of edits may end at the same value with different references.
      if (snapshot === baseline.current) { persistHistory(props.editorHistory); return; }
      const historyRecord = persistHistory(props.editorHistory);
      baseline.current = snapshot;
      try {
        localStorage.setItem("aether_canvas_elements", serializedElements);
        localStorage.setItem("aether_page_settings", serializedSettings);
        localStorage.setItem("aether_canvas_timestamp", String(timestamp));
        localStorage.setItem("aether_canvas_source_id", outgoingSourceId);
        storageWarningShown.current = false;
      } catch {
        if (!storageWarningShown.current) {
          storageWarningShown.current = true;
          latest.current.showToast("Couldn't save in this browser. Keep this tab open.", "warning");
        }
      }
      try {
        channelRef.current?.postMessage({ type: "STATE_MUTATED", elements: canvasElements, settings: pageSettings, timestamp, sourceId: outgoingSourceId, ...(historyRecord ? { historyRecord } : {}) });
      } catch { /* A closed or restricted channel must not break local saving. */ }
    };
    pendingSave.current = save;
    debounceTimer.current = setTimeout(save, 100);
    return () => {
      pendingSave.current = null;
      if (debounceTimer.current !== null) clearTimeout(debounceTimer.current);
      debounceTimer.current = null;
    };
  // History-only changes persist locally and never echo an unchanged page.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasElements, pageSettings, props.editorHistory?.entries, props.editorHistory?.index]);
}
