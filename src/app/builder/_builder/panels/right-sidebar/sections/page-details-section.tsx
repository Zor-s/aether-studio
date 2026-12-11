"use client";

import type { PageSettings } from "@/types/builder";

interface PageDetailsSectionProps {
  pageSettings: PageSettings;
  onUpdatePageSettings: (updates: Partial<PageSettings>) => void;
}

const fieldClass = "rounded-lg border border-panel-border bg-background p-sm text-xs text-foreground focus:outline-none focus:border-accent-primary";

export default function PageDetailsSection({ pageSettings, onUpdatePageSettings }: PageDetailsSectionProps) {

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
    </div>
  );
}
