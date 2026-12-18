"use client";

import React from "react";
import type { Project } from "./project-card";

interface AnalyticsModalProps {
  project: Project;
  onClose: () => void;
}

const DAILY_VIEWS = [
  { day: "Mon", val: 30 },
  { day: "Tue", val: 50 },
  { day: "Wed", val: 40 },
  { day: "Thu", val: 80 },
  { day: "Fri", val: 95 },
  { day: "Sat", val: 60 },
  { day: "Sun", val: 75 },
];

const DAILY_FORMS = [
  { day: "Mon", val: 10 },
  { day: "Tue", val: 20 },
  { day: "Wed", val: 15 },
  { day: "Thu", val: 35 },
  { day: "Fri", val: 45 },
  { day: "Sat", val: 30 },
  { day: "Sun", val: 40 },
];

/**
 * AnalyticsModal — presentational component.
 * Displays page view and form submission charts for a given project.
 * Chart data is static/demo. Receives project as prop.
 */
export function AnalyticsModal({ project, onClose }: AnalyticsModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-(--layer-dialog) flex items-center justify-center p-md animate-fadeIn">
      <div className="bg-panel border border-panel-border rounded-2xl w-full max-w-[576px] shadow-2xl p-md sm:p-lg flex flex-col gap-md relative overflow-y-auto max-h-[calc(100vh-2rem)] custom-scrollbar">

        {/* Header */}
        <div className="flex flex-col gap-xs border-b border-panel-border pb-sm">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <h3 className="text-md font-semibold text-foreground">Stats for {project.title}</h3>
            <span className="text-xs font-semibold text-emerald-500 bg-emerald-500/10 border border-emerald-500/10 px-sm py-[2px] rounded-full tracking-normal">
              Sample data
            </span>
          </div>
          <p className="text-xs text-text-muted">Example page views and form submissions.</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 gap-sm">
          <div className="bg-background border border-panel-border/60 rounded-xl p-sm flex flex-col gap-[3px]">
            <span className="text-xs tracking-normal text-text-muted font-semibold">Page views</span>
            <span className="text-lg font-semibold text-foreground">{project.pageViews || "0"}</span>
          </div>
          <div className="bg-background border border-panel-border/60 rounded-xl p-sm flex flex-col gap-[3px]">
            <span className="text-xs tracking-normal text-text-muted font-semibold">Form submissions</span>
            <span className="text-lg font-semibold text-foreground">{project.formSubmissions || "0"}</span>
          </div>
        </div>

        {/* Dynamic CSS Bar Charts */}
        <div className="flex flex-col gap-md mt-xs">
          <span className="text-xs font-semibold text-foreground">Example week</span>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-md bg-background border border-panel-border/80 rounded-xl p-sm">
            {/* Views Chart */}
            <div className="flex flex-col gap-xs">
              <span className="text-xs font-semibold text-text-muted">Daily page views</span>
              <div className="h-28 flex items-end justify-between gap-xs border-b border-panel-border/50 pb-xs px-xs pt-md">
                {DAILY_VIEWS.map((d) => (
                  <div key={d.day} className="flex-1 flex flex-col items-center gap-[6px] h-full justify-end group/bar">
                    <div className="text-[8px] text-text-muted font-semibold opacity-0 group-hover/bar:opacity-100 transition-opacity leading-none">
                      {d.val * 10}
                    </div>
                    <div
                      style={{ height: `${d.val}%` }}
                      className="w-full bg-accent-primary rounded-t-sm hover:bg-accent-primary/90 transition-all duration-300 shadow-sm"
                    />
                    <span className="text-[8px] text-text-muted tracking-normal font-semibold leading-none shrink-0">{d.day}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Forms Chart */}
            <div className="flex flex-col gap-xs">
              <span className="text-xs font-semibold text-text-muted">Daily form submissions</span>
              <div className="h-28 flex items-end justify-between gap-xs border-b border-panel-border/50 pb-xs px-xs pt-md">
                {DAILY_FORMS.map((d) => (
                  <div key={d.day} className="flex-1 flex flex-col items-center gap-[6px] h-full justify-end group/bar">
                    <div className="text-[8px] text-text-muted font-semibold opacity-0 group-hover/bar:opacity-100 transition-opacity leading-none">
                      {d.val / 5}
                    </div>
                    <div
                      style={{ height: `${d.val}%` }}
                      className="w-full bg-text-muted rounded-t-sm hover:bg-text-muted/90 transition-all duration-300 shadow-sm"
                    />
                    <span className="text-[8px] text-text-muted tracking-normal font-semibold leading-none shrink-0">{d.day}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end mt-xs border-t border-panel-border pt-md">
          <button
            onClick={onClose}
            className="h-10 px-md rounded-lg text-xs font-semibold text-accent-foreground bg-accent-primary hover:bg-accent-primary/95 transition-all cursor-pointer shadow-sm"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
}
