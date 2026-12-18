import { INSPECTOR_TITLES } from "../builder/_builder/state/builder-labels";
import type { Metadata } from "next";
import Link from "next/link";
import DirectionArrow from "@/components/icons/direction-arrow";
import PageFrameIcon from "@/components/icons/page-frame-icon";
import SiteHeader from "@/components/site-header";

export const metadata: Metadata = {
  title: "How it works | Aether Studio",
  description: "Start with a sample portfolio and make it yours in the Aether Studio builder.",
};

const steps = [
  {
    title: "Choose a sample or blank page",
    icon: "M5 4h14v16H5zM5 9h14M8 6.5h.01",
    instructions: (
      <>
        Your first visit opens a sample portfolio. For an empty page, go to <strong>Page settings</strong>,
        find <strong>{INSPECTOR_TITLES.titleAndReset}</strong>, and choose <strong>Start blank</strong>.
      </>
    ),
  },
  {
    title: "Edit and arrange text",
    icon: "m4 16-.8 4.8L8 20l11-11-4-4L4 16Zm9-9 4 4m0-8 4 4-2 2",
    instructions: (
      <>
        Double-click the sample text to edit it on the page. Choose <strong>Text</strong> under <strong>Add blocks</strong> to write more.
        Drag text blocks on the page to rearrange them.
      </>
    ),
  },
  {
    title: "Style a block",
    icon: "M4 6h7m4 0h5M4 18h3m4 0h9M13 4v4M9 16v4M4 12h12m4 0h.1M18 10v4",
    instructions: (
      <>
        Select a Text block and open <strong>{INSPECTOR_TITLES.typography}</strong> to choose a font.
        Use <strong>{INSPECTOR_TITLES.spacing}</strong> to adjust the space inside and around the block.
      </>
    ),
  },
];

function PortfolioExample() {
  return (
    <figure>
      <div aria-hidden="true" className="overflow-hidden rounded-2xl border border-panel-border bg-panel shadow-sm">
        <div className="flex items-center gap-2 border-b border-panel-border px-4 py-3 text-sm font-medium">
          <PageFrameIcon />
          Sample portfolio
        </div>
        <div className="grid min-[440px]:grid-cols-[minmax(0,1fr)_8.25rem] lg:grid-cols-[minmax(0,1fr)_9rem]">
          <div className="self-stretch bg-background p-3 sm:p-5">
            <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 rounded-xl border border-panel-border bg-panel px-3 py-5 text-center sm:px-4">
              <div className="relative w-full rounded-md border border-accent-primary bg-accent-primary/5 px-2.5 py-1.5">
                <span className="absolute -top-2.5 left-2 rounded-sm bg-accent-primary px-1.5 text-[10px] font-medium leading-4 text-accent-foreground">
                  Text
                </span>
                <p className="text-sm font-medium sm:text-base">Designer and maker. Here’s a little of what I do.</p>
              </div>
            </div>
          </div>
          <div className="hidden min-w-0 flex-col gap-3 border-l border-panel-border px-3 py-5 min-[440px]:flex">
            <span className="text-sm font-semibold">Text</span>
            <span className="text-xs font-medium text-accent-primary">Edit text on canvas</span>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-sm text-text-muted">
        Double-click a Text block to edit it on the page.
      </figcaption>
    </figure>
  );
}

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader current="/about" />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl scroll-mt-28 px-4 py-8 sm:px-6 sm:py-12 md:scroll-mt-20 lg:px-8">
        <div className="grid items-center gap-8 md:grid-cols-2 lg:gap-14">
          <div className="flex flex-col items-start">
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">How it works</h1>
            <p className="mt-4 max-w-(--container-md) text-base leading-relaxed text-text-muted sm:text-lg">
              Build a page to show your work. Write about your work and style the text as you go.
            </p>
            <Link href="/builder"
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent-primary px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-primary"
            >
              Open builder
              <DirectionArrow direction="right" />
            </Link>
          </div>

          <PortfolioExample />
        </div>

        <section aria-labelledby="first-page-heading" className="mt-10 border-t border-panel-border pt-7 sm:mt-14 sm:pt-9">
          <h2 id="first-page-heading" className="text-2xl font-semibold tracking-tight">Build your first page</h2>
          <ol role="list" className="mt-5 grid overflow-hidden rounded-2xl border border-panel-border bg-panel md:grid-cols-3">
            {steps.map(({ title, icon, instructions }) => (
              <li key={title} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 border-b border-panel-border p-4 last:border-b-0 sm:p-5 md:flex md:flex-col md:border-r md:border-b-0 md:last:border-r-0">
                <div aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-lg bg-accent-soft text-accent-primary">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <path d={icon} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-text-muted [&_strong]:font-semibold [&_strong]:text-foreground">
                    {instructions}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="draft-heading" className="mt-6 rounded-xl border border-panel-border bg-panel p-4 sm:p-5">
          <h2 id="draft-heading" className="font-semibold">How drafts save in your browser</h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-text-muted">
            Aether Studio saves your draft as you work. Reopen the builder in the same browser to continue editing.
          </p>
          <Link href="/docs"
            className="mt-3 inline-flex min-h-9 items-center rounded-md text-sm font-semibold text-accent-primary underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-primary"
          >
            Get step-by-step help
          </Link>
        </section>
      </main>
    </div>
  );
}
