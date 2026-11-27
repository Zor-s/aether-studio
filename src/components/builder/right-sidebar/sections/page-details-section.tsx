"use client";

import { useId } from "react";
import type { PageSettings } from "@/types/builder";

interface PageDetailsSectionProps {
  pageSettings: PageSettings;
  onUpdatePageSettings: (updates: Partial<PageSettings>) => void;
}

const fieldClass = "rounded-lg border border-panel-border bg-background p-sm text-xs text-foreground focus:outline-none focus:border-accent-primary";

export default function PageDetailsSection({ pageSettings, onUpdatePageSettings }: PageDetailsSectionProps) {
  const descriptionHelpId = useId();

  return (
    <div className="flex flex-col gap-md">
      <label className="flex flex-col gap-xs text-xs font-semibold text-foreground">
        Page title
        <input
          value={pageSettings.seoTitle ?? ""}
          onChange={(event) => onUpdatePageSettings({ seoTitle: event.target.value })}
          className={fieldClass}
        />
      </label>
      <div className="flex flex-col gap-xs text-xs">
        <label className="flex flex-col gap-xs font-semibold text-foreground">
          Page description
          <textarea
            value={pageSettings.seoDescription ?? ""}
            onChange={(event) => onUpdatePageSettings({ seoDescription: event.target.value })}
            aria-describedby={descriptionHelpId}
            rows={3}
            className={fieldClass}
          />
        </label>
        <p id={descriptionHelpId} className="leading-snug text-text-muted">A short summary for search results and link previews.</p>
      </div>
    </div>
  );
}
