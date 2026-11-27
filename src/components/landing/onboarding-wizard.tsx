"use client";

import React, { useState } from "react";

interface OnboardingWizardProps {
  isOpen: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    title: "Make room for your work",
    description: "Build your portfolio by adding and arranging blocks. No code needed.",
    icon: (
      <div className="w-16 h-16 rounded-2xl bg-accent-primary flex items-center justify-center shadow-sm ">
        <span className="text-accent-foreground font-semibold text-3xl select-none">Æ</span>
      </div>
    ),
  },
  {
    title: "Add your content",
    description: "Choose Text under Add blocks to put a text block on your page.",
    icon: (
      <svg className="w-14 h-14 text-accent-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v14a1 1 0 01-1 1h-4a1 1 0 01-1-1V5z" />
      </svg>
    ),
  },
  {
    title: "Make it yours",
    description: "Select anything on your page to change its content, colors, and spacing.",
    icon: (
      <svg className="w-14 h-14 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
      </svg>
    ),
  },
  {
    title: "Take a look",
    description: "Use Preview to try your page, then check how it looks on smaller screens.",
    icon: (
      <svg className="w-14 h-14 text-accent-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" />
      </svg>
    ),
  },
];

export default function OnboardingWizard({ isOpen, onClose }: OnboardingWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);

  // Reset to the first step each time the modal is opened during render
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setCurrentStep(0);
    }
  }

  if (!isOpen) return null;

  const step = STEPS[currentStep];

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-md animate-fadeIn select-none">
      <div className="bg-panel border border-panel-border rounded-3xl w-full max-w-[512px] shadow-2xl p-md sm:p-xl flex flex-col gap-md sm:gap-lg relative overflow-y-auto max-h-[calc(100vh-2rem)] custom-scrollbar">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-md right-md text-text-muted hover:text-foreground hover:bg-background rounded-full p-xs transition-colors cursor-pointer"
          aria-label="Close tour"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Step Indicator Dot Chain */}
        <div className="flex justify-center gap-xs mt-sm">
          {STEPS.map((_, idx) => (
            <div
              key={idx}
              className={`h-[5px] rounded-full transition-all duration-300 ${
                idx === currentStep ? "w-6 bg-accent-primary" : "w-2.5 bg-panel-border"
              }`}
            />
          ))}
        </div>

        {/* Step Visual Content */}
        <div className="flex flex-col items-center text-center gap-md my-md">
          <div className="h-20 flex items-center justify-center">{step.icon}</div>
          <div className="flex flex-col gap-[3px]">
            <h3 className="text-xl font-semibold text-foreground tracking-tight">{step.title}</h3>
          </div>
          <p className="text-sm text-text-muted max-w-[384px] leading-relaxed mt-xs">
            {step.description}
          </p>
        </div>

        {/* Action Controls Footer */}
        <div className="flex items-center justify-between border-t border-panel-border pt-md mt-sm">
          <button
            onClick={onClose}
            className="text-xs font-semibold text-text-muted hover:text-foreground px-sm py-xs rounded hover:bg-background transition-all cursor-pointer"
          >
            Skip tour
          </button>
          
          <div className="flex items-center gap-sm">
            {currentStep > 0 && (
              <button
                onClick={handlePrev}
                className="h-10 px-md rounded-lg text-xs font-semibold border border-panel-border text-text-muted hover:bg-background hover:text-foreground transition-all cursor-pointer"
              >
                Back
              </button>
            )}
            <button
              onClick={handleNext}
              className="h-10 px-lg rounded-lg text-xs font-semibold text-accent-foreground bg-accent-primary hover:bg-accent-primary/95 transition-all shadow-sm cursor-pointer"
            >
              {currentStep === STEPS.length - 1 ? "Done" : "Next"}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
