# Aether Studio Official UI Documentation & Design System Specifications

This document outlines the UI architecture, design tokens, component constraints, and responsive strategies for building the **Aether Studio** visual builder dashboard and canvas. 

---

## 1. The Color Palette (Brand & Interface Tokens)

To ensure the interface feels modern, cohesive, and premium, we establish standard semantic CSS variables mapping directly to the color palette. 

### A. Interface and Portfolio Palettes

The application uses neutral semantic interface tokens. Portfolio brand variables (`--brand-*`) remain separate: editing a site's theme must not recolor the editor, and toggling the editor appearance must not recolor the portfolio.

| Interface token | Light | Black night mode | Purpose |
| --- | --- | --- | --- |
| `--background` | `#f5f5f6` | `#090909` | App and workspace backdrop |
| `--panel-bg` | `#ffffff` | `#141414` | Header, sidebars, cards, dialogs |
| `--foreground` | `#202124` | `#ededee` | Primary text |
| `--text-muted` | `#62646c` | `#a4a4ad` | Secondary text |
| `--panel-border` | `#dedee3` | `#303032` | Neutral separators |
| `--accent-soft` | `#ededf0` | `#222224` | Quiet hover/selection surfaces |
| `--accent-primary` | `#0875ae` | `#46b6ed` | Links, active controls, primary actions |
| `--accent-foreground` | `#ffffff` | `#08151c` | Text/icons on solid accent controls |

Use `bg-accent-primary text-accent-foreground` together for solid primary controls. Reserve the cyan/teal brand classes for authored portfolio content and explicit palette swatches. Tailwind color mappings use `@theme inline` so nested scopes resolve the nearest semantic or brand variables correctly.

### B. Appearance Lifecycle

`src/components/theme-provider.tsx` provides the shared appearance state through `useTheme()`. The root layout applies the stored `theme` preference before first paint; absent or invalid preferences follow the system color scheme. A small initialization script prevents a white flash when opening a saved dark session, and `suppressHydrationWarning` is limited to the HTML element whose theme class changes before hydration.

The builder toggle changes the document theme immediately and persists the existing `theme` key. The provider uses `useSyncExternalStore` with a deterministic server snapshot, follows cross-tab storage updates and system changes, and catches storage access failures so the toggle remains usable. Appearance is shared across Home, How it works, Docs, Projects, dialogs, and the editor, including direct navigation and reloads.

### C. Workspace Canvas Isolation

The workspace backdrop and device/browser frame follow the editor appearance. The page content container has `.light`, while its authored background, text, font, and `--brand-*` values still come from page settings. This keeps the actual page faithful in both editor themes. Compiled preview HTML remains independent of application styling.

The canvas and desktop inspector share a rounded workspace with a page title bar. The canvas sits within a plain backdrop and its own rounded frame. The Add text and Layers panel stays to the left. The inspector places the selected block title and category controls directly above the editable fields. A selected block shows a drag grip on the left and a vertical rail on the right with grouped move arrows, Duplicate, and Delete.

Desktop frames shrink to the available workspace width. Tablet and phone frames center when room permits and scroll from the start when wider than the canvas area.

### C.1 Visual Standards Across Routes

