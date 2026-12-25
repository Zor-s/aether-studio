# Aether Studio Architecture & Development Guide

Aether Studio is a page builder in development. The builder supports Text, URL Image, Button and Container blocks, with nested layouts inside the vertical page stack. The builder saves drafts in the browser.

The [original roadmap](plan.md) records future work such as account and project storage, cloud draft backups, asset uploads, and hosting.

---

## 1. Project Directory Structure

- [`src/app/`](../src/app/) contains the App Router pages. [`/builder`](../src/app/builder/page.tsx) opens the editor, [`/projects`](../src/app/projects/page.tsx) shows sample projects, `/about` is the walkthrough, and `/docs` is Builder Help.
- The builder route renders [`builder-workspace.tsx`](../src/app/builder/_builder/builder-workspace.tsx), which connects the screen to the editor actions. Its [private folder](../src/app/builder/_builder/) groups the builder code by task.
- [`src/app/projects/_components/`](../src/app/projects/_components/) contains the project cards and dialogs. [`src/components/`](../src/components/) holds shared UI, including the sidebar stylesheet used by the builder and Builder Help.
- [`src/lib/styles/`](../src/lib/styles/) holds canvas style utilities and design tokens.
- [`src/types/builder.ts`](../src/types/builder.ts) defines the page and block contracts. [`tests/`](../tests/) holds the regression suite.

| Builder folder | What to look for |
| --- | --- |
| [`canvas/`](../src/app/builder/_builder/canvas/) | Drawing the page, typing directly on it, selecting, and dragging blocks |
| [`panels/`](../src/app/builder/_builder/panels/) | Add blocks, Layers, the settings inspector, and the mobile Tools drawer |
| [`toolbar/`](../src/app/builder/_builder/toolbar/) | Projects, Tools, History, theme switching, and notifications |
| [`state/`](../src/app/builder/_builder/state/) | Sample content and settings, editor actions, block changes, and undo/redo |
| [`persistence/`](../src/app/builder/_builder/persistence/) | Draft validation, browser storage, recovery, and cross-tab sync |

### Follow a builder action

Start at [`builder-workspace.tsx`](../src/app/builder/_builder/builder-workspace.tsx) to see how the screen connects to the editor. Then pick one action to follow.

| What you do | Where to start | What the code changes |
| --- | --- | --- |
| Click **Add Text** | [`left-sidebar.tsx`](../src/app/builder/_builder/panels/left-sidebar.tsx) | The button asks the editor to add a paragraph to the page's list. |
| Add an image and edit its URL or styles | [`image-inspector.tsx`](../src/app/builder/_builder/panels/right-sidebar/image-inspector.tsx) | The inspector live-updates the source, alt text, caption, link, and block styles, grouping typing into undoable edits. |
| Double-click a paragraph and type | [`canvas-element-renderer.tsx`](../src/app/builder/_builder/canvas/canvas-element-renderer.tsx) | The paragraph opens [`inline-text-editor.tsx`](../src/app/builder/_builder/canvas/inline-text-editor.tsx). The typing box updates with each keystroke, and clicking away records one edit. |
| Drag a paragraph | [`use-canvas-drag.tsx`](../src/app/builder/_builder/canvas/use-canvas-drag.tsx) | The screen shows a temporary position while you drag. A valid drop changes the order in the page's list. |
| Change a paragraph's text size | [`style-inspector-tab.tsx`](../src/app/builder/_builder/panels/right-sidebar/style-inspector-tab.tsx) | The settings panel updates the selected paragraph's style, and the canvas draws it at the new size. |

These actions go through [`use-canvas-state.ts`](../src/app/builder/_builder/state/use-canvas-state.ts) to [`editor-history.ts`](../src/app/builder/_builder/state/editor-history.ts), which updates the page and keeps the previous version for Undo. [`workspace-canvas.tsx`](../src/app/builder/_builder/canvas/workspace-canvas.tsx) draws the current version, and [`use-sync-state.ts`](../src/app/builder/_builder/persistence/use-sync-state.ts) saves the draft and recent history in the browser.

---

## 2. Editing and Saved Drafts

The canvas uses one set of styles for each block and fits the available workspace. Editing updates the page state. Autosave writes the draft to browser storage and coordinates changes with other open builder tabs.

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
- **Undo/Redo & Time-Travel Engine**: `state/editor-history.ts` is a pure reducer owning block snapshots, page settings, selection IDs, and history position as one atomic state. Actions operate on the latest state, including repeated shortcuts before a render. Equal patches, missing targets, invalid jumps, and movement boundaries add no entries. Repeated edits to the same groupable field within 750 ms share an undo step. For Image blocks, only changes to `captionTypography.color` qualify. Editing caption text, the image URL, or image layout produces separate steps. Undo, redo, and selection changes end grouping. A new edit after undo discards the abandoned redo branch. In-session retention is uncapped, with unchanged blocks shared by reference; persistence saves at most 10 states. Page settings travel with blocks through undo/redo. Hydration and incoming external snapshots use `initializeHistory(elements, settings)` to reset the baseline atomically; equal restores preserve existing local history. Recent history survives refresh/reopening; changed external edits intentionally establish a fresh local baseline to avoid undoing another tab's changes.
- **History Menu & Notifications**: `history-menu.tsx` portals its menu to `document.body` above the canvas, positions it within the viewport, and handles outside clicks, Escape, and keyboard navigation. Labels use shared equality checks and ID maps, and are computed only while open. Undo, redo, and history jumps produce no toasts. Other notifications deduplicate by message/type and retain at most three visible items, with cleaned-up dismiss timers. Success/info use polite status announcements; warnings use alerts.
- **Sync Loop Prevention**: `use-sync-state.ts` keeps stable subscriptions and records received snapshots before applying them. Initial defaults and inbound snapshots are never echoed as fresh local edits. Local version reservation happens immediately; serialization, local storage, and broadcasts run after a 100ms debounce. Invalid/stale messages, unavailable BroadcastChannel, and restricted local storage are guarded. Cross-tab history resets occur once per accepted changed snapshot. Versions compare `(timestamp, sourceId)` so edits in the same millisecond converge deterministically. Per-tab source IDs are created on mount and stored alongside `aether_canvas_timestamp` as `aether_canvas_source_id`. Legacy messages without a source ID remain supported. An accepted winning draft repairs older shared storage using its original version, without rebroadcasting.
- **Layers.** The panel shows all blocks in tree order. The Parent selector excludes the selected subtree. Selection stays synchronized with the canvas. Renaming, duplication, deletion, and reordering use the editor’s history.

