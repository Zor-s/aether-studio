import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import SiteHeader from "@/components/site-header";
import sidebarStyles from "@/components/sidebar.module.css";

export const metadata: Metadata = {
  title: "Builder help | Aether Studio",
  description: "Learn how to edit your first page, place blocks, check different screen sizes, and download your page in Aether Studio.",
};

const topics = {
  "first-edit": "Make your first edit",
  "arrange-blocks": "Arrange blocks",
  "change-the-look": "Change the look",
  "preview-and-export": "Preview and export",
  "common-questions": "Common questions",
} as const;

const inlineLink = "rounded-sm font-medium text-accent-primary underline underline-offset-4";
const steps = "mt-5 list-decimal space-y-3.5 pl-5 leading-relaxed marker:font-semibold marker:text-accent-primary [&>li]:pl-1";

function GuideSection({ id, children }: { id: keyof typeof topics; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-2xl border border-panel-border bg-panel p-5 sm:p-7">
      <h2 id={id} tabIndex={-1} className="scroll-mt-28 rounded-sm text-2xl font-semibold tracking-tight md:scroll-mt-22">
        {topics[id]}
      </h2>
      <div className="mt-3 max-w-[65ch] text-md leading-relaxed text-text-muted [&_strong]:font-semibold [&_strong]:text-foreground">
        {children}
      </div>
    </section>
  );
}

function Question({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group border-b border-panel-border last:border-b-0">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-sm py-3 font-semibold text-foreground hover:text-accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-primary [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden="true" className="mr-1 size-2 shrink-0 rotate-45 border-r-2 border-b-2 border-current group-open:rotate-225" />
      </summary>
      <p className="pb-4 pr-4">{children}</p>
    </details>
  );
}

