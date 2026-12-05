# Aether Studio Architecture & Development Guide

Aether Studio is a page builder in development. The current focus is making Text blocks easy to add, edit, style, and arrange. The builder saves drafts in the browser, previews pages at different widths, and exports HTML. The HTML compilation API also supports legacy layouts.

The [original roadmap](plan.md) records future work such as account and project storage, cloud draft backups, asset uploads, and hosting.

---

## 1. Project Directory Structure

- [`src/app/`](../src/app/) contains the App Router pages. [`/builder`](../src/app/builder/page.tsx) opens the editor, [`/projects`](../src/app/projects/page.tsx) shows sample projects, `/about` is the walkthrough, and `/docs` is Builder Help.
- The builder route renders [`builder-workspace.tsx`](../src/app/builder/_builder/builder-workspace.tsx), which connects the screen to the editor actions. Its [private folder](../src/app/builder/_builder/) groups the builder code by task.
- [`src/app/projects/_components/`](../src/app/projects/_components/) contains the project cards and dialogs. [`src/components/`](../src/components/) holds shared UI, including the sidebar stylesheet used by the builder and Builder Help.
- [`src/lib/compiler/`](../src/lib/compiler/) turns a saved page into HTML and shares style tokens with the canvas.
- [`src/types/builder.ts`](../src/types/builder.ts) defines the page and block contracts. [`tests/`](../tests/) holds the regression suite.

| Builder folder | What to look for |
| --- | --- |
| [`canvas/`](../src/app/builder/_builder/canvas/) | Drawing the page, typing directly on it, resizing, selecting, and dragging blocks |
| [`panels/`](../src/app/builder/_builder/panels/) | Add Text, Layers, the settings inspector, and the mobile Tools drawer |
| [`toolbar/`](../src/app/builder/_builder/toolbar/) | Device and Preview controls, History, the Export button, and notifications |
| [`state/`](../src/app/builder/_builder/state/) | Sample content and settings, editor actions, block changes, and undo/redo |
| [`persistence/`](../src/app/builder/_builder/persistence/) | Draft validation, browser storage, recovery, and cross-tab sync |
| [`export/`](../src/app/builder/_builder/export/) | Preparing HTML, the download dialog, and saving the HTML file |

### Follow a builder action

Start at [`builder-workspace.tsx`](../src/app/builder/_builder/builder-workspace.tsx) to see how the screen connects to the editor. Then pick one action to follow.

| What you do | Where to start | What the code changes |
| --- | --- | --- |
| Click **Add Text** | [`left-sidebar.tsx`](../src/app/builder/_builder/panels/left-sidebar.tsx) | The button asks the editor to add a paragraph to the page's list. |
| Double-click a paragraph and type | [`canvas-element-renderer.tsx`](../src/app/builder/_builder/canvas/canvas-element-renderer.tsx) | The paragraph opens [`inline-text-editor.tsx`](../src/app/builder/_builder/canvas/inline-text-editor.tsx). The typing box updates with each keystroke, and clicking away records one edit. |
| Drag a paragraph | [`use-canvas-drag.tsx`](../src/app/builder/_builder/canvas/use-canvas-drag.tsx) | The screen shows a temporary position while you drag. A valid drop changes the order in the page's list. |
| Change a paragraph's text size | [`style-inspector-tab.tsx`](../src/app/builder/_builder/panels/right-sidebar/style-inspector-tab.tsx) | The settings panel updates the selected paragraph's style, and the canvas draws it at the new size. |

These actions go through [`use-canvas-state.ts`](../src/app/builder/_builder/state/use-canvas-state.ts) to [`editor-history.ts`](../src/app/builder/_builder/state/editor-history.ts), which updates the page and keeps the previous version for Undo. [`workspace-canvas.tsx`](../src/app/builder/_builder/canvas/workspace-canvas.tsx) draws the current version, and [`use-sync-state.ts`](../src/app/builder/_builder/persistence/use-sync-state.ts) saves the draft and recent history in the browser.

---

## 2. Edit, Preview, and Export

1. Editing updates the browser’s page state. Autosave writes the draft to local storage and coordinates changes with other open builder tabs.
2. Preview compiles the page in the browser and renders it inside the canvas iframe.
3. Export requests HTML from [`POST /api/publish`](../src/app/api/publish/route.ts), with local compilation as a fallback. **Download page** saves the resulting HTML file.

