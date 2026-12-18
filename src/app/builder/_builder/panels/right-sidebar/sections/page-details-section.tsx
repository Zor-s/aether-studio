"use client";

import { SettingsField } from "../settings-panel";
import type { PageSettings } from "@/types/builder";

interface PageDetailsSectionProps {
  pageSettings: PageSettings;
  onUpdatePageSettings: (updates: Partial<PageSettings>) => void;
}

const fieldClass = "min-h-10 min-w-0 rounded-lg border border-panel-border bg-background p-sm text-xs text-foreground focus:outline-none focus:border-accent-primary";

export default function PageDetailsSection({ pageSettings, onUpdatePageSettings }: PageDetailsSectionProps) {

  return (
    <SettingsField native label="Page title">
      <input
        value={pageSettings.seoTitle ?? ""}
        onChange={(event) => onUpdatePageSettings({ seoTitle: event.target.value })}
        className={fieldClass}
      />
    </SettingsField>
  );
}
