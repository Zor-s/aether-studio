"use client";

import { UNTITLED_PAGE } from "@/lib/styles/effective-settings";
import { inputClass, SettingsField } from "../settings-panel";
import type { PageSettings } from "@/types/builder";

interface PageDetailsSectionProps {
  pageSettings: PageSettings;
  onUpdatePageSettings: (updates: Partial<PageSettings>) => void;
}

export default function PageDetailsSection({ pageSettings, onUpdatePageSettings }: PageDetailsSectionProps) {

  return (
    <SettingsField native label="Page title">
      <input
        placeholder={UNTITLED_PAGE}
        value={pageSettings.seoTitle ?? ""}
        onChange={(event) => onUpdatePageSettings({ seoTitle: event.target.value })}
        className={`${inputClass} focus:outline-none focus:border-accent-primary`}
      />
    </SettingsField>
  );
}
