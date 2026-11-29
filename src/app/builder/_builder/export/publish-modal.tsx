"use client";

interface PublishModalProps {
  publishStep: number;
  onDownload: () => void;
  onClose: () => void;
}

/** This prototype exports a page; live hosting is not connected. */
export function PublishModal({ publishStep, onDownload, onClose }: PublishModalProps) {
  const ready = publishStep === 4;
  return (
    <div className="builder-ui fixed inset-0 bg-black/60 backdrop-blur-sm z-(--layer-dialog) flex items-center justify-center p-md">
      <section role="dialog" aria-modal="true" aria-labelledby="export-title" onKeyDown={event => {
        if (event.key === "Escape") { event.stopPropagation(); onClose(); }
        if (event.key === "Tab") {
          const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("button:not([disabled])")).filter(control => control.getClientRects().length > 0);
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }
      }}
        className="bg-panel border border-panel-border rounded-2xl w-full max-w-(--container-md) shadow-xl p-lg flex flex-col gap-lg">
        <div className="flex items-center justify-between gap-md">
          <h2 id="export-title" className="text-lg font-semibold text-foreground">Export page</h2>
          <button type="button" autoFocus onClick={onClose} aria-label="Close export" className="p-sm rounded-lg text-text-muted hover:bg-accent-soft">
            <svg aria-hidden="true" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 6 12 12M6 18 18 6" /></svg>
          </button>
        </div>
        <div className="flex flex-col items-center text-center gap-md py-md" role="status" aria-live="polite">
          <div className="w-16 h-16 rounded-2xl bg-accent-soft text-accent-primary flex items-center justify-center">
            {ready ? <svg aria-hidden="true" className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" /></svg>
              : <span className="w-7 h-7 border-2 border-accent-primary border-t-transparent rounded-full animate-spin" />}
          </div>
          <p className="text-md font-medium text-foreground">{ready ? "Your page is ready" : "Preparing your page…"}</p>
        </div>
        {ready && (
          <button type="button" onClick={onDownload} className="w-full rounded-lg bg-accent-primary text-accent-foreground py-3 text-sm font-semibold">Download page</button>
        )}
      </section>
    </div>
  );
}
