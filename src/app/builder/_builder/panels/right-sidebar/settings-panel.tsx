"use client";

import { useId, type ReactNode } from "react";
import sidebarStyles from "@/components/sidebar.module.css";
import styles from "./settings-panel.module.css";

export const inputClass = "min-h-10 min-w-0 w-full rounded-lg border border-panel-border bg-background px-2 py-2 text-xs font-normal text-foreground";

type Content = { children: ReactNode };

export default function SettingsPanel({ children }: Content) {
  return <div className={`${sidebarStyles.scrollArea} ${styles.panel}`}>{children}</div>;
}

export function SettingsDivider() {
  return <div className={styles.divider} aria-hidden="true" />;
}

export function SettingsField({ label, children, action, hint, dependents, native = false }: Content & {
  label: string;
  action?: ReactNode;
  hint?: ReactNode;
  dependents?: ReactNode;
  native?: boolean;
}) {
  const labelId = useId();
  const Wrapper = native ? "label" : "div";
  const Controls = native ? "span" : "div";
  return (
    <div className={styles.field}>
      <Wrapper className={styles.row}>
        <span id={labelId} className={`${styles.label} text-xs font-medium text-text-muted`}>{label}</span>
        <Controls className={styles.controls}>{children}</Controls>
        {(action || hint) && (
          <span className={styles.note}>{action || hint}</span>
        )}
      </Wrapper>
      {dependents && (
        <div role="group" aria-labelledby={labelId} className={styles.dependents}>
          {dependents}
        </div>
      )}
    </div>
  );
}

const icons = {
  size: "M4 10V4h6M4 4l6 6m10 4v6h-6m6 0-6-6M14 4h6v6M4 14v6h6",
  effects: "m10 4 2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 2v6m-3-3h6M19 16v6m-3-3h6",
  typography: "M2 19 8 5l6 14M4 14h8m4-3c4-2 6 0 6 2v6m0-5h-3a2.5 2.5 0 1 0 0 5q3 0 3-3",
  spacing: "M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4m12-8 4 4-4 4",
  border: "M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z",
  image: "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l5-5 4 4 4-6 5 6M9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  layout: "M3 4h18v16H3zM3 9h18M10 9v11",
  palette: "M12 3a9 9 0 1 0 0 18c4 0-2-6 3-6h3c5 0 4-12-6-12ZM7 12h.1M10 8h.1M15 8h.1M18 11h.1",
  page: "M5 3h9l5 5v13H5ZM14 3v6h5M9 13h6m-6 4h4",
  link: "M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2",
};

export function SettingsSection({ title, icon, initiallyOpen = false, children }: Content & {
  title: string;
  icon: keyof typeof icons;
  initiallyOpen?: boolean;
}) {
  return (
    <details className={styles.section} open={initiallyOpen}>
      <summary className={styles.heading}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d={icons[icon]} />
        </svg>
        <span>{title}</span>
        <svg aria-hidden="true" className={styles.chevron} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className={styles.body}>{children}</div>
    </details>
  );
}
