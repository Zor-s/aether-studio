import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Sample projects | Aether Studio",
  description: "Explore sample project cards, domain previews, and example statistics.",
};

export default function ProjectsLayout({ children }: { children: ReactNode }) {
  return children;
}
