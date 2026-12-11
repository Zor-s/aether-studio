export default function BlockIcon({ type, className = "w-5 h-5 text-accent-primary" }: { type?: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true" focusable="false">
      {type === "image" ? (
        <>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="8" cy="9" r="1.5" />
          <path d="m4 17 5-5 3 3 4-5 5 6" />
        </>
      ) : <path d="M4 5h12M4 10h16M4 15h16M4 20h10" />}
    </svg>
  );
}
