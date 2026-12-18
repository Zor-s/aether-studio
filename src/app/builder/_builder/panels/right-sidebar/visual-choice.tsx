const alignmentOptions = [
  { value: "left", label: "Left", lines: "M3 5h18M3 10h12M3 15h18M3 20h12" },
  { value: "center", label: "Center", lines: "M3 5h18M6 10h12M3 15h18M6 20h12" },
  { value: "right", label: "Right", lines: "M3 5h18M9 10h12M3 15h18M9 20h12" },
] as const;

export default function VisualChoice({ value, onChange, label = "Text alignment" }: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex min-h-10 gap-1 rounded-lg border border-panel-border bg-background p-1" role="group" aria-label={label}>
      {alignmentOptions.map(option => (
        <button
          key={option.value}
          title={option.label}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`flex min-w-0 flex-1 items-center justify-center rounded-md border text-xs transition-colors ${value === option.value ? "border-accent-primary bg-accent-primary/10 text-accent-primary" : "border-transparent text-text-muted hover:bg-accent-soft"}`}
        >
          <svg aria-hidden="true" className="size-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d={option.lines} />
          </svg>
          <span className="sr-only">{option.label}</span>
        </button>
      ))}
    </div>
  );
}