- Use restrained neutral cards and separators, with fewer gradients, colored shadows, glows, and uppercase labels.
- At the 64rem desktop breakpoint, the builder toolbar, sidebar panels, title bar, and overlays use `.builder-ui` for a modest increase in label and icon sizes. Small labels are 13.5px and sidebar titles are 16px at the default browser font setting. The public site and narrow builder layouts keep their original sizing. Canvas text and the exported page use authored styles.
- The How it works and Docs introductions and the Export dialog reference Tailwind's `--container-*` width tokens directly. The project spacing tokens share names such as `md` and `xl` and take precedence in abbreviated maximum-width utilities.
- Builder sidebars use the shared 288px width token. The builder toolbar shows a Projects exit, viewport and history controls, Preview, and Export. The draft title sits above the editing area and moves into the toolbar in Preview. Narrow screens put Tools, device controls, and History on a second row. The History menu remains available on phones, with separate Undo and Redo buttons on wider screens. Preview keeps the device controls, Export, and the Edit action. Outside the builder, Home, How it works, Docs, and Projects share the same navigation in the same order. The current page is highlighted. The Open builder action stays visible, including on narrow screens where the page links sit on a second row.
- Public headers wrap on narrow viewports. The builder starts with **John Doe — Sample Portfolio**, and Projects labels the matching example card **Demo**. Its example address is `portfolio.example.com`, and its stats dialog labels the figures **Sample data**. Each **Edit site** link opens the same browser draft. Long domain values wrap, and modal inputs can shrink.
- Projects, the return to Page settings, the walkthrough's Open builder link, and list item move controls use the shared `DirectionArrow` icon. Text or an accessible name identifies each action.
- Add blocks, Layers, the inspector, and the Tools drawer share header insets and segmented controls with a visible active state. The drawer uses Build for Add blocks and Layers, and Edit for settings. Layers shows Text blocks in page order.
- Sidebars, menus, and other scroll panels share a thin scrollbar with a transparent track and a thumb colored by the nearest theme. Sidebar gutters keep fields aligned when content overflows. Chromium scrollbar arrows are hidden. Interactive controls receive visible keyboard focus. Reduced-motion preferences disable decorative animation and transitions.
- The onboarding flow, Export dialog, domain settings, analytics, and inspector popovers use the same surface, border, and text tokens as the rest of the application.
- How it works illustrates a selected Text block and the **Edit text on canvas** action. The figure caption explains how to edit a block, and the illustration stays out of keyboard navigation.
- Docs opens Builder help. Jump to links sit above the guide on narrow screens and in a sticky sidebar on wide screens. Headings stay visible below the public header when linked. Common questions use keyboard-accessible disclosures.

### C.2 Beginner-Friendly Builder Language and Visuals

The builder starts with one sample Text block. Choose Text in the existing Add blocks gallery on desktop or in mobile Tools. On an empty canvas, choose Add block and then Text. Choose Layers to browse the text in page order.

- **Direct editing**. A single click selects a Text block. Double-click the text to place the caret, press Enter on a focused block, or choose **Edit text on canvas**. Select words to open the floating **Bold**, **Italic**, and **Link** toolbar beside them. The toolbar and link editor follow the builder’s light or dark appearance. Choose **Link** on linked text to change or remove its address. If the address is invalid, the form keeps the typed value and selected text so you can correct the link and apply it again. While typing, Ctrl+Z or Command+Z undoes an edit within the block. Enter inserts a line break, and paste brings in plain text. Click or tap outside the editor, or press Ctrl+Enter or Command+Enter to save the text and formatting as one page history step. Escape closes the link input first if open, then cancels the edit, then clears block selection.
- **Text settings** display Typography first. **Text type** offers Paragraph and Heading 1–3 for the entire block on all devices. **Block font weight** sets the base weight of the entire block at the active device size. The first type change on older paragraphs adopts the new type’s size if the block carries an older starter size. Other custom typography and device overrides continue to apply. **Use type defaults** restores the current type’s size, weight, and line height on all devices and keeps the block’s text, formatting, and other styles. New paragraphs use 16 px regular weight, left alignment, relaxed line height, and the page font and color. Text uses the chosen color opacity. **For review** starts collapsed and contains the optional per-device **Line height** control, with Tight, Normal, and Relaxed choices. Spacing and Border open independently below.
- **Page settings** show Layout first, followed by Defaults for the page font and colors. Expand Page details for the title and description, or use Start blank under Page actions. Click empty canvas space or use the Page settings return link to leave a block’s settings.
- **Export:** The primary action is Export (download icon). The existing compilation endpoint prepares HTML; the dialog offers Download page as its single export action. There are no simulated upload/cache steps, demo live URL, or live-publishing success claims. Failed preparation closes the modal with a plain error; local compilation remains the network fallback. Download uses a sanitized, nonempty filename and revokes its temporary object URL. Live hosting is still unconnected.
- **Public copy:** Home and onboarding introduce the builder. How it works follows a sample portfolio through editing, preview, and download. Builder help uses the labels visitors see in the editor and covers first edits, arranging blocks, page and block settings, switching between Preview and Edit, downloading, and restoring work. Both pages explain that drafts are saved in the browser and online sharing requires hosting. Projects use short action names and identify sample stats.