---

## 3. Technology Stack Best Practices

### A. Next.js 16 App Router & Proxy Boundaries
- [`next.config.ts`](../next.config.ts) permanently redirects `/dashboard` to `/builder` and `/dashboard/projects` to `/projects`, preserving query parameters. Browser drafts are scoped to the site origin, so the new builder path can read existing drafts.
- [`src/proxy.ts`](../src/proxy.ts) matches `/builder` and `/projects` and currently passes requests through. Next.js 16 uses the `proxy.ts` convention for request interception.
- **Node.js Runtime by Default**: Unlike earlier versions where middleware ran on Edge, Proxy defaults to the Node.js runtime. This allows imports of standard Node modules directly in `proxy.ts`, but care must be taken to keep execution overhead minimal.
- **Keep Matchers Declarative**: Matchers in the proxy `config` must remain static arrays of strings so they can be parsed at build-time.

### B. Local-First State & Synchronization
- **Canvas Debouncing**: Debounce canvas state writes to `localStorage` at 100ms on the main thread to ensure smooth drag-and-drop frames.
- **Draft storage.** The builder uses one draft per browser profile and site origin. The `aether_canvas_sync` broadcast channel shares saved versions between tabs. Pending writes flush on page hide, hidden visibility, and unmount.
- **Undo/Redo & Time-Travel Engine**: `state/editor-history.ts` is a pure reducer owning block snapshots, page settings, selection IDs, and history position as one atomic state. Actions operate on the latest state, including repeated shortcuts before a render. Equal patches, missing targets, invalid jumps, and movement boundaries add no entries. Continuous edits to the same text/color field coalesce within 750ms; discrete structural/layout changes remain separate, and undo/redo or selection changes end grouping. A new edit after undo discards the abandoned redo branch. In-session retention is uncapped, with unchanged blocks shared by reference; persistence saves at most 10 states. Page settings travel with blocks through undo/redo. Hydration and incoming external snapshots use `initializeHistory(elements, settings)` to reset the baseline atomically; equal restores preserve existing local history. Recent history survives refresh/reopening; changed external edits intentionally establish a fresh local baseline to avoid undoing another tab's changes.
- **History Menu & Notifications**: `history-menu.tsx` portals its menu to `document.body` above the canvas, positions it within the viewport, and handles outside clicks, Escape, and keyboard navigation. Labels use shared equality checks and ID maps, and are computed only while open. Undo, redo, and history jumps produce no toasts. Other notifications deduplicate by message/type and retain at most three visible items, with cleaned-up dismiss timers. Success/info use polite status announcements; warnings use alerts.
- **Sync Loop Prevention**: `use-sync-state.ts` keeps stable subscriptions and records received snapshots before applying them. Initial defaults and inbound snapshots are never echoed as fresh local edits. Local version reservation happens immediately; serialization, local storage, and broadcasts run after a 100ms debounce. Invalid/stale messages, unavailable BroadcastChannel, and restricted local storage are guarded. Cross-tab history resets occur once per accepted changed snapshot. Versions compare `(timestamp, sourceId)` so edits in the same millisecond converge deterministically. Per-tab source IDs are created on mount and stored alongside `aether_canvas_timestamp` as `aether_canvas_source_id`. Legacy messages without a source ID remain supported. An accepted winning draft repairs older shared storage using its original version, without rebroadcasting.
- **Device styles.** The canvas resolves `mobile` and `tablet` overrides for the measured preview width. The compiler emits media queries targeting element IDs for Preview and export.
- **Layers.** The panel shows a flat list of Text blocks in page order. Selection stays synchronized with the canvas. Renaming, duplication, deletion, and reordering use the editor’s history.

### B.0 Selection and Layer Deletion

`CanvasSelectionOverlay` renders a fixed body portal with the grip at the selected block’s left side and a vertical action rail at its right. The controls use the frame gutters when space allows and clamp to the visible canvas near a viewport edge. When a new block attaches its ref after the toolbar effect, setup waits one frame. The toolbar repositions on scrolling, resizing, and block animations. The grouped move buttons use sibling order to disable unavailable directions. Duplicate reveals the selected copy and moves focus to it when invoked from the canvas. Portal events stop propagation during actions. The toolbar sits below drawers and dialogs.

