import type { Metadata } from "next";
import BuilderWorkspace from "./_builder/builder-workspace";
import "./builder-cursors.css";

export const metadata: Metadata = { title: "Page builder | Aether Studio" };

export default function BuilderPage() {
  return <BuilderWorkspace />;
}
