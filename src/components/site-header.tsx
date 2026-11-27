import Link from "next/link";

const destinations = [
  { href: "/", label: "Home" },
  { href: "/about", label: "How it works" },
  { href: "/docs", label: "Docs" },
  { href: "/dashboard/projects", label: "Projects" },
] as const;

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-primary";

export default function SiteHeader({ current }: { current: (typeof destinations)[number]["href"] }) {
  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-panel-border bg-panel/95 backdrop-blur-sm">
      <a href="#main-content"
        className="sr-only rounded-md bg-panel px-3 py-2 text-sm font-semibold text-foreground focus:not-sr-only focus:absolute focus:left-3 focus:top-2 focus:outline-2 focus:outline-accent-primary"
      >
        Skip to content
      </a>
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-3 py-2 sm:px-5 md:min-h-header-h md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <Link href="/" aria-label="Aether Studio home"
          className={`flex min-w-0 items-center gap-2 justify-self-start rounded-lg text-sm font-semibold text-foreground ${focusRing}`}
        >
          <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent-primary text-lg text-accent-foreground">Æ</span>
          <span className="truncate">Aether Studio</span>
        </Link>

        <nav aria-label="Main navigation" className="col-span-2 row-start-2 grid grid-cols-[repeat(4,auto)] gap-1 border-t border-panel-border pt-2 md:col-span-1 md:col-start-2 md:row-start-1 md:flex md:gap-1.5 md:border-0 md:pt-0">
          {destinations.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={href === current ? "page" : undefined}
              className={`flex min-h-9 items-center justify-center whitespace-nowrap rounded-lg border px-1.5 text-xs font-semibold transition-colors sm:px-2.5 ${focusRing} ${
                href === current
                  ? "border-accent-primary/35 bg-accent-primary/10 text-accent-primary"
                  : "border-transparent text-text-muted hover:bg-accent-soft hover:text-foreground"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>

        <Link href="/dashboard"
          className={`col-start-2 row-start-1 flex min-h-9 items-center justify-self-end whitespace-nowrap rounded-lg bg-accent-primary px-3 text-xs font-semibold text-accent-foreground hover:bg-accent-primary/90 md:col-start-3 ${focusRing}`}
        >
          Open builder
        </Link>
      </div>
    </header>
  );
}