`LeftSidebar` passes the same `handleDeleteElement` callback to `ComponentTree` in desktop and mobile routes. Flat Text rows live in `layer-tree-node.tsx`; each row includes a persistent named delete control and supports Delete/Backspace only when the row itself owns keyboard focus. Deletion uses the shared history operation and preserves undo. Hover labels use the shared friendly block names. History arrows share `icons/history-action-icon.tsx` so undo and redo cannot drift into disconnected shapes.

`globals.css` defines the editor layers from bottom to top: isolated canvas, selection toolbar, editor chrome, drag preview, drawer backdrop and drawer, popups, dialogs, and toasts. `AnchoredPopup` serves inspector dropdowns, font search, and the color picker. It mounts to the body on desktop or directly inside the open drawer, outside the scroll and overflow wrappers. The drawer animates its left position so fixed popups still use viewport coordinates. Popups flip and scroll within the available space, reposition on scrolling and viewport changes, and close when the trigger is hidden or leaves its scroll area. Escape restores trigger focus and stops before reaching the drawer. The History menu uses the same popup layer and retains its own keyboard controls. The shared color picker uses one color model for the preview, swatches, controls, and formatted value. A typed draft stays local until Apply or Enter validates it. Pointer capture handles saturation and brightness, and native range controls handle hue and opacity. Channel edits preserve the underlying RGB value at zero opacity.


### B.1 Shared Application Appearance

`src/components/theme-provider.tsx` owns the document-wide light/black theme. The root layout initializes the saved/system preference before paint, and the client provider subscribes to explicit toggles, cross-tab storage events, and system appearance changes. The builder consumes `useTheme()` instead of maintaining a route-local theme effect. Storage failures do not prevent appearance changes.

Application surfaces use neutral semantic tokens in `globals.css`; authored portfolio brand tokens remain scoped to the device frame and compiler. Tailwind v4 color aliases use `@theme inline`, and type scales use `--text-*`. The workspace backdrop follows application appearance, with `.light` restricted to the authored page content. The inline formatting toolbar and link form read the application theme from `useTheme()` and scope its dark tokens to their own controls. Do not globally restyle portfolio renderers to match editor chrome.

### B.2 Builder Presentation and Export Boundary

Aether Studio pairs familiar interaction patterns with its own visual design. Selection, in-place editing, keyboard access, and undo should behave predictably. Use original presentation where it clarifies a website-builder task, such as showing where a responsive setting applies and which values it inherits.

Text is the first example. A single click selects the block. Double-click uses a DOM range to locate the caret even inside a formatted word. Enter on a focused block and the selected block’s Edit text on canvas action also open the editor. The editable surface uses native selection and displays bold, italic, and link underlining immediately. The workspace suppresses block highlights and move controls while editing. Each session commits text and formatting together as one undoable change. The reducer checks both the original string and formatting before applying an edit.

`use-inline-text-surface.ts` maintains the draft and its local undo history. `inline-text-dom.ts` maps native selection to string offsets and restores it after rendering shared text runs or returning from the toolbar. The editor checks keyboard selections on key release so the formatting buttons are available on the next Tab. Where supported, a CSS custom highlight keeps the selected words visible when focus moves to the link address. The editor uses native selection in browsers without custom highlights. The editor inserts pasted text and line breaks as plain text and waits for input composition to finish before reconciling the DOM. The saved representation remains a plain string and formatting ranges, which the canvas and export already consume.

`state/builder-labels.ts` is the source of friendly editor names; stored `CanvasElement.type` values remain unchanged. The desktop and mobile galleries retain their card layout, search, and filters. Text is the sole card under All and Content. Selecting Text in the gallery or through the blank canvas Add block menu uses the same action. The factory creates a root `paragraph` block. Inspector `visual-choice.tsx` provides labeled, pressed-state visual choices without changing style keys or values.

