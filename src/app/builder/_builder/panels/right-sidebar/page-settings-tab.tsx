"use client";

import type { PageSettings } from "@/types/builder";
import PageDetailsSection from "./sections/page-details-section";
import LayoutSettingsSection from "./sections/layout-settings-section";
import CanvasThemeSection from "./sections/canvas-theme-section";
import SettingsPanel, { SettingsSection } from "./settings-panel";

interface PageSettingsTabProps {
  pageSettings: PageSettings;
  onStartBlank?: () => void;
  onUpdatePageSettings: (updates: Partial<PageSettings>) => void;
}

export default function PageSettingsTab({ pageSettings, onStartBlank, onUpdatePageSettings }: PageSettingsTabProps) {
  return (
    <SettingsPanel>
      <SettingsSection title="Layout">
        <LayoutSettingsSection pageSettings={pageSettings} onUpdatePageSettings={onUpdatePageSettings} />
      </SettingsSection>
      <SettingsSection title="Defaults">
        <CanvasThemeSection
          pageSettings={pageSettings}
          onUpdatePageSettings={onUpdatePageSettings}
          themePalette={pageSettings.themePalette}
        />
      </SettingsSection>
      <SettingsSection title="Page details" collapsible>
        <PageDetailsSection pageSettings={pageSettings} onUpdatePageSettings={onUpdatePageSettings} />
      </SettingsSection>
      {onStartBlank && (
        <SettingsSection title="Page actions">
          <button type="button" onClick={onStartBlank}
            className="min-h-9 rounded-lg border border-panel-border px-3 text-xs font-semibold hover:bg-accent-soft"
          >
            Start blank
          </button>
        </SettingsSection>
      )}
    </SettingsPanel>
  );
}