### C.3 History and Quiet Feedback

- Undo/redo and choosing a past state update the page and History counter without pop-up notifications, including when a shortcut reaches the beginning/end.
- Continuous typing or color dragging in one field forms one undo step until a 750ms pause, another field, a selection change, or history navigation. Structural actions remain distinct. History is unlimited while the editor stays open; at most 10 states (including the current state) are saved across refresh/reopening. the first entry identifies Starting page, Blank page, or Saved draft. When the saved window omits older states, its first entry keeps the original action name, such as Edit text.
- Page appearance, colors, layout, and search settings participate in the same history as blocks. A changed incoming draft from another tab establishes a fresh local baseline; recent history is restored across reloads. Saved draft indicates a loaded draft with no earlier available history, such as a legacy save. Simultaneous edits use a deterministic per-tab tie-breaker so open tabs and the saved draft converge without repeated notifications or resets.
- The Recent changes menu uses a viewport-positioned body portal above the canvas frame. The selected state is marked, arrow keys/Home/End move focus, Escape returns focus to the trigger, and outside clicks/Tab dismiss it. Long histories scroll inside the menu.
- Routine feedback is quiet. Other notifications show at most three messages, refresh duplicates, expire automatically, fit phone widths, and can be dismissed. Only warnings use interrupting alert semantics.

### C.4 Delete Controls and History Arrows

- Undo/redo use one continuous return-arrow path with an attached arrowhead; redo mirrors the same shape. Both have 36px targets, clear focus/hover states, and their existing keyboard-shortcut tooltips.
- Every selected Text block has a Delete action.
- The side controls follow the selected block and hide when it scrolls out of view. **Move up** is unavailable for the first block and **Move down** for the last. **Duplicate** selects the copy, brings it into view, and shows its controls. While dragging, the surrounding blocks make room for an outlined preview that uses the dragged Text block’s actual content and dimensions.
- Layers shows an always-visible trash button on each browsing row, with a specific accessible name such as Delete Introduction. Other row actions appear below the selected row so they do not squeeze the layer name. Delete or Backspace removes a focused row; keyboard events from name fields and action buttons do not trigger row deletion or selection.

### D. Saved Theme Colors

Defaults provides direct background and text color pickers. The swatches in the pickers use the draft's palette, including any custom brand colors saved by older drafts. The canvas and HTML export apply the saved palette as CSS variables so blocks can share those colors.

### E. Global Page Styles & Layout Customization

Aether Studio supports page-level style overrides and layout alignment configurations that apply globally to the compiled document and align edit-mode workspace visual frames in a true WYSIWYG experience:

1. **Global Canvas Styles**:
   - **`fontFamily`**: Sets the global font for the body element (searchable from the Google Fonts API registry).
   - **`backgroundColor`**: Configures the overall page backdrop fill (defaults to white `#ffffff`, customizable via HEX or theme swatch color variable).
   - **`textColor`**: Overrides the base typography text color.

2. **Page layout**
   - **Page padding** (`padding`) adds room between the page edge and its content. New pages start at 24 px on all sides. Full width with 0 px left and right padding lets full-width blocks reach the page edges.
   - **Gap between blocks** (`gap`) sets the vertical space between neighboring blocks on the page. New pages start at 16 px.
   - **Content area** (`widthMode`) limits how wide the centered block stack can grow. The presets are Up to 768 px (default), Up to 1,024 px, Up to 1,280 px, and Full width. The stack shrinks to fit smaller screens.