export default function DocsPage() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <SiteHeader current="/docs" />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl scroll-mt-28 px-4 py-9 sm:px-7 sm:py-12 md:scroll-mt-22 lg:px-10 lg:py-14">
        <div className="max-w-(--container-xl)">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Builder help</h1>
          <p className="mt-3 text-lg leading-relaxed text-text-muted">
            Start with a small edit or choose the task you need help with.
          </p>
        </div>

        <div className="mt-7 grid min-w-0 gap-5 sm:mt-9 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-8">
          <nav aria-labelledby="guide-topics" className={`${sidebarStyles.scrollArea} self-start rounded-2xl border border-panel-border bg-panel p-3 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)]`}>
            <h2 id="guide-topics" className={`${sidebarStyles.title} px-2 pt-1 pb-2`}>Jump to</h2>
            <ul className="grid list-none grid-cols-2 gap-1 border-t border-panel-border pt-2 lg:grid-cols-1">
              {Object.entries(topics).map(([id, label]) => (
                <li key={id} className="min-w-0">
                  <a href={`#${id}`} className="flex min-h-11 items-center rounded-md px-2 py-1.5 text-sm font-medium leading-snug text-text-muted hover:bg-accent-soft hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent-primary">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0 space-y-5">
            <GuideSection id="first-edit">
              <p>A Text block is an editable piece of writing on your page.</p>
              <ol className={steps}>
                <li><Link href="/builder" className={inlineLink}>Open the builder</Link>. On your first visit you’ll see an example page you can edit. If you have a draft, the builder opens it.</li>
                <li>Double-click the sample text to type directly on the page. Select words to open the formatting toolbar with <strong>Bold</strong>, <strong>Italic</strong>, and <strong>Link</strong>. Formatting appears as you edit. Click outside the editor or press Ctrl+Enter or Command+Enter to save. Press Escape to cancel the edit.</li>
                <li>In <strong>Add blocks</strong>, choose <strong>Text</strong> to insert another block.</li>
              </ol>
              <p className="mt-5 rounded-lg border border-panel-border bg-background px-4 py-3 text-sm">
                On a tablet or phone with the sidebars hidden, open <strong>Tools</strong>. Choose <strong>Build</strong> to add blocks or <strong>Edit</strong> for settings.
              </p>
            </GuideSection>

            <GuideSection id="arrange-blocks">
              <ul className="list-disc space-y-3.5 pl-5 marker:text-accent-primary [&>li]:pl-1">
                <li>With a mouse or pen, drag a block up or down. An outlined preview shows how the block fits at the new position. Release it there to move the block.</li>
                <li>On a touchscreen, tap the block to select it, then pull its <strong>Drag block</strong> handle.</li>
              </ul>
              <p className="mt-5">Open <strong>Layers</strong> to select text blocks, move them up or down, or delete them with the trash button.</p>
            </GuideSection>

            <GuideSection id="change-the-look">
              <dl className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-panel-border bg-background p-4">
                  <dt className="font-semibold text-foreground">Whole page</dt>
                  <dd className="mt-1.5">In <strong>Page settings</strong>, open <strong>Layout</strong> to find <strong>Page padding</strong> for space at the page edges, <strong>Gap between blocks</strong> for space between blocks, and <strong>Content area</strong> for the maximum width. Use <strong>Defaults</strong> for fonts and colors.</dd>
                </div>
                <div className="rounded-lg border border-panel-border bg-background p-4">
                  <dt className="font-semibold text-foreground">One block</dt>
                  <dd className="mt-1.5">Select a Text block. Choose a paragraph or heading under <strong>Text type</strong> and set the overall weight with <strong>Block font weight</strong>. <strong>Use type defaults</strong> restores its starting size, weight, and line height on all devices. Open <strong>For review</strong> to adjust line height or <strong>Spacing</strong> to set padding and margins.</dd>
                </div>
              </dl>
              <p className="mt-4">For padding and margins, use <strong>All sides</strong> for even spacing or <strong>Each side</strong> to adjust the top, right, bottom, and left separately.</p>
            </GuideSection>

            <GuideSection id="preview-and-export">
              <ol className={steps}>
                <li>Choose <strong>Preview</strong> to see the page with the editing controls hidden.</li>
                <li>Check <strong>Desktop</strong>, <strong>Tablet</strong>, and <strong>Phone</strong> to see how the page fits. Choose <strong>Edit</strong> when you want to make more changes.</li>
                <li>Choose <strong>Export</strong>, then <strong>Download page</strong> to save a web page file (.html). Open it in your browser to view it. To share it online, you’ll need to upload the file to a web hosting service.</li>
              </ol>
            </GuideSection>

            <GuideSection id="common-questions">
              <Question title="Can I start with a blank page?">
                In <strong>Page settings</strong>, look under <strong>Page actions</strong> for <strong>Start blank</strong>. It clears the current page. To bring it back, use <strong>Undo</strong> or pick the previous version in <strong>History</strong>.
              </Question>
              <Question title="Why is there space around my full-width page?">
                Open <strong>Page settings</strong>, then <strong>Layout</strong>. Set <strong>Content area</strong> to <strong>Full width</strong> and set <strong>Padding</strong> to zero on all sides. If a single block still has extra room, check its <strong>Spacing</strong>.
              </Question>
              <Question title="Where is my draft saved?">
                The builder saves your draft in this browser. Return using the same browser and device to pick up where you left off. Clearing your browser’s site data also clears your draft.
              </Question>
              <Question title="What happens when I open an older draft?">
                The current builder opens the draft’s Text blocks and their settings. Text from inside older layouts appears directly on the page. A draft with no Text opens empty.
              </Question>
              <Question title="Why do the Projects cards open the same draft?">
                The <strong>Projects</strong> screen shows example projects. All <strong>Edit site</strong> links open the same draft saved in your browser.
              </Question>
              <Question title="Can I undo changes after refreshing?">
                Yes. Open <strong>History</strong> and choose an earlier version. The builder keeps up to 10 versions, including the current one, when you reload. While the editor stays open, it keeps every version from that editing session.
              </Question>
            </GuideSection>

            <p className="px-1 text-sm leading-relaxed text-text-muted">
              Want a quick overview? <Link href="/about" className={inlineLink}>See how the builder works</Link>.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
