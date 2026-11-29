import type { Toast } from "@/types/builder";

export const MAX_VISIBLE_TOASTS = 3;

/** Refresh repeated messages and retain only the latest few notifications. */
export function appendToast(toasts: Toast[], next: Toast): Toast[] {
  return [...toasts.filter(toast => toast.message !== next.message || toast.type !== next.type), next]
    .slice(-MAX_VISIBLE_TOASTS);
}