3. **Block settings** include Padding inside the block and Margin around it under Spacing. Each has an All sides control for even spacing and an Each side control for top, right, bottom, and left. Page padding uses the same controls. All sides is the default for new spacing settings. Switching back to All sides applies the top value to all four sides. Older unequal spacing opens in Each side and keeps its values. Block spacing can be adjusted at different preview sizes. Reset returns to the wider layout’s value.


---


## 2. Strict Measurements & Sizing Scale

To ensure components look consistent and measurements are accurate throughout the application, we avoid using ad-hoc sizing values (`w-[134px]`, `text-[17px]`, `p-[11px]`). Instead, we define strict measurement scales.

### A. Spacing Scale (Margins, Padding, Gaps)
The spacing scale relies on multipliers of `4px` (`0.25rem`) to maintain perfect layout alignments:

| Name | Rem Value | Pixel Value | Typical Use Cases |
| :--- | :--- | :--- | :--- |
| **`space-none`**| `0rem` | `0px` | Reset margin, padding, or gap styles |
| **`space-xs`** | `0.25rem` | `4px` | Tiny gaps between icon and text, micro-paddings |
| **`space-sm`** | `0.5rem` | `8px` | Gap between list items, padding for inner components |
| **`space-md`** | `1rem` | `16px` | Card/panel padding, component gaps, general layout padding |
| **`space-lg`** | `1.5rem` | `24px` | Page container padding, spacing between main layout sections |
| **`space-xl`** | `2rem` | `32px` | High-level section margins, canvas margins |
| **`space-2xl`**| `3rem` | `48px` | Outer boundaries of visual builder canvas |

### B. Typography Hierarchy (Strict Font Sizes & Weights)
Fonts will utilize the project's standard Geist Sans and Geist Mono families, as well as selected brand typography from the Google Fonts API. Standard font size tokens are defined below:

| Token | CSS Font Size | Line Height | Purpose |
| :--- | :--- | :--- | :--- |
| **`text-xs`** | `0.78125rem` (12.5px) | `1rem` (16px) | Tooltips, element type labels, metadata, shortcuts |
| **`text-sm`** | `0.90625rem` (14.5px)| `1.25rem` (20px)| Secondary labels, input contents, list descriptions |
| **`text-md`** | `1rem` (16px) | `1.5rem` (24px) | Body copy, primary action label, default inputs |
| **`text-lg`** | `1.125rem` (18px)| `1.75rem` (28px)| Sub-headings, section titles inside sidebar |
| **`text-xl`** | `1.25rem` (20px) | `1.875rem` (30px)| Panel headers, cards titles |
| **`text-2xl`**| `1.5rem` (24px) | `2rem` (32px) | Primary dashboard title, main builder layout title |
| **`text-3xl`**| `1.875rem` (30px)| `2.25rem` (36px)| Builder editor logo title |

### C. Google Fonts API Typography Registry
To support brand personalization while maintaining edge performance limits, Aether Studio integrates a searchable Google Fonts registry.

1. **Supported Registry**: A curated set of 25 popular Google Fonts is available out-of-the-box (e.g. *Inter, Roboto, Poppins, Outfit, Montserrat, Playfair Display, Lora, Georgia, Space Grotesk, Syne, Roboto Mono*, etc.).
2. **On-Demand Font Previews**: The style inspector dropdown pre-fetches and previews the fonts in real time using a combined Google Fonts stylesheet.
3. **Workspace Canvas Invalidation**: The canvas dynamically scans active elements, filters unique custom fonts, and loads only the required families in the device view frame.
4. The HTML compiler adds an `@import` for each custom font family used by the page.

