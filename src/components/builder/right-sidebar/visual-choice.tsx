const alignmentOptions = [
  { value: "left", label: "Left", lines: "M3 5h18M3 10h12M3 15h18M3 20h12" },
  { value: "center", label: "Center", lines: "M3 5h18M6 10h12M3 15h18M6 20h12" },
  { value: "right", label: "Right", lines: "M3 5h18M9 10h12M3 15h18M9 20h12" },
] as const;

export default function VisualChoice({ value, onChange }: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex gap-1" role="group" aria-label="Text alignment">
      {alignmentOptions.map(option => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`flex min-h-9 min-w-0 flex-1 flex-wrap items-center justify-center gap-1 rounded-md border px-1 py-1 text-xs transition-colors ${value === option.value ? "border-accent-primary bg-accent-primary/10 text-accent-primary" : "border-panel-border text-text-muted hover:bg-accent-soft"}`}
        >
          <svg aria-hidden="true" className="size-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d={option.lines} />
          </svg>
          <span>{option.label}</span>
        </button>
      ))}
    </div>
  );
}
