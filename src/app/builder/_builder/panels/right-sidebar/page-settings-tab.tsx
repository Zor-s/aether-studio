"use client";

import { resolvePageSettings } from "@/lib/styles/effective-settings";
import { INSPECTOR_TITLES } from "../../state/builder-labels";
import type { CanvasElement, PageSettings } from "@/types/builder";
import PageDetailsSection from "./sections/page-details-section";
import LayoutSettingsSection from "./sections/layout-settings-section";
import CanvasThemeSection from "./sections/canvas-theme-section";
import SettingsPanel, { SettingsDivider, SettingsSection } from "./settings-panel";

interface PageSettingsTabProps {
  pageSettings: PageSettings;
  elements: CanvasElement[];
  onStartBlank?: () => void;
  onUpdatePageSettings: (updates: Partial<PageSettings>) => void;
}

export default function PageSettingsTab({ elements, pageSettings: authoredSettings, onStartBlank, onUpdatePageSettings }: PageSettingsTabProps) {
  const pageSettings = resolvePageSettings(authoredSettings);
  return (
    <SettingsPanel>
      <SettingsSection
        title={onStartBlank ? INSPECTOR_TITLES.titleAndReset : INSPECTOR_TITLES.pageTitle}
        icon="page"
        initiallyOpen
      >
        <PageDetailsSection pageSettings={pageSettings} onUpdatePageSettings={onUpdatePageSettings} />
        {onStartBlank && (
          <>
            <SettingsDivider />
            <div>
              <p className="mb-2 text-xs text-text-muted">Clears all blocks and resets page settings. Undo available.</p>
              <button type="button" onClick={onStartBlank}
                className="min-h-11 rounded-lg border border-panel-border px-3 text-xs font-semibold hover:bg-accent-soft"
              >
                Start blank
              </button>
            </div>
          </>
        )}
      </SettingsSection>
      <SettingsSection title={INSPECTOR_TITLES.pageLayout} icon="layout" initiallyOpen>
        <LayoutSettingsSection elements={elements} pageSettings={pageSettings} onUpdatePageSettings={onUpdatePageSettings} />
      </SettingsSection>
      <SettingsSection title={INSPECTOR_TITLES.pageTheme} icon="palette">
        <CanvasThemeSection
          pageSettings={pageSettings}
          onUpdatePageSettings={onUpdatePageSettings}
          themePalette={pageSettings.themePalette}
        />
      </SettingsSection>
    </SettingsPanel>
  );
}
