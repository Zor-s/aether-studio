"use client";

import React, { useState } from "react";
import SiteHeader from "@/components/site-header";
import ProjectCard, { type Project } from "./_components/project-card";
import { DomainSettingsModal } from "./_components/domain-settings-modal";
import { AnalyticsModal } from "./_components/analytics-modal";

const INITIAL_PROJECTS: Project[] = [
  {
    id: "proj-1",
    title: "John Doe — Sample Portfolio",
    subdomain: "sample-portfolio",
    customDomain: "portfolio.example.com",
    lastModified: "2 hours ago",
    status: "Demo",
    pageViews: "14,230",
    formSubmissions: "142",
    cacheHitRatio: "99.2%",
  },
  {
    id: "proj-2",
    title: "Aether Labs Landing Page",
    subdomain: "aether-labs",
    lastModified: "Yesterday",
    status: "Live",
    pageViews: "4,512",
    formSubmissions: "38",
    cacheHitRatio: "98.5%",
  },
  {
    id: "proj-3",
    title: "Consulting Hub",
    subdomain: "consulting-hub",
    lastModified: "3 days ago",
    status: "Draft",
    pageViews: "0",
    formSubmissions: "0",
    cacheHitRatio: "0%",
  }
];

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  
  // Settings modal states
  const [settingsProject, setSettingsProject] = useState<Project | null>(null);
  const [subdomainInput, setSubdomainInput] = useState("");
  const [customDomainInput, setCustomDomainInput] = useState("");
  const [copiedText, setCopiedText] = useState("");

  // Analytics states
  const [analyticsProject, setAnalyticsProject] = useState<Project | null>(null);



  const handleOpenSettings = (project: Project) => {
    setSettingsProject(project);
    setSubdomainInput(project.subdomain);
    setCustomDomainInput(project.customDomain || "");
  };

  const handleSaveSettings = () => {
    if (!settingsProject) return;
    setProjects(prev => prev.map(p => {
      if (p.id === settingsProject.id) {
        return {
          ...p,
          subdomain: subdomainInput,
          customDomain: customDomainInput || undefined,
          lastModified: "Just now"
        };
      }
      return p;
    }));
    setSettingsProject(null);
  };

  const handleCreateProject = () => {
    const nextId = `proj-${Date.now()}`;
    const newProj: Project = {
      id: nextId,
      title: `New Portfolio ${projects.length + 1}`,
      subdomain: `sub-${Date.now().toString().slice(-4)}`,
      lastModified: "Just now",
      status: "Draft",
      pageViews: "0",
      formSubmissions: "0",
      cacheHitRatio: "0%"
    };
    setProjects([...projects, newProj]);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(""), 2000);
  };

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200 flex flex-col">
      <SiteHeader current="/projects" />

      {/* Main Grid Container */}
      <main id="main-content" tabIndex={-1} className="scroll-mt-28 md:scroll-mt-20 flex-1 p-lg md:p-2xl max-w-[1280px] w-full mx-auto flex flex-col gap-lg overflow-y-auto custom-scrollbar">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-md shrink-0">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Sample projects</h1>
            <p className="text-sm text-text-muted mt-xs">All cards open the same draft in this browser. Sample cards and domain edits reset when you leave this page.</p>
          </div>
          <button
            onClick={handleCreateProject}
            className="flex shrink-0 items-center justify-center gap-xs px-md h-10 rounded-lg text-xs font-semibold text-accent-foreground bg-accent-primary hover:bg-accent-primary/90  transition-all duration-200 self-start md:self-auto cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Add sample card
          </button>
        </div>

        {/* Portfolio Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onOpenSettings={handleOpenSettings}
              onOpenAnalytics={setAnalyticsProject}
            />
          ))}

          {/* Plus Add Card */}
          <button
            type="button"
            onClick={handleCreateProject}
            className="border-2 border-dashed border-panel-border hover:border-accent-primary bg-panel/30 hover:bg-panel/60 rounded-2xl p-lg flex flex-col items-center justify-center text-center gap-sm cursor-pointer transition-all duration-200 min-h-[220px]"
          >
            <div className="w-12 h-12 rounded-full border border-panel-border bg-panel flex items-center justify-center text-accent-primary shadow-inner group-hover:scale-105 transition-transform duration-200">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <div className="flex flex-col gap-[2px]">
              <h4 className="text-sm font-semibold text-foreground">Add sample card</h4>
              <p className="text-xs text-text-muted max-w-[180px]">Try a temporary project card.</p>
            </div>
          </button>
        </div>
      </main>

      {/* Domain bindings Settings Modal */}
      {settingsProject && (
        <DomainSettingsModal
          project={settingsProject}
          subdomainInput={subdomainInput}
          customDomainInput={customDomainInput}
          copiedText={copiedText}
          onSubdomainChange={setSubdomainInput}
          onCustomDomainChange={setCustomDomainInput}
          onCopyToClipboard={copyToClipboard}
          onSave={handleSaveSettings}
          onClose={() => setSettingsProject(null)}
        />
      )}

      {/* Analytics Drawers Modal */}
      {analyticsProject && (
        <AnalyticsModal
          project={analyticsProject}
          onClose={() => setAnalyticsProject(null)}
        />
      )}

    </div>
  );
}
