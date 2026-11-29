"use client";

import { useId, type ReactNode } from "react";
import sidebarStyles from "@/components/sidebar.module.css";

export default function SettingsPanel({ children }: { children: ReactNode }) {
  return <div className={`${sidebarStyles.scrollArea} min-w-0 flex-1 pb-4`}>{children}</div>;
}

export function SettingsSection({ title, collapsible = false, children }: {
  title: string;
  collapsible?: boolean;
  children: ReactNode;
}) {
  const titleId = useId();
  const sectionClass = "border-t border-panel-border px-3";
  const titleClass = "text-sm font-semibold text-foreground";

  if (collapsible) {
    return (
      <details className={`group/section ${sectionClass}`}>
        <summary className={`flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-sm [&::-webkit-details-marker]:hidden ${titleClass}`}>
          {title}
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            className="size-4 shrink-0 text-text-muted group-open/section:rotate-180">
            <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </summary>
        <div className="pb-4">{children}</div>
      </details>
    );
  }

  return (
    <section aria-labelledby={titleId} className={`${sectionClass} py-2.5`}>
      <h3 id={titleId} className={`mb-2.5 ${titleClass}`}>{title}</h3>
      {children}
    </section>
  );
}
