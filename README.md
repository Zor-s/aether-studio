# Aether Studio

Aether Studio is a page builder in development. The current focus is Text blocks. You can edit and style text on the canvas, preview the page at different screen sizes, and download it as HTML. Drafts save in your browser.

## Run locally

Use Node.js 20.9 or later and npm. Install dependencies and start the server from the repository root.

```sh
npm ci
npm run dev
```

Open [the builder](http://localhost:3000/builder), [Projects](http://localhost:3000/projects), or [Builder Help](http://localhost:3000/docs). The builder entry is [`src/app/builder/page.tsx`](src/app/builder/page.tsx), and the home page is [`src/app/page.tsx`](src/app/page.tsx).

## Check changes

```sh
npm test
npx tsc --noEmit
```

`npm test` runs the tests in [`tests/`](tests/) with Node’s built-in test runner.

## Documentation

- [Follow a builder action through the code](docs/architecture.md#follow-a-builder-action)
- [Architecture and development guide](docs/architecture.md)
- [Builder UI guide](docs/ui-documentation.md)
- [Original roadmap for hosting, cloud backups, and other future work](docs/plan.md)
