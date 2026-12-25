import type { ReactNode } from "react";
import type { BuilderBlockType } from "@/app/builder/_builder/state/element-factory";

const icons = {
  paragraph: <path d="M4 5h12M4 10h16M4 15h16M4 20h10" />,
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8" cy="9" r="1.5" />
      <path d="m4 17 5-5 3 3 4-5 5 6" />
    </>
  ),
  button: (
    <>
      <path d="M10 16H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v6" />
      <path d="m12 10 9.5 5-4 1.3L16 21z" fill="currentColor" />
    </>
  ),
  container: (
    <>
      <rect x="2" y="2" width="20" height="20" rx="3" strokeDasharray="3 3" />
      <rect x="6" y="6" width="7" height="6" rx="1" />
      <rect x="11" y="14" width="7" height="4" rx="1" fill="currentColor" />
    </>
  ),
} satisfies Record<BuilderBlockType, ReactNode>;

export default function BlockIcon({ type, size = 20, className = "text-accent-primary" }: { type?: string; size?: number; className?: string }) {
  const key = type && Object.hasOwn(icons, type) ? type as BuilderBlockType : "paragraph";
  return (
    <svg width={size} height={size} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {icons[key]}
    </svg>
  );
}
