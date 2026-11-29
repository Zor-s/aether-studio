import { useState, useCallback, useRef } from "react";
import { CanvasElement, PageSettings } from "@/types/builder";

export function usePublishState(
  showToast: (message: string, type?: "success" | "warning" | "info") => void
) {
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishStep, setPublishStep] = useState(0);
  const [compiledHtml, setCompiledHtml] = useState("");
  const requestId = useRef(0);

  const closeExport = useCallback(() => {
    requestId.current++;
    setIsPublishing(false);
    setPublishStep(0);
  }, []);

  const handlePublish = useCallback(async (canvasElements: CanvasElement[], pageSettings: PageSettings) => {
    const currentRequest = ++requestId.current;
    setIsPublishing(true);
    setPublishStep(1);
    setCompiledHtml("");
    let html: string;
    try {
      const response = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ elements: canvasElements, pageSettings }),
      });
      const result = await response.json();
      if (!response.ok || !result.success || typeof result.data?.html !== "string" || !result.data.html) {
        throw new Error("Page preparation failed");
      }
      html = result.data.html;
    } catch {
      try {
        const { compileLayout } = await import("@/lib/compiler");
        html = compileLayout(canvasElements, pageSettings);
      } catch {
        if (currentRequest !== requestId.current) return;
        setIsPublishing(false);
        setPublishStep(0);
        showToast("Couldn’t prepare your page. Please try again.", "warning");
        return;
      }
    }
    if (currentRequest !== requestId.current) return;
    setCompiledHtml(html);
    setPublishStep(4);
  }, [showToast]);

  return {
    isPublishing, publishStep, closeExport,
    compiledHtml, handlePublish,
  };
}