### B.0 Selection and Layer Deletion

`CanvasSelectionOverlay` renders a fixed body portal. Top-level blocks use a grip on the left and a vertical action rail on the right. Nested blocks share a compact horizontal toolbar centered on the visible part of the child. Placement considers the available space above and below and avoids adjacent siblings when one side is clear. The controls use the frame gutters when space allows and clamp to the visible canvas near a viewport edge. When a new block attaches its ref after the toolbar effect, setup waits one frame. The toolbar repositions on scrolling, resizing, and block animations. The grouped move buttons use sibling order to disable unavailable directions. Duplicate reveals the selected copy and moves focus to it when invoked from the canvas. Portal events stop propagation during actions. The toolbar sits below drawers and dialogs.

`LeftSidebar` passes the same `handleDeleteElement` callback to `ComponentTree` in desktop and mobile routes. Block rows live in `layer-tree-node.tsx`; each row includes a persistent named delete control and supports Delete/Backspace only when the row itself owns keyboard focus. Deletion uses the shared history operation and preserves undo. Hover labels use the shared friendly block names. History arrows share `icons/history-action-icon.tsx` so undo and redo cannot drift into disconnected shapes.

`globals.css` defines the editor layers from bottom to top: isolated canvas, selection toolbar, editor chrome, drag preview, drawer backdrop and drawer, popups, dialogs, and toasts. `AnchoredPopup` serves inspector dropdowns, font search, and the color picker. It mounts to the body on desktop or directly inside the open drawer, outside the scroll and overflow wrappers. The drawer animates its left position so fixed popups still use viewport coordinates. Popups flip and scroll within the available space, reposition on scrolling and viewport changes, and close when the trigger is hidden or leaves its scroll area. Escape restores trigger focus and stops before reaching the drawer. The History menu uses the same popup layer and retains its own keyboard controls. The shared color picker uses one color model for the preview, swatches, controls, and formatted value. A typed draft stays local until Apply or Enter validates it. Pointer capture handles saturation and brightness, and native range controls handle hue and opacity. Channel edits preserve the underlying RGB value at zero opacity.


### B.1 Shared Application Appearance

`src/components/theme-provider.tsx` owns the document-wide light/black theme. The root layout initializes the saved/system preference before paint, and the client provider subscribes to explicit toggles, cross-tab storage events, and system appearance changes. The builder consumes `useTheme()` instead of maintaining a route-local theme effect. Storage failures do not prevent appearance changes.

Application surfaces use neutral semantic tokens in `globals.css`; authored portfolio brand tokens remain scoped to the page canvas. Tailwind v4 color aliases use `@theme inline`, and type scales use `--text-*`. The workspace backdrop follows application appearance, with `.light` restricted to the authored page content. The inline formatting toolbar and link form read the application theme from `useTheme()` and scope its dark tokens to their own controls. Do not globally restyle portfolio renderers to match editor chrome.

### B.2 Builder Presentation

Aether Studio pairs familiar interaction patterns with its own visual design. Selection, in-place editing, keyboard access, and undo should behave predictably. The inspector shows inherited page font and color when a block uses them.

Text is the first example. A single click selects the block. Double-click uses a DOM range to locate the caret even inside a formatted word. Enter on a focused block and the selected block’s Edit text on canvas action also open the editor. The editable surface uses native selection and displays bold, italic, and link underlining immediately. The workspace suppresses block highlights and move controls while editing. Each session commits text and formatting together as one undoable change. The reducer checks both the original string and formatting before applying an edit.

`use-inline-text-surface.ts` maintains the draft and its local undo history. `inline-text-dom.ts` maps native selection to string offsets and restores it after rendering shared text runs or returning from the toolbar. The editor checks keyboard selections on key release so the formatting buttons are available on the next Tab. Where supported, a CSS custom highlight keeps the selected words visible when focus moves to the link address. The editor uses native selection in browsers without custom highlights. The editor inserts pasted text and line breaks as plain text and waits for input composition to finish before reconciling the DOM. The saved representation remains a plain string and formatting ranges, which the canvas uses.

`state/builder-labels.ts` is the source of friendly editor names; stored `CanvasElement.type` values remain unchanged. The desktop and mobile galleries search each block’s label, type, description and keywords. The description is search metadata and stays off the card. All shows four blocks. Content includes Text and Button, Media offers Image and Layout offers Container. The gallery and the blank canvas Add block menu use the same action. The reducer assigns the parent at insertion time. Inspector `visual-choice.tsx` provides labeled, pressed-state visual choices without changing style keys or values.

