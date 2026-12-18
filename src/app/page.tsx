"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import SiteHeader from "@/components/site-header";
import OnboardingWizard from "@/components/landing/onboarding-wizard";

export default function Home() {
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  useEffect(() => {
    const completed = localStorage.getItem("onboarding_completed");
    if (!completed) {
      setOnboardingOpen(true);
    }
  }, []);

  const handleCloseOnboarding = () => {
    setOnboardingOpen(false);
    localStorage.setItem("onboarding_completed", "true");
  };

  const handleStartTour = () => {
    setOnboardingOpen(true);
  };

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200 flex flex-col relative overflow-x-clip">
      <SiteHeader current="/" />

      {/* Hero Section */}
      <main id="main-content" tabIndex={-1} className="scroll-mt-28 md:scroll-mt-20 flex-1 max-w-[1152px] w-full mx-auto px-lg py-2xl md:py-20 flex flex-col items-center justify-center text-center gap-xl z-20">
        <div className="flex flex-col items-center gap-md max-w-[672px]">
          <span className="text-xs font-semibold text-accent-primary bg-panel border border-panel-border px-sm py-xs rounded-full tracking-normal animate-fadeIn">
            Made for your work
          </span>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground leading-tight">
            Your portfolio.<br />
            <span className="text-accent-primary">Your way.</span>
          </h1>
          <p className="text-sm md:text-md text-text-muted leading-relaxed mt-sm">
            Bring your work together with a simple visual editor. Add text and images, then arrange and style them on the canvas.
          </p>
        </div>

        {/* Hero Actions */}
        <div className="flex flex-col sm:flex-row items-center gap-sm">
          <Link
            href="/builder"
            className="w-full sm:w-auto h-12 px-lg rounded-xl text-sm font-semibold text-accent-foreground bg-accent-primary hover:bg-accent-primary/95 flex items-center justify-center shadow-sm transition-all duration-200 cursor-pointer"
          >
            Start designing
          </Link>
          <button
            onClick={handleStartTour}
            className="w-full sm:w-auto h-12 px-lg rounded-xl text-sm font-semibold border border-panel-border bg-panel text-text-muted hover:bg-accent-soft hover:text-foreground flex items-center justify-center gap-xs transition-all duration-200 cursor-pointer"
          >
            <svg className="w-4 h-4 text-accent-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Quick tour
          </button>
        </div>

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-md w-full mt-lg">
          
          {/* Card 1 */}
          <div className="border border-panel-border bg-panel rounded-2xl p-lg md:p-xl flex flex-col items-start text-left gap-md shadow-sm hover:shadow-sm hover:border-accent-primary/45 transition-all duration-200">
            <div className="w-10 h-10 rounded-xl bg-accent-soft text-text-muted flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 5h16v14H4zM4 10h16M10 10v9" />
              </svg>
            </div>
            <h3 className="text-sm font-semibold text-foreground">Add and arrange blocks</h3>
            <p className="text-sm text-text-muted leading-relaxed">
              Place text and images on your page, then drag them into order.
            </p>
          </div>

          {/* Card 2 */}
          <div className="border border-panel-border bg-panel rounded-2xl p-lg md:p-xl flex flex-col items-start text-left gap-md shadow-sm hover:shadow-sm hover:border-accent-primary/45 transition-all duration-200">
            <div className="w-10 h-10 rounded-xl bg-accent-soft text-text-muted flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16M8 4v6m8-1v6m-5-1v6" />
              </svg>
            </div>
            <h3 className="text-sm font-semibold text-foreground">Fonts, colors, and spacing</h3>
            <p className="text-sm text-text-muted leading-relaxed">
              Set page defaults and customize individual blocks.
            </p>
          </div>

          {/* Card 3 */}
          <div className="border border-panel-border bg-panel rounded-2xl p-lg md:p-xl flex flex-col items-start text-left gap-md shadow-sm hover:shadow-sm hover:border-accent-primary/45 transition-all duration-200">
            <div className="w-10 h-10 rounded-xl bg-accent-soft text-text-muted flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4h13l3 3v13H4zM8 4v5h8V4M8 20v-6h8v6" />
              </svg>
            </div>
            <h3 className="text-sm font-semibold text-foreground">Automatic draft saving</h3>
            <p className="text-sm text-text-muted leading-relaxed">
              Reopen the builder in this browser to continue editing.
            </p>
          </div>

        </div>
      </main>

      {/* Onboarding Wizard Modal */}
      <OnboardingWizard isOpen={onboardingOpen} onClose={handleCloseOnboarding} />
    </div>
  );
}