`textRole` chooses the semantic HTML tag for the Text block at every device size. `src/lib/text-presentation.ts` defines the role typography and the unitless line-height choices used by the inspector, canvas, and compiler. The first role change drops the legacy starter size on blocks with no saved role and a 14.5 or 16 px base size. It also drops the old regular weight when paired with the 16 px size. The change is undoable and preserves device overrides. **Use type defaults** clears size, weight, and line height across the base, tablet, and phone styles. Responsive line height cascades through the same style model as size and weight. Older Text with no selected role renders as a paragraph. The renderer uses the authored color alpha directly.

The canvas and compiled Text use the same alignment, spacing tokens, and fallback border values. The compiler writes authored base alignment and valid spacing directly to the Text element. Its media rules cover responsive settings, including enabling a border at a narrower size when an older draft omits its width or color.

`src/lib/text-marks.ts` stores inline formatting as ranges indexed into the plain text. It adjusts those ranges after edits, validates link addresses and saved range boundaries, and supplies matching text runs to the canvas and compiler. The inline Link form keeps focus inside the editing session on pointer presses within the form. Validation returns focus to the address and associates the error with the field while preserving the draft and selection. The compiler escapes the text and link attributes and groups adjacent formatted runs within a single anchor. Draft recovery and undo snapshots keep validated roles and ranges.

`usePublishState` reports that the HTML is ready after server or local compilation succeeds. `PublishModal` shows the **Download page** action, and [`download-page.ts`](../src/app/builder/_builder/export/download-page.ts) saves the file through a temporary Blob URL. Closing an export or starting a newer request invalidates older asynchronous results.

The desktop inspector and mobile Tools drawer use the same page and block panels. The page panel shows Layout first, followed by Defaults, a Page details disclosure, and separate Page actions. Text shows Typography immediately, followed by independent For review, Spacing, and Border disclosures. For review starts collapsed and contains the responsive line-height control. The size menu derives its labels from the shared typography scale. The panel header identifies the selection and gives access to inline editing and Page settings.

The page's padding and each block's padding and margin use the shared `src/lib/spacing.ts` helpers. An explicit setting is a single string containing either a linked token (`all space-sm`) or four tokens in top, right, bottom, left order. Each responsive override replaces the whole spacing setting, so clearing it restores the matching wider layout without leaving sides behind. Legacy tokens keep their original geometry and continue through local drafts, undo history, and export without migration. Editor and compiler share the calculations for Text margins and page edge padding.

The builder header is a workspace toolbar. It links to Projects and groups viewport, history, and export actions. The editor groups the canvas and desktop inspector in a rounded panel beneath the draft title. Preview moves the title into the toolbar and dedicates the workspace to the device frame. Public navigation lives outside the workspace. Narrow layouts keep a second row for the device controls and History and expose the editing drawer through Tools. The drawer restores focus to Tools on close, closes at the desktop breakpoint, and is unavailable in Preview. Home, How it works, Docs, and Projects share `SiteHeader` with a consistent link order, a route-specific `aria-current` marker, and a separate Open builder link. Narrow screens keep every destination visible on a second row. Each route provides the Skip to content target.

How it works and Builder Help are static App Router pages with their own metadata and links to each other. How it works illustrates a selected Text block and walks through editing, preview, and export. Builder Help uses native links to jump to focusable headings and native disclosures for common questions.


### C. Sample Projects and Roadmap Scaffolding

Projects displays sample cards, domains, and analytics. Card creation and domain edits are held in that screen’s React state. Each **Edit site** link opens `/builder`, which restores the browser’s draft.

The [original roadmap](plan.md) describes account storage, cloud backups, uploads, hosting, edge routing, and forms. The upload route, worker entry points, and database, KV, R2, and telemetry modules are scaffolding for that future work.

---

## 4. Codebase Maintainability & Scalability Guidelines

As the codebase approaches larger sizes, maintain strict separation of concerns:

### 1. Zero Dependency Coupling in Shared Libraries
Keep the shared logic in [`src/lib/`](../src/lib/) independent of UI components. The [compiler](../src/lib/compiler/index.ts) turns page data into HTML without needing the DOM.

### 2. Centralized Style Scale Maps
Keep the authored spacing, typography, border, and layout tokens shared between the editor and compiler in [`src/lib/compiler/style-maps.ts`](../src/lib/compiler/style-maps.ts).

