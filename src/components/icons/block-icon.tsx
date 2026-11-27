export default function TextBlockIcon({ className = "w-5 h-5 text-accent-primary" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true" focusable="false">
      <path d="M4 5h12M4 10h16M4 15h16M4 20h10" />
    </svg>
  );
}