### D. Standard Component Heights & Widths (Layout Constants)
Sidebar panels and components must lock to strict pixel sizes to prevent layout shifting on viewport changes:

- **Sidebar Width (Left/Right Panels)**: `288px` (`w-sidebar-w`), with the mobile drawer capped to the viewport.
- **Header Height**: Exactly `64px` (`h-16`).
- **Canvas Top Bar Height**: Exactly `48px` (`h-12`).
- **Button Heights**:
  - Small: `32px` (`h-8`)
  - Medium (Default): `40px` (`h-10`)
  - Large: `48px` (`h-12`)
- **Border Radii**:
  - Input/Button: `8px` (`rounded-lg`)
  - Sidebars/Tooltips: `12px` (`rounded-xl`)
  - Dashboard Cards: `16px` (`rounded-2xl`)

### E. Spacing for Labels & Descriptions (Preventing Text Collision)
To ensure proper vertical rhythm and readability throughout the dashboard interface, adjacent text blocks (such as a label/header and its subtext/description) must adhere to these defensive layout rules:
1. **Avoid `leading-none` on Text Elements with Descriptions**: The `leading-none` utility forces a tight line-height of `1` which risks text collision or overlap (especially for letters with descenders/ascenders). Instead, use `leading-snug`, `leading-normal`, or let elements inherit standard text line heights.
2. **Defensive Margins and Gaps**: Descriptions or subtexts stacked under labels must not use layout margins smaller than `4px`. Replace instances of `mt-[2px]` or `mb-[2px]` with `mt-xs` (`mt-[4px]`) or `mb-xs` (`mb-[4px]`) to give elements breathing room. When using flexboxes, utilize a vertical gap scale of `gap-xs` or `gap-sm` instead of extremely small custom layouts.

---

## 3. Mobile-First & Responsive Canvas Strategy

The builder interface responds to the browser window size. The canvas device controls set the width used to preview the page being built.

### A. Responsive Dashboard Layout Adaptability
| Viewport | Screen Width | Layout Adjustment |
| :--- | :--- | :--- |
| **Narrow editor** | Below `64rem` | Both sidebars move into **Tools**. Choose **Build** for Add blocks and Layers or **Edit** for page and block settings. |
| **Desktop editor** | `64rem` and above | Add blocks and Layers appear on the left. Page and block settings appear on the right. |

### B. The Canvas Frame (Responsive Preview Engine)
Edit mode renders selectable React blocks; Preview renders compiled HTML in a scrolling iframe at the same frame width and height. Desktop fills the available workspace and displays its actual page width. Tablet starts at 768px and Phone at 375px, excluding device borders. Larger frames remain horizontally scrollable on small screens. Both editor and export reserve a stable, standard scrollbar gutter.

`src/lib/responsive.ts` defines the authored page breakpoints: Mobile at <=640px, Tablet at <=1024px, Desktop above 1024px. A ResizeObserver measures the page viewport before page padding. The renderer uses this measured breakpoint, including when a fluid Desktop frame is narrower than 1025px. The toolbar shows which device the inspector edits. The inspector shows a device message only when the measured canvas breakpoint differs from the selected device. Host browser media classes must not control authored block layouts. Page padding, width, gaps, and Text typography share values with the compiler. The editor and Preview use thin scrollbars. An edge-to-edge page leaves the full viewport available when scrolling is unnecessary.

### C. Device-Specific Style Breakpoint Overrides
Styles cascade from Desktop through Tablet to Phone. The selected toolbar device sets the editing scope. Inherited settings identify their source, and Reset clears the selected device’s override. Text spacing, colors, and typography can vary by breakpoint.

### D. Resizing and Scrolling
Tablet and Phone frame edges provide pointer resize handles with a live width label; double-click restores the preset. Phone widths are bounded to 320–640px and Tablet to 480–1280px. Pointer capture, cancellation, device/mode changes, and unmount clean up listeners. Resize uses the initial width and pointer delta so changing geometry does not feed back into the gesture. The outer workspace scrolls horizontally; the page or preview iframe owns vertical scrolling.

