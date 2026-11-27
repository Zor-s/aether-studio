/** One continuous return arrow, mirrored for redo. */
export default function HistoryActionIcon({ direction }: { direction: "undo" | "redo" }) {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <g transform={direction === "redo" ? "translate(24 0) scale(-1 1)" : undefined}>
        <path d="m9 5-5 5 5 5M4 10h10a6 6 0 0 1 6 6v3" />
      </g>
    </svg>
  );
}