### 3. Shared UI Sub-components via Colocation
Reusable UI patterns that appear in more than one component **must** be extracted to a shared sub-component rather than copy-pasted:
- [`FontPicker`](../src/app/builder/_builder/panels/right-sidebar/font-picker.tsx) gives Page settings and Text typography the same searchable list and dropdown behavior.
- Page-specific modals live by their routes. The builder owns the export state and passes it to [`PublishModal`](../src/app/builder/_builder/export/publish-modal.tsx).

### 4. Hook State Helpers
Use [`useCanvasState`](../src/app/builder/_builder/state/use-canvas-state.ts) to dispatch editor actions. The [history reducer](../src/app/builder/_builder/state/editor-history.ts) restores selection along with the page and blocks during history navigation.

### 5. Deterministic Text Style Compilation

The Text renderer and HTML compiler share typography and spacing tokens. The editor preview and export both compile the flat Text document. The shared compiler and schema still interpret legacy block types for existing compilation API callers.

---

## 5. Coding Practices & Clean Code Guidelines

To keep the codebase readable, performant, and maintainable as it grows, adhere to the following rules:

### A. Strict Type Safety
- **No Implicit `any`**: Ensure `tsconfig.json` has `strict: true` active. Avoid using `any` types; prefer generics or `unknown` with type guards.
- Define contracts for data the builder writes to browser storage, receives from other tabs, and sends to the compiler.
- **Discriminated Unions**: Use discriminated unions for action handlers and state reducer actions to prevent invalid state configurations.

### B. React Component Architecture
- **Server Components by Default**: All layout and page templates must be Server Components. Use Client Components (`"use client"`) only for visual builder canvas elements, custom inputs, modal interactions, or browser-only hooks (e.g. `useEffect`, `useState`).
- **Colocate Assets**: Store page-specific sub-components, types, tests, and utility functions in the same directory as their main component (colocation) rather than using a global dump folder.
- **Keep Components Focused**: Keep individual React components under 200 lines. Break large UI panels into sub-components, separating presentation layout from logical canvas state handlers.
- **State and Ref Synchronization (React 19)**: Avoid calling state setters synchronously inside `useEffect` bodies, as this triggers cascading renders. Instead, adjust state during rendering or use event handlers. Do not read or write ref values (`ref.current`) during rendering; update refs in effects (`useEffect`) or in event handlers to keep render methods pure.

### C. Styling Rules
- **No Ad-Hoc Tailwind Arbitrary Values**: Avoid values like `bg-[#f0f0f0]` or `w-[113px]`. Use standardized theme tokens (e.g. `bg-slate-900`, `w-28`) mapped to your design variables, ensuring visual design consistency.
- **Pure CSS Overrides**: Custom customer overrides on portfolios are compiled and dynamically written into inline HTML styles as computed token variables (e.g., `style={{ '--accent-color': userChoice } as React.CSSProperties}`).

### D. Resilient Error Boundaries & Fallbacks
- Validate recovered drafts before applying them to the canvas. Handle restricted storage and unavailable broadcast channels so editing can continue.
- Fall back to local HTML compilation if the export request fails. If both compilation attempts fail, close the dialog and show a warning.

### E. Environment Variable Validation
The local builder runs with the setup in the [README](../README.md). Cloud credentials belong to the future integrations in the [roadmap](plan.md).

### F. API Route Design & Consistent Responses
- **Uniform JSON Envelope**: Ensure all route handlers and server actions return responses wrapped in a uniform contract structure:
  ```ts
  interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: {
      message: string;
      code: string;
    };
  }
  ```