---

## 4. Components UI Inventory (Workspace Outline)

The builder's interactive UI starts in `src/app/builder/_builder/builder-workspace.tsx`.

```
src/app/builder/_builder/
├── builder-workspace.tsx          # Connects editor actions to the screen
├── canvas/                       # Page frame, Text, typing, selection, and drag controls
├── panels/
│   ├── left-sidebar.tsx           # Add Text and Layers
│   ├── component-tree.tsx         # Text layer rows and actions
│   ├── right-sidebar.tsx          # Page and Text settings panels
│   ├── right-sidebar/             # Inspector sections, dropdowns, and color pickers
│   └── dashboard-navbar.tsx       # Mobile Tools drawer
├── toolbar/                      # Header, device controls, history, and notifications
├── state/                        # Document changes and undo/redo
├── persistence/                  # Draft saving, recovery, and tab sync
└── export/                       # HTML preparation and download dialog
```

The sample project card and project dialogs live in `src/app/projects/_components/`.

### A. Consistency Rules (Guarding Layout Quality)
1. **Layout Wrapper Limits**: Keep the editor frame fixed to the viewport while the canvas owns its scrolling.
2. **Interactive States**: Use visible hover and keyboard focus cues on controls.
3. **Canvas Outlines**: A solid outline identifies the selected Text block. A dashed hover outline can suggest a target before selection. During inline editing, one quieter outline marks the writable area inside the block padding. Outlines are hidden during dragging, resizing, and Preview.

4. **History Stack Dropdown**: Integrated directly into the top header navbar adjacent to the Undo/Redo buttons. Renders a compact state selector pill (`History (X/Y)`) that stays visible across all history stack lengths and opens an overlay dropdown menu containing scrollable time-travel steps dynamically labeled based on elements added, deleted, edited, or reordered. Automatically synchronized during `localStorage` hydration and `BroadcastChannel` multi-tab state sync.
5. **Add blocks**: The gallery retains its card layout, search, and category filters. Text is the only card. Layout, Media, and unmatched searches display the existing empty state.
6. **Layers Panel**: Rows follow the order of Text on the page. Select, rename, duplicate, move, or delete a block from Layers.
7. **Dropdowns and pickers**: Style dropdowns, the font picker, and color pickers open above the canvas and inspector, including inside the narrow-window drawer. Menus flip upward when there is more room above and scroll when space is limited. Clicking outside dismisses the popup. Escape closes the popup and returns focus to its trigger. A second Escape closes the drawer. Export and project dialogs sit above editor menus.
8. **Color pickers** use the same controls for page backgrounds, page text, block text, and borders. The saturation and brightness handle stays visible at the edges. Hue and opacity have separate keyboard-operable sliders. The opacity track uses the current color. Named swatches mark the active color, and the format selector changes how the color is displayed. Type a HEX, RGB, or HSL value and press Enter or Apply to commit it. Invalid input leaves the canvas color unchanged.
9. **Action Icons Visual Clarity**: To ensure toolbars and action controls are highly intuitive and visually distinct, icons representing duplicate actions must use overlapping offset rectangles (representing cloning or copying) rather than aligned overlapping boundaries that risk visual blending or merging.


---

## 5. Tailwind CSS v4 Spacing & Max-Width Caveats