`textRole` chooses the semantic HTML tag for the Text block. `src/lib/text-presentation.ts` defines the role typography and unitless line-height choices used by the inspector and canvas. The first role change drops the legacy starter size on blocks with no saved role and a 14.5 or 16 px size. It also drops the old regular weight when paired with the 16 px size. The change is undoable. **Use type defaults** clears the block's size, weight, and line height. Older Text with no selected role renders as a paragraph. The renderer uses the authored color alpha directly.

`src/lib/text-marks.ts` stores inline formatting as ranges indexed into the plain text. It adjusts those ranges after edits, validates link addresses and saved range boundaries, and supplies text runs to the canvas. The inline Link form keeps focus inside the editing session on pointer presses within the form. Validation returns focus to the address and associates the error with the field while preserving the draft and selection. Draft recovery and undo snapshots keep validated roles and ranges.

The desktop inspector and mobile Tools drawer share the same page and block panels. Page has **Title & reset**, **Layout** and **Fonts & colors**. Without a reset handler, the first card shows just **Page title**. Text has **Typography**, **Spacing** and **Border**. Image has **Content**, **Size & position**, **Spacing** and **Borders & effects**. Content nests Typography under Caption and groups the link fields under Image link. Closing a card preserves the open state of its subsections. The drawer includes visible section headings in its keyboard focus loop and skips controls inside collapsed sections. The panel header identifies the selection and gives access to inline editing and Page settings.

The page's padding and each block's padding and margin use the shared `src/lib/spacing.ts` helpers. An explicit setting is a single string containing either a linked token (`all space-sm`) or four tokens in top, right, bottom, left order. Legacy tokens keep their original geometry through local drafts and undo history.

The workspace toolbar holds Projects, History, and the theme toggle. The draft title stays above the canvas and desktop inspector. Narrow layouts keep Tools and History on a second row. Tools opens the drawer, restores focus on close, and closes at the desktop breakpoint. Public navigation lives outside the workspace. Home, How it works, Docs, and Projects share `SiteHeader` with a consistent link order, a route-specific `aria-current` marker, and a separate Open builder link. Narrow screens keep every destination visible on a second row. Each route provides the Skip to content target.

How it works and Builder Help are static App Router pages with their own metadata and links to each other. How it works illustrates a selected Text block and walks through editing and draft recovery. Builder Help uses native links to jump to focusable headings and native disclosures for common questions.


### C. Sample Projects and Roadmap Scaffolding

Projects displays sample cards, domains, and analytics. Card creation and domain edits are held in that screen’s React state. Each **Open builder** link opens `/builder`, which restores the browser’s draft.

The [original roadmap](plan.md) describes account storage, cloud backups, uploads, hosting, edge routing, and forms. The upload route, worker entry points, and database, KV, R2, and telemetry modules are scaffolding for that future work.

---

## 4. Codebase Maintainability & Scalability Guidelines

As the codebase approaches larger sizes, maintain strict separation of concerns:

### 1. Zero Dependency Coupling in Shared Libraries
Keep the shared logic in [`src/lib/`](../src/lib/) independent of UI components.

### 2. Centralized Style Scale Maps
Keep the authored spacing, typography, border, and layout tokens in [`src/lib/styles/style-maps.ts`](../src/lib/styles/style-maps.ts).

