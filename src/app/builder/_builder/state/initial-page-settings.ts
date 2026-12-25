import { PAGE_DEFAULTS } from "@/lib/styles/effective-settings";
import type { PageSettings } from "@/types/builder";

export const INITIAL_PAGE_SETTINGS: PageSettings = {
  seoTitle: "John Doe — Sample Portfolio",
  themePalette: {
    iceBlue: "#d4f0fc",
    skyBlue: "#89d6fb",
    cyanActive: "#02a9f7",
    deepTeal: "#02577a",
    darkSlate: "#01303f",
  },
  ...PAGE_DEFAULTS,
  padding: "all space-lg",
  gap: "space-md",
};