> [!WARNING]
> When defining custom spacing tokens inside the `@theme` directive in Tailwind CSS v4 (e.g., `--spacing-lg: 1.5rem`), Tailwind replaces its default spacing keys.
> 
> A critical side-effect of this behavior is that utility classes such as `max-w-sm`, `max-w-md`, `max-w-lg`, and `max-w-xl` will automatically resolve directly to these customized spacing scale keys (e.g., `max-w-lg` resolves to exactly `1.5rem` / `24px` instead of `32rem` / `512px`).
> 
> To prevent modals and containers from being squished, developers **must** use explicit pixel values or custom width tokens for all width-constrained wrappers:
> 
> *   Use `max-w-[384px]` instead of `max-w-sm`
> *   Use `max-w-[448px]` instead of `max-w-md`
> *   Use `max-w-[512px]` instead of `max-w-lg`
> *   Use `max-w-[576px]` instead of `max-w-xl`
> *   Use `max-w-[672px]` instead of `max-w-2xl`
> *   Use `max-w-[1024px]` instead of `max-w-5xl`
> *   Use `max-w-[1152px]` instead of `max-w-6xl`
> *   Use `max-w-[1280px]` instead of `max-w-7xl`

---

## 6. Arranging Text Blocks

Text blocks form one vertical stack. **Add text** inserts after the selected block or at the end of the page. **Move up** and **Move down** in Layers reorder the stack.

Mouse and pen users can drag a block or its left-side grip. Touch dragging uses the grip so the page can still scroll. The Text block follows your grab point up and down, and neighboring blocks make room as its center passes theirs. **Drop here** appears on the held block when releasing will change its position. Releasing moves the block into the open space and creates one undo step. Press Escape or release outside the canvas to return it to its original position.

Page settings → Layout sets the starting content width to a maximum of 768 px, the page padding to 24 px, and the gap between blocks to 16 px. Text begins with 0 px padding and margin, so the page supplies the default spacing. Use the Text block’s Spacing controls for an individual adjustment. Saved block and page spacing is preserved. The editor and compiled HTML use the same spacing tokens.

### Builder cursors

The editor appearance switches all eight cursor shapes between light and dark artwork. Each shape has a native fallback, which the builder uses in forced-colors mode and on devices without a fine pointer.

| Cursor | Where it appears |
| --- | --- |
| Arrow | Empty workspace and passive surfaces |
| Pointing hand | Selectable blocks, links, and enabled controls |
| I-beam | Text fields and inline text editing |
| Open hand | The selected block’s grip or the nearby target for a small block |
| Closed hand | While holding the grip or dragging a block |
| Horizontal resize | The side handles of the tablet and phone viewport |
| Crosshair | The two-dimensional color picker |
| Slashed circle | Disabled controls, including unavailable Undo and Redo |

The pointing, open, and closed hands share the same fill and outline colors in each theme. The open and closed shapes show whether a block is being held. **Drop here** marks a valid destination. Preview pages and downloaded HTML use their own cursor styles.

---

## 7. Defensive Coding & Edge Cases Prevention

To guarantee builder stability and compiled page security under draft restoration, user-entered content, and local state persistence, the system implements the following defensive coding constraints:

### A. LocalStorage & Multi-Tab State Integrity
- **SSR-Hydration Safety for LocalStorage**: Never evaluate `localStorage` inside `useState` initializers using `typeof window !== "undefined"` checks, as this causes server/client hydration mismatches (server renders `false` while client renders `true`). Instead, initialize component state to a deterministic default (matching SSR output) and synchronize `localStorage` state inside a post-hydration `useEffect` hook.
- **Nested Merging**: When recovering state configurations (`PageSettings`) from `localStorage` or tab-to-tab synchronization (`BroadcastChannel`), the merging logic must perform deep/nested merging on sub-objects (like `themePalette`). Shallow spreads of parent objects are banned to prevent older/partial configuration datasets from corrupting nested palette fields with `undefined` values.
- **Array Verification**: Any canvas tree JSON loaded from local storage must be explicitly validated as an array prior to updating React state to prevent parsing errors/malformed objects from crashing the tree hierarchy.

### B. Color Input Integrity & Verification

The color picker accepts three-, four-, six-, and eight-digit HEX values, RGB and HSL values, and transparent. The text field validates the complete color before applying it and keeps keyboard focus after Apply. Incomplete values and out-of-range channels stay in the field for correction. Theme variables resolve through the page palette. Changing the display format keeps the underlying color, and each picker remembers its selected format while its setting stays mounted.

