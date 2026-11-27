import { useState, useCallback } from "react";
import { appendToast } from "@/lib/notifications";
import { Toast } from "@/types/builder";

let toastSequence = 0;

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: Toast["type"] = "info") => {
    const text = message.trim();
    if (!text) return;
    const id = `toast-${Date.now()}-${toastSequence++}`;
    setToasts((prev) => appendToast(prev, { id, message: text, type }));
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return {
    toasts,
    showToast,
    removeToast,
  };
}