### 3. Shared UI Sub-components via Colocation
Before building a component or option, follow the [reuse-first checklist](../AGENTS.md#reuse-existing-components-and-options-first). Search for existing implementations and inspect their callers. Compose or extend shared pieces where they fit. Extract repeated UI patterns into shared components.

Use these shared components as starting points.
- [`FontPicker`](../src/app/builder/_builder/panels/right-sidebar/font-picker.tsx) gives Page settings, Text, and Image captions the same searchable font list and dropdown behavior.
- [`TypographySection`](../src/app/builder/_builder/panels/right-sidebar/sections/typography-section.tsx) provides font family, size, weight, line height, alignment, and color for Text blocks, Button labels and Image captions. Text adds the reusable [TextTypeField](../src/app/builder/_builder/panels/right-sidebar/sections/text-type-field.tsx) for heading choices and restoring defaults. All three use [`text-presentation.ts`](../src/lib/text-presentation.ts) to read typography values and share the [canvas CSS resolver](../src/lib/styles/style-utils.ts).
- [BlockIcon](../src/components/icons/block-icon.tsx) owns the artwork for every `BuilderBlockType`. Register a new shape in its typed map when adding a block. Pass the block type and pixel size at each call site. The floating drag preview copies the source block’s own canvas label icon so nested blocks and custom names keep the correct symbol.
- [Builder labels](../src/app/builder/_builder/state/builder-labels.ts) exports `INSPECTOR_TITLES` for the inspector, Builder Help and How it works. Use the same key when referring to a section in instructions. Name cards for their controls and keep the name stable as values change.
- [BorderSection](../src/app/builder/_builder/panels/right-sidebar/sections/border-section.tsx) owns the card heading and border fields. Text uses **Border**. Image passes `showCorners` and supplies its own effect fields as children to form **Borders & effects**. [SpacingSection](../src/app/builder/_builder/panels/right-sidebar/sections/spacing-section.tsx) owns **Spacing** for all four blocks. [createStyleControls](../src/app/builder/_builder/panels/right-sidebar/style-controls.ts) binds both sections to one block and supplies missing border defaults without overwriting saved widths or colors.
- [Settings panel components](../src/app/builder/_builder/panels/right-sidebar/settings-panel.tsx) provide the same structure for Page and all four block types. Add each top-level `SettingsSection` directly to `SettingsPanel`. Set `initiallyOpen` for frequently used cards. Compose `SettingsField` and nested `SettingsSection` siblings directly inside the card. Insert `SettingsDivider` between related groups that stay open together. The [shared stylesheet](../src/app/builder/_builder/panels/right-sidebar/settings-panel.module.css) aligns controls to the outer card and stacks labels above controls below 13.5 rem of usable width. Each field can show a hint or action below the control. Use its `native` option for a single input or textarea. Custom controls supply their own accessible names.
- When settings belong to a field, pass them to that `SettingsField` through `dependents`. Use another `SettingsField` for a directly editable value or a `SettingsSection` for a collapsible subsection. Return siblings in a fragment so each item gets its own branch. The field renders the group outside the native label and names it with `aria-labelledby`.
- Field branches meet the center of the first grid row. Place help text and validation messages in `hint` and resets in `action` so they occupy a separate row and keep the label aligned with the control. In the two-column layout the child guide continues beside that row. Stacked fields start their child guide below the control. For long select options, `display` can shorten the closed button while `label` supplies the full menu text and accessible name.
- Section placement determines presentation. A `SettingsSection` directly inside `SettingsPanel` renders as a card. Inside another section or a field’s `dependents`, it gets a compact heading and an indentation guide. Each direct child draws its own connector. Render conditional fields only when applicable so the guide ends at the final row. Only the outer card establishes a query container so every control uses the same column. For example, Image places `<TypographySection source="caption" initiallyOpen={false} />` under Caption.
- Page-specific modals live by their routes.

#### Effective option values

The inspector and canvas read the same effective value for each option. Store only authored values. Apply changes to the original element or page data so that reading defaults, switching modes and inspecting a selection leave the draft unchanged. Use the same resolver for visibility, inspector controls, CSS, and overlays. The [project instructions](../AGENTS.md#keep-the-inspector-and-canvas-in-sync) require regression checks on both sides of this contract.

| Option | Shared implementation |
| --- | --- |
| Page | [resolvePageSettings](../src/lib/styles/effective-settings.ts) resolves page width, gap, colors and font. The page and inspector derive their widths and spacing from [style maps](../src/lib/styles/style-maps.ts). The initial page uses a 16 px gap. A draft from before gap was stored retains 24 px. |
| Borders and fills | [getBorderValues and getBlockFill](../src/lib/styles/effective-settings.ts) supply the controls and [canvas CSS](../src/lib/styles/style-utils.ts). A newly enabled border starts at 1 px. An existing Button or Container border missing its width retains its original 0 px thickness. Text and Image use 1 px for missing thickness. A legacy Container can store its fill in `color`. |
| Margin and padding | [Spacing](../src/lib/spacing.ts) interprets explicit and legacy tokens. Use `getBlockMargin` for controls, canvas boxes, selection labels and Free offsets. A single legacy Button or Container margin token applies vertically. An explicit `all` applies on all sides. |
| Typography and Button | [getTypographySource and getButtonValues](../src/lib/styles/effective-settings.ts) select styles and defaults for body text, button labels and captions. An unset label alignment follows button placement. [Typography](../src/lib/text-presentation.ts) handles scale values and [color utilities](../src/lib/color-utils.ts) resolve palette substitutions. |
| Image and links | [getImageValues](../src/lib/image-block.ts) returns the preset, resolved width, placement, aspect, fit, loading and effects. [getLinkValues](../src/lib/block-link.ts) validates destinations and resolves the target. [Canvas links](../src/app/builder/_builder/canvas/canvas-link.ts) share Button and Image click behavior. |
| Container | [resolveContainerStyles](../src/lib/container-layout.ts) validates settings and applies responsive overrides before deriving implicit sizes. The mode selector keeps the authored mode and explains stacking. Child placement uses `getFreePosition` and the active parent. |

The [inspector tests](../tests/inspector.test.cjs) compare controls with rendered markup and style values for new and recovered blocks, including explicit zeros, hidden values and narrow layouts. Browser checks should also compare computed CSS for inherited or constrained values.

#### Inspector option visibility

[RightSidebar](../src/app/builder/_builder/panels/right-sidebar.tsx) wraps every selected block inspector in one [BlockSettingsPanel](../src/app/builder/_builder/panels/right-sidebar/block-settings-panel.tsx). Its `useBlockSettings()` hook supplies the selected element, document tree, page settings, update callback, style controls, measured layout and active Free placement. Changing selection resets local input drafts. Page settings receive the tree separately so the page Layout section can count root blocks for Block gap.

To reuse a group, add its section to the new inspector. The section reads the shared context and evaluates its own conditions. For example, an inspector for another block that arranges children could render the following sections.

```tsx
function GroupInspector() {
  return (
    <>
      <ContainerLayoutSection />
      <SizeSection />
      <SpacingSection />
      <BackgroundSection />
      <BorderSection showCorners />
    </>
  );
}
```

This example inherits Wrap, Gap, Distribution, Alignment, responsive stacking, nested sizing, background image and border dependencies. The panel also supplies Free position for children. Select supported features such as rounded corners when composing the inspector. Keep state-dependent checks inside the shared section or its rule helper. [ImageLayoutSection](../src/app/builder/_builder/panels/right-sidebar/sections/image-layout-section.tsx) and [ButtonLayoutSection](../src/app/builder/_builder/panels/right-sidebar/sections/button-layout-section.tsx) own their respective width and placement rules. Give `LinkFields` the accessible name supplied by the content. It decides when to request a separate label and when to show the tab target.

[Option visibility](../src/app/builder/_builder/panels/right-sidebar/option-visibility.ts) derives available controls from the current style choices, direct children and selected block measurements. The desktop sidebar and mobile drawer share [useInspectorLayout](../src/app/builder/_builder/panels/right-sidebar/use-inspector-layout.ts) through InspectorLayoutContext. The hook observes the selected canvas block, its parent and relevant child boxes. Resize, font loading and changes to the rendered stacking or Free state refresh the measurements. These values stay outside the document and editor history.

The observer looks for direct canvas children, regardless of the selected block type. Body text and button labels have separate measurements. Reuse the canvas renderers and standard style keys alongside the inspector sections. Custom markup that changes where content lives may need a new measurement in the shared hook. The current selectors cover direct paragraphs, headings, anchors, buttons and the image wrapper inside a direct figure. The [inspector tests](../tests/inspector.test.cjs) compose sections for an unregistered Card to check inheritance without adding a block to the gallery.

When adding an option, check whether the current mode or an ancestor overrides it. Render the field and its dependents together only while applicable. Leave its saved value alone. Keep the controlling option available so the user can reverse the choice. Prefer a direct style rule when it is sufficient. For layout-dependent rules, use the selected block measurements and fall back to the model before the first measurement. Alignment uses the space within each wrapped line, including child margins and gaps. A stretched nested group can obscure its natural height, so the inspector keeps alignment available when the effect is uncertain. See [inspector tests](../tests/inspector.test.cjs) for visibility transitions, restored values and line measurements.

### 4. Hook State Helpers
Use [`useCanvasState`](../src/app/builder/_builder/state/use-canvas-state.ts) to dispatch editor actions. The [history reducer](../src/app/builder/_builder/state/editor-history.ts) restores selection along with the page and blocks during history navigation.

### 5. Block rendering

[`image-block.ts`](../src/lib/image-block.ts) defines Image styles and validates sources and link values. The inspector updates the HTTPS source, optional image description, caption and link details, layout, spacing, border, corners, shadow, and hover effect. Images without a source show a placeholder. **Image link** is a nested section in **Content**, followed by the **Loading** field. Loading defaults to Lazy. Link details are saved with the block, and canvas clicks select the block. A blank image description renders as an empty `alt` attribute.

Text typography stays in the block’s `styles`. An Image stores its caption overrides in `captionTypography`, which uses the same keys. The canvas applies those overrides to the `figcaption`. Empty captions retain their settings without requesting the caption font. Captions default to 14 px with a 1.4 line height and inherit the page font, weight, and color. Image alignment positions the media and its caption together. Caption alignment controls the text within that width.

Choose the typography source when composing a new inspector. `<TypographySection />` uses the block’s text role and styles. `source="button"` uses the label defaults and button width rules. `source="caption"` binds to `captionTypography` and keeps alignment independent of media placement. The section resolves inheritance, palette and updates through the panel. Keep the block’s layout styles separate from nested text overrides. Use `readTypographyStyles` when reading saved data and the same defaults in the inspector and canvas. It accepts left, center and right alignment and the Tight, Normal and Relaxed line-height tokens. It converts older numeric sizes to pixel strings and numeric weights to strings. The picker displays saved sizes and weights outside the current menu so opening the inspector leaves those values intact.

[Button and Container inspectors](../src/app/builder/_builder/panels/right-sidebar/block-inspectors.tsx) compose the same fields as Text and Image. A Button stores the label in `content` and uses `TypographySection` with `BUTTON_TYPOGRAPHY_DEFAULTS`. The outer wrapper handles placement and margin. The anchor handles typography, padding, background, border and hover. `buttonAlign` positions the button and `align` positions its text. [LinkFields](../src/app/builder/_builder/panels/right-sidebar/sections/link-fields.tsx) handles Image and Button destinations, link previews and tab targets. [readBlockLink](../src/lib/block-link.ts) validates the input, recovered values and rendered href.

The canvas and Layers use `indexChildren` to group the document array by `parentId`. Only containers can own children. Preserve sibling order even when a subtree occupies nonconsecutive array positions. Adding to a selected container appends a child. Adding after a leaf uses its parent. Empty containers pass an explicit destination to the same add action. Subtree duplication remaps descendant IDs, and deleting a group removes its descendants in one history entry.

[Container layout](../src/lib/container-layout.ts) validates layout tokens and resolves flex, grid and free placement, sizes, fills, shadows and opacity. Container keeps its existing type and version. Dimensions and positions use bounded strings. The same recovery checks run on drafts, history and tab updates. A saved row missing a responsive mode uses page width. New groups use their own width. Background images pass through the Image URL validator and are quoted when inserted into CSS. Opaque fills supply inherited foreground color through the existing ancestor chain.

[Container layout measurement](../src/app/builder/_builder/canvas/use-container-layout.ts) observes the group, its parent for Fit content, or the page for page-based stacking. Stacking changes only the rendered layout. Free uses a single shared grid cell with direct child nodes. Each child offsets itself by a percentage of the available travel, accounting for margins and its own size. Layout motion retains the independent CSS translate property. The active parent carries `data-free-layout` so drag geometry follows the rendered layout.

[Free layout initialization](../src/app/builder/_builder/state/free-layout.ts) assigns missing coordinates within the same history entry on entry to Free, insertion, reparenting and duplication. Moving siblings changes the paint order. A direct drag updates coordinates on release. Transferring a block into Free commits its new parent and coordinates together. The geometry accounts for nested scroll frames and excludes clipped targets. The overlay follows position-only edits and hides when clipped.

Use [LengthField](../src/app/builder/_builder/panels/right-sidebar/sections/size-section.tsx) to compose unit choices and dependent limits. NumberField validates before committing on Enter or blur. Image and Container share ImageUrlField and ShadowField. Layout mode determines which settings are visible. Changing modes keeps inactive settings for reuse.

The Image inspector offers width presets and a Percentage option for custom values between 1% and 100%. The canvas resolves presets, custom percentages, and saved automatic widths through the same helper.

---

## 5. Coding Practices & Clean Code Guidelines

To keep the codebase readable, performant, and maintainable as it grows, adhere to the following rules:

### A. Strict Type Safety
- **No Implicit `any`**: Ensure `tsconfig.json` has `strict: true` active. Avoid using `any` types; prefer generics or `unknown` with type guards.
- Define contracts for data the builder writes to browser storage and receives from other tabs.
- **Discriminated Unions**: Use discriminated unions for action handlers and state reducer actions to prevent invalid state configurations.

### B. React Component Architecture
- **Server Components by Default**: All layout and page templates must be Server Components. Use Client Components (`"use client"`) only for visual builder canvas elements, custom inputs, modal interactions, or browser-only hooks (e.g. `useEffect`, `useState`).
- **Colocate Assets**: Store page-specific sub-components, types, tests, and utility functions in the same directory as their main component (colocation) rather than using a global dump folder.
- **Keep Components Focused**: Keep individual React components under 200 lines. Break large UI panels into sub-components, separating presentation layout from logical canvas state handlers.
- **State and Ref Synchronization (React 19)**: Avoid calling state setters synchronously inside `useEffect` bodies, as this triggers cascading renders. Instead, adjust state during rendering or use event handlers. Do not read or write ref values (`ref.current`) during rendering; update refs in effects (`useEffect`) or in event handlers to keep render methods pure.

### C. Styling Rules
- **No Ad-Hoc Tailwind Arbitrary Values**: Avoid values like `bg-[#f0f0f0]` or `w-[113px]`. Use standardized theme tokens (e.g. `bg-slate-900`, `w-28`) mapped to your design variables, ensuring visual design consistency.
- **Pure CSS Overrides**: Custom customer overrides on portfolios are applied to the canvas as computed token variables (e.g., `style={{ '--accent-color': userChoice } as React.CSSProperties}`).

### D. Resilient Error Boundaries & Fallbacks
- Validate recovered drafts before applying them to the canvas. Handle restricted storage and unavailable broadcast channels so editing can continue.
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

Run `npm test` for the Node suite and `npx tsc --noEmit` for type checking. The [inspector tests](../tests/inspector.test.cjs) cover section paths, conditional controls, saved automatic image widths and border defaults. The [canvas tests](../tests/canvas-styles.test.cjs) check caption rendering, inheritance and legacy values. The [history tests](../tests/history-persistence.test.cjs) cover recovery and undo grouping.

[Container layout tests](../tests/container-layout.test.cjs) cover saved row compatibility, sizing, invalid tokens, background URLs, placement and undo. Inspector tests cover conditional fields. [Pointer tests](../tests/pointer-drag.test.cjs) use the [CommonJS drag harness](../tests/helpers/drag-dom.cjs) to exercise drag cancellation, grid placement and scrolled containers.

[Button and Container tests](../tests/button-container.test.cjs) cover nested insertion, movement, recovery, duplication, deletion, link filtering and container styling.

#### Inspector checks in a browser

Run `npm run dev` and open `/builder`. The markup tests do not measure rendered layout. Check these cases on desktop and in the narrow **Tools → Edit** drawer.

1. Switch Page padding, block Padding and Margin between **All** and **Each**. Check that the guide ends at **All sides** or **Left**. In a narrow stacked layout, the branch should start below the parent control.
2. Resize Caption, expand its Typography section and trigger an invalid image URL. Check that each branch meets its label and the error stays below the input. Close and reopen Content to check that Typography keeps its open state.
3. Change caption color and alignment. Verify that the image position and a separate Text block stay unchanged. Undo and redo the change, then reload to verify the saved values.
4. Open a nested section with Enter or Space. Tab through its controls, close a picker with Escape and confirm focus returns to its button. Collapse the section and verify Tab skips the hidden controls.
5. Add a horizontal Container with Text and a Button. Test changing the parent in Layers, moving the Button back by dragging and reloading the page. Check the narrow layout, then duplicate and delete the group and undo the deletion.

---

## 6. Clean Coding Principles & Naming Conventions

To guarantee consistency across all modules and contributors, follow these naming conventions and design principles strictly:

### A. Naming Conventions

| Category | Convention | Examples |
| :--- | :--- | :--- |
| **Variables & Functions** | `camelCase` | `canvasState`, `readElements`, `handleSync()` |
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
- **Bad**: A React component that manages UI layout, makes database queries, and writes to storage directly in its body.
- The builder route renders the workspace, `useCanvasState` handles editor state, and the canvas renders the current page.

#### 2. DRY (Don't Repeat Yourself)
Avoid duplicating business logic. If a function or configuration (e.g. Turnstile token validation or pre-signed URL headers) is used in multiple routes or scripts, abstract it into the `lib/` directory or share the contract interfaces.

#### 3. KISS (Keep It Simple, Silly)
Avoid over-engineering canvas tree manipulation algorithms or rendering pipelines. Optimize for readable, standard TypeScript operations (like array mapping or recursive node searches) before writing complex custom data structures, unless performance metrics explicitly dictate it.

#### 4. YAGNI (You Aren't Gonna Need It)
Do not build complex features (such as custom sub-routing configurations or multi-datacenter replication APIs) until there is a clear requirement. Keep code focused on fulfilling the current phase requirements without adding unrequested abstraction layers.

#### 5. Principle of Least Privilege
Return only the data the caller needs.



## History Regression Checks

Run `npm test` for reducer, notification, label, and two-tab synchronization regressions. Tests use Node's built-in runner and the installed TypeScript transpiler, with no extra test dependency. Coverage includes batched actions, typing/color grouping, undo/redo boundaries, branch truncation, page settings, descendant deletion, selection restoration, nested-column deletion and visible layer delete controls, retention limits, deterministic duplicate actions, notification bounds, hydration, blocked storage/channel support, debounce cleanup, stale messages, same-millisecond edits in both delivery orders, persisted convergence, and no cross-tab echo. `npx tsc --noEmit` checks the application contracts.


## Canvas Layout and Motion

The canvas fills the available workspace. Its styles are independent of the editor width. Text inherits its font and color from the nearest applicable ancestor or the page.

`CanvasDragProvider` keeps projected sorting outside history and uses CSS order to preview sibling positions. With containers present the floating card uses measured parent axes and the deepest valid hit. The Layers parent control and canvas drops use the same cycle checks in `drag-utils.ts`. Drag geometry compensates for scrolling, while `use-layout-motion.ts` animates blocks between the old and new positions. A valid release commits one move. Invalid or cancelled drops leave the current order unchanged. Layers and canvas controls also support reordering siblings.

## Canvas Highlight Ownership

The canvas uses one solid outline for the selected block. A dashed hover outline and label can suggest a target when no block is selected. The selected block keeps its outline as the pointer moves to another block. During inline editing, block highlights and the selected block toolbar are hidden. **Text formatting** floats beside the selected words. It anchors to the first visible line of the range, prefers placement above it, and falls back below or within the canvas bounds when space is tight. It stays out of the layout flow and updates when the range, canvas scroll, or editor dimensions change. Primary pointer presses in the toolbar preserve the selection. The link form temporarily takes the toolbar’s place in the editing flow. Touch devices use larger formatting targets.


## Initial Page and Draft Migration

`INITIAL_ELEMENTS` holds one Text block with sample copy. It uses the same factory defaults as newly added blocks: 16 px regular left-aligned text, inherited page font and color, zero padding and margin, and no border. The editor stores Text under the existing `paragraph` type. Its Add text reducer inserts after the selected block or at the end of the page and rejects duplicate IDs and unsupported types.

`INITIAL_PAGE_SETTINGS` sets 24 px of page padding on all sides, a 16 px gap between blocks, and a centered content area capped at 768 px. Saved drafts carry their original page and block styles. When a saved settings record has no gap field, it uses the previous 24 px fallback.

`readElements` applies the same validation to saved drafts, incoming tab updates, and every recovered history snapshot. Current Button and Container records carry `blockVersion: 1` to distinguish them from retired records with the same type names. The traversal preserves current container relationships, skips retired wrappers and buttons, lifts orphans and breaks cycles with a visited set. Text keeps its base settings even when older data contains missing parents or cycles. URL Image blocks retain the source, description, caption, optional link details, and base styles. Recovery moves saved `captionAlign` and `captionColor` into `captionTypography`, with valid values from the current format taking precedence. Draft recovery skips old tablet and phone styles and unused page metadata. History recovery combines consecutive states that become identical after recovery. Hydration alone leaves the saved draft on disk as it was. A later edit saves the current blocks.

History recovery coalesces adjacent snapshots that become equivalent after removed blocks are filtered out. It remaps the current position and retains meaningful Text and page-setting undo and redo steps. The optional Start blank action clears the blocks and resets page settings in one undoable snapshot. The blank canvas offers all four types under Add block.

## Persistent History (10 Saved States)

In-memory history has no entry-count cap. `history-persistence.ts` stores a versioned atomic recovery envelope (`aether_editor_history_v1`) containing at most 10 block/settings snapshots, current index, baseline label, timestamp, and writer ID. The current state plus its nearest nine undo states take priority; unused capacity retains redo states. The live array is never trimmed. Restoration resets transient selection/edit-group state and retains the saved pointer, so refreshing after Undo does not jump to the newest state. New edits still discard the abandoned redo branch.

`use-sync-state.ts` saves the envelope alongside legacy page keys inside its 100ms debounce, and flushes pending writes on pagehide, hidden visibility, and unmount. Session storage holds each tab's own recovery window; shared local storage provides reopening/new-tab fallback. Recovery chooses the newest valid version, preferring the current tab's session envelope on equal versions. Newer legacy-only saves win over stale history envelopes. Missing/invalid history falls back to the existing draft without deleting content. Quota errors warn and still attempt ordinary page saving; session recovery can remain available if shared history storage fails.

History metadata accompanies broadcasts only to repair shared recovery storage to the deterministic winning version. Receivers never merge the sender's undo stack into an active session: changed external pages establish a one-state local baseline, saved only to that tab's session cache. Equal incoming pages preserve and re-version local undo, including when an Undo save is still pending. History-only writes do not broadcast unchanged pages, and hydration never echoes. Validators reject unsupported schemas, invalid pointers, malformed snapshots, and records over 10 entries.

Tests cover uncapped live history, the capped recovery window, refresh before debounce, restored undo and redo positions, settings snapshots, branch truncation, damaged or older records, storage quota failures, separate tab histories, and same-millisecond conflict repair.


### Consistent Saved History Names

`state/history-label.ts` is shared by HistoryMenu and persistence. Before trimming a recovery window, persistence derives the first retained entry’s action name from its preceding snapshot and stores it as `startLabel`. Refresh and repeated trimming preserve names such as **Edit text** or **Add text**. Older records without the original name display **Edit page** and retain their history position.


## Open Slot Drag Preview

Flat pages use the Open slot preview. Once the vertical drag threshold is crossed, the real block follows vertical pointer movement from the original grab point. The pointer handler offsets the block from its projected slot on each changed frame, including during canvas scrolling. Sorting compares the held Text block’s center or the held Image block’s grab point with the original sibling centers. A four-pixel margin on either side of each boundary keeps the slot stable during small reversals. Edge auto-scroll uses the canvas scroll range measured at pickup so the moving preview cannot extend it. `CanvasOpenSlot` draws the dashed frame and left grip, with **Drop here** shown when a reorder is available. The label sits beside short text when there is room and over the frame edge for tighter or multiline blocks. Cleanup removes the temporary translation, listeners, and dragging cursor.

During an open-slot drag, a resize observer catches block height changes such as an image finishing its load. The gesture realigns the held block even while the pointer is stationary. It rebuilds drop thresholds from the starting block order and updated heights, and updates the scroll range without the held translation. Release checks the geometry again before committing. Picking up a Text block during its settle uses its visible center for sorting.

Legacy nested layouts use the floating card from `drag-preview.ts` while a destination that requires reparenting is indicated separately. The card clips and scales a sanitized clone and never intercepts hit testing. Successful drops use a reduced-motion-aware opacity fade.

### Builder cursor artwork

[`builder-cursors.css`](../src/app/builder/builder-cursors.css) maps the seven roles to the 24 px artwork in [`public/cursors/`](../public/cursors/). Light and dark variants follow the document’s theme class, including the cursor over the authored page in the editor. The `data-builder-cursors` scope covers the workspace, selection toolbar, History menu, and inspector popups. Native cursor keywords provide fallbacks for unavailable artwork, forced-colors mode, and devices without a fine pointer.

Both drag previews use the themed closed hand through the existing `canvas-dragging` class. Pointer release, cancellation, and teardown clear that class. The drop marker communicates placement.

The four drag hand PNGs adapt the [Ubuntu Yaru cursor artwork](https://github.com/ubuntu/yaru/tree/master/icons/src/cursors), © 2018 Sam Hewitt, licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Both grip shapes use the pointing hand’s fill and outline palette. Light mode uses a pale fill with a dark outline, and dark mode uses a dark fill with a pale outline. The artwork uses flat tones and keeps the same silhouettes and hotspots.

### Direction-Independent Drag Motion

Before changing the transient drag order, the provider captures sibling visual positions through `layout-motion-snapshot.ts`. The next layout effect consumes the snapshot only for the matching structural key. This preserves the visible starting point during upward sorting and rapid reversals rather than relying solely on ResizeObserver baselines. Points remain parent-relative to avoid doubled nested motion. Existing cached geometry is the fallback for undo and responsive changes. Tests cover upward/downward offsets, identical durations, in-flight reversals, scroll offsets, single consumption, and rejecting stale keys.


### Stable Nodes During Held Sorting

Held dragging keeps the renderer input in committed order. A shared projected-order map sets CSS `order` on the canvas stack, so neighboring elements move into their preview slots without React removing or reinserting those nodes during the drag. The provider applies each changed slot inside the pointer animation frame after capturing visual positions. The layout effect starts sibling motion before paint. On release the provider captures the held block’s visible position and commits the new order once. On cancellation it captures the held block and any displaced siblings and restores the original order. The block animates from its last held position, including when the order stays the same. Reduced motion skips settling and sibling animations while keeping direct pointer tracking. Tests cover grab offset, reordering in both directions, reversals, cancellation, and committing once.

When React replays layout effects around a reordered node in development, the motion hook keeps that DOM node’s baseline and any animation in progress. A new DOM node starts with a fresh baseline. Cleanup releases the observer immediately and cancels any animation once the node stays detached through the current microtask.


## Small Component Hit Testing

`small-element-target.ts` expands dimensions under 24px to a 48px interaction band for pointer hit testing. Overlapping candidates resolve by distance to the original edge, then depth. One ResizeObserver tracks small blocks and one MutationObserver registers and removes blocks. Pointer movement measures only small candidates once per animation frame.

The larger pointer target is invisible. The canvas outline, hover label, and selection toolbar use the measured block bounds, so a small difference in font size cannot cause the outline to jump to the hit-target size. The inline editing outline still follows the text wrapping area inside any block padding.

Nearby clicks select their block. Mouse or pen pointer-down uses the existing shared drag path, while touch can scroll and select on tap. Direct block hits and editor controls bypass fallback selection. Only top-level blocks expand into empty page space. Inside nested layouts, padding and gaps belong to the innermost container. `EmptyLayout` passes pointer hits through its background and enables them on each picker button. Post-drag click suppression is shared with native block interactions. A nearby-hover attribute feeds the existing one-highlight styling and is cleared on leave/scroll/blur/resize/mode changes/removal, including cancellation of queued hover frames.

Tests cover horizontal/vertical/zero-size targets, exact agreement between outlined bounds and hit testing on all four edges, unchanged geometry, overlap priority, depth ties, and invalid/large bounds.