The saturation and brightness area uses pointer capture and arrow-key input. Hue and opacity use native range controls. Lowering opacity to zero preserves the color channels so the original hue returns if opacity is raised again. The typed HEX, RGB, and HSL formats describe the same color to the precision shown in the interface.

### C. Recovery of Older Drafts

The builder keeps existing Text blocks, including those previously inside a layout, in their page order. Other block types are omitted from the canvas and from undo history. A draft with no Text opens empty.

### D. Security & Injection Guards in Compiled Pages
- **HTML Character Escaping**: User settings directly compiled into document head metadata tags (e.g., `<title>`, `<meta name="description">`, `<link rel="icon">`) are passed through HTML character escapes to prevent tag breakout and arbitrary script injections.
- **Script Tag Closures**: User-supplied Header Javascript scripts (`customJs`) are verified to prevent premature closure of script tags (`</script>`).

### E. Touch Accessibility & Portal Positioning Synchronization
- **Touch support**: The color plane uses Pointer Events for mouse, pen, and touch. Hue and opacity use native range controls.
- **Capture-Phase Window Listeners**: Window-level event bindings (such as `scroll`) must utilize capture propagation (`{ capture: true }`) to correctly intercept scrolling events from nested containers like sidebars, allowing accurate re-alignments of absolute-positioned Portal components.
- **Draggable Handle Transitions**: Draggable elements (like the saturation-value pointer and slider handles) must not use CSS transitions (`transition-all`) while active to prevent cursor lag.

### F. Text Styling

Text inherits the page font and text color by default. The **Typography** section offers font, size, color, alignment, and weight. The **Use page color** control returns to the page’s color, while Reset on a breakpoint restores the wider style. The **Border** section controls border style, thickness, and color.

## Starter Template and Draft Recovery

New drafts start with one Text block. **Page settings → Page actions → Start blank** clears the page in one undoable action, and the empty canvas shows **Add block → Text**. Drafts saved before the Text-only builder keep their existing Text blocks and Text settings. The remaining text is placed directly on the page.

### History After Refresh

While open, the editor retains every history state. After refresh/reopening, it recovers up to 10 states, including the current state (up to nine undo steps). The current page and its nearest undo states take priority; spare space retains redo states. The saved history pointer is restored, including when refreshing after Undo. The history button tooltip states the saved limit.

Saving runs during normal autosave and flushes before refresh/closing. Each tab retains its own history while receiving live page changes safely. Older drafts without saved history load as one Saved draft state and begin recording history going forward. Storage failures show a warning; saved history cannot reconstruct edits from before this feature was enabled.


Saved history uses the same action names throughout the list, including the first retained entry after the 10-state cutoff. There is no special Earlier changes row. Legacy entries whose original name was previously discarded display Edit page.


### Drag Presentation

The held Text block keeps its width and wrapping. A pale blue dashed frame follows it while neighboring blocks animate into their projected positions. With reduced motion enabled, the held block still follows the pointer and the neighbors move immediately into position.

### Selecting Thin and Tiny Components

In edit mode, components narrower or shorter than 24px have a 48px selection and drag area on that axis. This applies to empty or short Text blocks as well. This extra pointer tolerance is invisible. The hover and selection outlines follow the actual block, and the label and action toolbar are positioned from that boundary. Different block sizes or spacing can still produce different outlines. Authored dimensions and page spacing remain unchanged; Preview and export contain only the actual content.

Direct clicks on content and editor controls take priority over nearby targets. Overlapping tolerances choose the nearest actual edge within the visible canvas. Mouse/pen dragging can begin in the tolerance area; touch scrolling stays available and selection occurs on tap. Scrolling, leaving the canvas, blur, resizing, drag/preview mode, and removal clear the nearby-hover cue.