- **Proper HTTP Status Codes**: Explicitly return correct HTTP response statuses (`200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `500 Server Error`) instead of wrapping failures in 200 responses.

### G. Testing the Builder

- Run `npm test` for the Node test suite in [`tests/`](../tests/). It covers the editor reducer and history, drag behavior, draft synchronization, responsive styles, and HTML compilation.
- Run `npx tsc --noEmit` to check application types. Use `npm run dev` to check canvas interactions and the resulting Preview in a browser.

---

## 6. Clean Coding Principles & Naming Conventions

To guarantee consistency across all modules and contributors, follow these naming conventions and design principles strictly:

### A. Naming Conventions

| Category | Convention | Examples |
| :--- | :--- | :--- |
| **Variables & Functions** | `camelCase` | `canvasState`, `compileLayout`, `handleSync()` |
| **React Components** | `PascalCase` | `VisualCanvas`, `BuilderNavbar`, `SettingsPanel` |
| **TS Types & Interfaces** | `PascalCase` | `CanvasStateProps`, `RegistryMap`, `ApiResponse` |
| **Constants & Env Vars** | `UPPER_SNAKE_CASE` | `MAX_RETRY_LIMIT`, `DATABASE_URL`, `DEBOUNCE_MS` |
| **Files & Folders** | `kebab-case` | `subdomain-router`, `upload-url`, `isomorphic-dompurify` |
| **Boolean Flags** | Prefix with indicator | `isPublished`, `hasChanges`, `shouldSync`, `canEdit` |

- **Descriptive & Non-Ambiguous Names**: Avoid naming things `temp`, `data`, or `obj`. Use descriptive names like `draftPayload`, `nodeElementMap`, or `pendingSyncTimer`.
- **Next.js Conventions**: Next.js App Router folders use directory structures corresponding to URLs, containing lower-case framework files (`page.tsx`, `layout.tsx`, `route.ts`). Keep custom client components and business hooks in `components/` and `lib/` to avoid polluting the route folders.

### B. Core Coding Principles

#### 1. Single Responsibility Principle (SRP)
Each component, module, or helper file must have exactly **one reason to change**.
- **Bad**: A React component that manages UI layout, makes database queries, and compiles HTML directly in its body.
- The builder route renders the workspace, `useCanvasState` handles editor state, and the [compiler](../src/lib/compiler/index.ts) produces HTML.

#### 2. DRY (Don't Repeat Yourself)
Avoid duplicating business logic. If a function or configuration (e.g. Turnstile token validation or pre-signed URL headers) is used in multiple routes or scripts, abstract it into the `lib/` directory or share the contract interfaces.

#### 3. KISS (Keep It Simple, Silly)
Avoid over-engineering canvas tree manipulation algorithms or rendering pipelines. Optimize for readable, standard TypeScript operations (like array mapping or recursive node searches) before writing complex custom data structures, unless performance metrics explicitly dictate it.

#### 4. YAGNI (You Aren't Gonna Need It)
Do not build complex features (such as custom sub-routing configurations or multi-datacenter replication APIs) until there is a clear requirement. Keep code focused on fulfilling the current phase requirements without adding unrequested abstraction layers.

#### 5. Principle of Least Privilege
Return only the data the caller needs. The export endpoint returns compiled HTML, its size, and a timestamp.



## History Regression Checks

Run `npm test` for reducer, notification, label, and two-tab synchronization regressions. Tests use Node's built-in runner and the installed TypeScript transpiler, with no extra test dependency. Coverage includes batched actions, typing/color grouping, undo/redo boundaries, branch truncation, page settings, descendant deletion, selection restoration, nested-column deletion and visible layer delete controls, retention limits, deterministic duplicate actions, notification bounds, hydration, blocked storage/channel support, debounce cleanup, stale messages, same-millisecond edits in both delivery orders, persisted convergence, and no cross-tab echo. `npx tsc --noEmit` checks the application contracts.


## Responsive Canvas and Motion

`src/lib/responsive.ts` owns the authored page breakpoints and device presets. Workspace measures the viewport before page padding and uses its effective breakpoint for rendering. The Text inspector uses the explicit toolbar device for reading and writing styles. It reports any difference between the editing scope and the rendered canvas breakpoint. Base, tablet, and phone styles cascade. Reset clears a narrower override and restores the wider value. Text inherits page font and color by default, and uses an explicit block value when available.

`CanvasDragProvider` keeps projected sorting outside history and uses CSS order to preview positions in the flat list. Drag geometry compensates for scrolling, while `use-layout-motion.ts` animates blocks between the old and new positions. A valid release commits one move. Invalid or cancelled drops leave the current order unchanged. Layers and canvas controls also support moving Text up and down.

Legacy layout compilation still uses `columns.ts` and shared style utilities to render older API inputs. The editor has no column creation or layout insertion actions.

## Canvas Highlight Ownership

The canvas uses one solid outline for the selected block. A dashed hover outline and label can suggest a target when no block is selected. The selected block keeps its outline as the pointer moves to another block. During inline editing, block highlights and the selected block toolbar are hidden. **Text formatting** floats beside the selected words. It anchors to the first visible line of the range, prefers placement above it, and falls back below or within the canvas bounds when space is tight. It stays out of the layout flow and updates when the range, canvas scroll, or editor dimensions change. Primary pointer presses in the toolbar preserve the selection. The link form temporarily takes the toolbar’s place in the editing flow. Touch devices use larger formatting targets.


## Initial Page and Draft Migration

`INITIAL_ELEMENTS` holds one Text block with sample copy. It uses the same factory defaults as newly added blocks: 16 px regular left-aligned text, inherited page font and color, zero padding and margin, and no border. The editor stores Text under the existing `paragraph` type. Its Add text reducer inserts after the selected block or at the end of the page and rejects duplicate IDs and unsupported types.

`INITIAL_PAGE_SETTINGS` sets 24 px of page padding on all sides, a 16 px gap between blocks, and a centered content area capped at 768 px. Saved drafts carry their original page and block styles. When a saved settings record has no gap field, it uses the previous 24 px fallback.

`readElements` applies the same Text-only format to older saved drafts, incoming tab updates, and every recovered history snapshot. It discards other block types and places surviving Text at the page level in the original display order, retaining IDs, copy, names, and authored styles. Missing parents and cycles in legacy data do not prevent Text recovery. A draft with zero Text opens empty. Hydration alone does not write back the filtered draft. Normal autosave persists the current Text-only content after an edit.

History recovery coalesces adjacent snapshots that become equivalent after removed blocks are filtered out. It remaps the current position and retains meaningful Text and page-setting undo and redo steps. The optional Start blank action clears the page in one undoable snapshot. The blank canvas offers Add block with Text as its sole choice.

## Persistent History (10 Saved States)

In-memory history has no entry-count cap. `history-persistence.ts` stores a versioned atomic recovery envelope (`aether_editor_history_v1`) containing at most 10 block/settings snapshots, current index, baseline label, timestamp, and writer ID. The current state plus its nearest nine undo states take priority; unused capacity retains redo states. The live array is never trimmed. Restoration resets transient selection/edit-group state and retains the saved pointer, so refreshing after Undo does not jump to the newest state. New edits still discard the abandoned redo branch.

`use-sync-state.ts` saves the envelope alongside legacy page keys inside its 100ms debounce, and flushes pending writes on pagehide, hidden visibility, and unmount. Session storage holds each tab's own recovery window; shared local storage provides reopening/new-tab fallback. Recovery chooses the newest valid version, preferring the current tab's session envelope on equal versions. Newer legacy-only saves win over stale history envelopes. Missing/invalid history falls back to the existing draft without deleting content. Quota errors warn and still attempt ordinary page saving; session recovery can remain available if shared history storage fails.

History metadata accompanies broadcasts only to repair shared recovery storage to the deterministic winning version. Receivers never merge the sender's undo stack into an active session: changed external pages establish a one-state local baseline, saved only to that tab's session cache. Equal incoming pages preserve and re-version local undo, including when an Undo save is still pending. History-only writes do not broadcast unchanged pages, and hydration never echoes. Validators reject unsupported schemas, invalid pointers, malformed snapshots, and records over 10 entries.

Tests cover uncapped live history, the capped recovery window, refresh before debounce, restored undo and redo positions, settings snapshots, branch truncation, damaged or older records, storage quota failures, separate tab histories, and same-millisecond conflict repair.


### Consistent Saved History Names

`state/history-label.ts` is shared by HistoryMenu and persistence. Before trimming a recovery window, persistence derives the first retained entry’s action name from its preceding snapshot and stores it as `startLabel`. Refresh and repeated trimming preserve names such as **Edit text** or **Add text**. Older records without the original name display **Edit page** and retain their history position.


## Open Slot Drag Preview

Flat Text pages use the Open slot preview. Once the vertical drag threshold is crossed, the real block follows vertical pointer movement from the original grab point. The pointer handler offsets the block from its projected slot on each changed frame, including during canvas scrolling. Sorting compares the held block’s center with the original sibling centers. A four-pixel margin on either side of each boundary keeps the slot stable during small reversals. Edge auto-scroll uses the canvas scroll range measured at pickup so the moving preview cannot extend it. `CanvasOpenSlot` draws the dashed frame and left grip, with **Drop here** shown when a reorder is available. The label sits beside short text when there is room and over the frame edge for tighter or multiline blocks. Cleanup removes the temporary translation, listeners, and dragging cursor.

Legacy nested layouts use the floating card from `drag-preview.ts` while a destination that requires reparenting is indicated separately. The card clips and scales a sanitized clone and never intercepts hit testing. Successful drops use a reduced-motion-aware opacity fade.

### Builder cursor artwork

[`builder-cursors.css`](../src/app/builder/builder-cursors.css) maps the eight roles to the 24 px artwork in [`public/cursors/`](../public/cursors/). Light and dark variants follow the document’s theme class, including the cursor over the authored page in the editor. The `data-builder-cursors` scope covers the workspace, selection toolbar, History menu, and inspector popups. Native cursor keywords provide fallbacks for unavailable artwork, forced-colors mode, and devices without a fine pointer. The Preview iframe and compiler manage their own styling.

Both drag previews use the themed closed hand through the existing `canvas-dragging` class. Pointer release, cancellation, and teardown clear that class. The drop marker communicates placement.

The four drag hand PNGs adapt the [Ubuntu Yaru cursor artwork](https://github.com/ubuntu/yaru/tree/master/icons/src/cursors), © 2018 Sam Hewitt, licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Both grip shapes use the pointing hand’s fill and outline palette. Light mode uses a pale fill with a dark outline, and dark mode uses a dark fill with a pale outline. The artwork uses flat tones and keeps the same silhouettes and hotspots.

### Direction-Independent Drag Motion

Before changing the transient drag order, the provider captures sibling visual positions through `layout-motion-snapshot.ts`. The next layout effect consumes the snapshot only for the matching structural key. This preserves the visible starting point during upward sorting and rapid reversals rather than relying solely on ResizeObserver baselines. Points remain parent-relative to avoid doubled nested motion. Existing cached geometry is the fallback for undo and responsive changes. Tests cover upward/downward offsets, identical durations, in-flight reversals, scroll offsets, single consumption, and rejecting stale keys.


### Stable Nodes During Held Sorting

Held dragging keeps the renderer input in committed order. A shared projected-order map sets CSS `order` on the canvas stack, so neighboring elements move into their preview slots without React removing or reinserting those nodes during the drag. The provider applies each changed slot inside the pointer animation frame after capturing visual positions. The layout effect starts sibling motion before paint. On release the provider captures the held block’s visible position and commits the new order once. On cancellation it captures the held block and any displaced siblings and restores the original order. The block animates from its last held position, including when the order stays the same. Reduced motion skips settling and sibling animations while keeping direct pointer tracking. Tests cover grab offset, reordering in both directions, reversals, cancellation, and committing once.


## Small Component Hit Testing

`small-element-target.ts` expands dimensions under 24px to a 48px interaction band for pointer hit testing. Overlapping candidates resolve by distance to the original edge, then depth. One ResizeObserver tracks small blocks and one MutationObserver registers and removes blocks. Pointer movement measures only small candidates once per animation frame.

The larger pointer target is invisible. The canvas outline, hover label, and selection toolbar use the measured block bounds, so a small difference in font size cannot cause the outline to jump to the hit-target size. The inline editing outline still follows the text wrapping area inside any block padding.

Nearby clicks select their block; mouse/pen pointer-down uses the existing shared drag path, while touch can scroll and select on tap. Direct leaf hits and editor controls bypass fallback selection, layout surfaces only consider their own descendants, and overflow clipping is honored. Post-drag click suppression is shared with native block interactions. A nearby-hover attribute feeds the existing one-highlight styling and is cleared on leave/scroll/blur/resize/mode changes/removal, including cancellation of queued hover frames.

Tests cover horizontal/vertical/zero-size targets, exact agreement between outlined bounds and hit testing on all four edges, unchanged geometry, overlap priority, depth ties, and invalid/large bounds.
