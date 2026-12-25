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

The workspace backdrop and canvas frame follow the editor appearance. The page content container has `.light`, while its authored background, text, font, and `--brand-*` values still come from page settings. This keeps the actual page faithful in both editor themes.

The canvas and desktop inspector share a rounded workspace with a page title bar. The canvas sits within a plain backdrop and its own rounded frame. The Add blocks and Layers panel stays to the left. The inspector places the selected block title and category controls directly above the editable fields. A selected top-level block shows a drag grip on the left and a vertical rail on the right with grouped move arrows, Duplicate, and Delete. Inside a Container, the grip, block label and actions appear together above or below the selected child.

The canvas frame fills the available workspace width.

### C.1 Visual Standards Across Routes

- Use restrained neutral cards and separators, with fewer gradients, colored shadows, glows, and uppercase labels.
- At the 64rem desktop breakpoint, the builder toolbar, sidebar panels, title bar, and overlays use `.builder-ui` for a modest increase in label and icon sizes. Small labels are 13.5px and sidebar titles are 16px at the default browser font setting. The public site and narrow builder layouts keep their original sizing. Canvas text uses authored styles.
- The How it works and Docs introductions reference Tailwind's `--container-*` width tokens directly. The project spacing tokens share names such as `md` and `xl` and take precedence in abbreviated maximum-width utilities.
- Builder sidebars share a 288px width token. The toolbar shows Projects, History, and a theme toggle. The draft title stays above the canvas. Narrow screens put Tools and History on a second row. The History menu remains available on phones, and wider screens also show Undo and Redo. Outside the builder, Home, How it works, Docs, and Projects share consistent navigation, with the current page highlighted.
- Public headers wrap on narrow viewports. The builder starts with **John Doe — Sample Portfolio**, and Projects labels the matching example card **Demo**. Its example address is `portfolio.example.com`, and its stats dialog labels the figures **Sample data**. The **Sample projects** heading and **Add sample card** buttons identify the temporary examples. Each **Open builder** link opens the same browser draft. **Preview domains** edits the sample card for this visit. Its DNS records are illustrative. **View sample stats** shows page views, form submissions and an example week. Long domain values wrap, and modal inputs can shrink.
- Button uses a pointer over a rounded button. Container uses a dashed boundary around two offset blocks. The same artwork appears in Add blocks (46 px), Layers and empty block pickers (16 px), the inspector header (20 px), canvas hover and drag labels (16 px), and the selected block label (14 px). Block names provide accessible labels. Action icons keep their own meanings.
- Projects, the return to Page settings, the walkthrough's Open builder link, and list item move controls use the shared `DirectionArrow` icon. Text or an accessible name identifies each action.
- Add blocks, Layers, the inspector, and the Tools drawer share header insets and segmented controls with a visible active state. The drawer uses Build for Add blocks and Layers, and Edit for settings. Layers indents children under their containers.
- Sidebars, menus, and other scroll panels share a thin scrollbar with a transparent track and a thumb colored by the nearest theme. Sidebar gutters keep fields aligned when content overflows. Chromium scrollbar arrows are hidden. Interactive controls receive visible keyboard focus. Reduced-motion preferences disable decorative animation and transitions.
- The onboarding flow, domain settings, analytics, and inspector popovers use the same surface, border, and text tokens as the rest of the application.
- How it works illustrates a selected Text block and the **Edit text on canvas** action. The figure caption explains how to edit a block, and the illustration stays out of keyboard navigation.
- Docs opens Builder help. Jump to links sit above the guide on narrow screens and in a sticky sidebar on wide screens. Headings stay visible below the public header when linked. Common questions use keyboard-accessible disclosures.

### C.2 Beginner-Friendly Builder Language and Visuals

The builder starts with one sample Text block. Choose Text in the existing Add blocks gallery on desktop or in mobile Tools. The empty canvas shows only **Add block** until you open the block picker. The gallery uses block descriptions for search and shows each block’s icon and name. Choose **Layers** to browse blocks in page order. An empty list shows **No layers yet**.

- **Direct editing**. A single click selects a Text block. Double-click the text to place the caret, press Enter on a focused block, or choose the pencil button (**Edit text on canvas**). Select words to open the floating **Bold**, **Italic**, and **Link** toolbar beside them. The toolbar and link editor follow the builder’s light or dark appearance. Choose **Link** on linked text to change or remove its address. If the address is invalid, the form keeps the typed value and selected text so you can correct the link and apply it again. While typing, Ctrl+Z or Command+Z undoes an edit within the block. Enter inserts a line break, and paste brings in plain text. Click or tap outside the editor, or press Ctrl+Enter or Command+Enter to save the text and formatting as one page history step. Escape closes the link input first if open, then cancels the edit, then clears block selection.
- **Text settings** open with **Typography** expanded. Collapse it to reach **Spacing** and **Border** more quickly. **Text type** offers Paragraph and Heading 1–3 for the entire block. **Weight** sets the base weight of the entire block. The first type change on older paragraphs adopts the new type’s size if the block carries an older starter size. Other custom typography continue to apply. **Use type defaults** restores the current type’s size, weight, and line height and keeps the block’s text, formatting, and other styles. New paragraphs use 16 px regular weight, left alignment, relaxed line height, and the page font and color. Text uses the chosen color opacity. **Line height** appears in **Typography**, with Tight, Normal, and Relaxed choices. **Spacing** and **Border** open independently below.
- **Page settings** opens with **Title & reset** and **Layout** expanded. Change the page title or use **Start blank** in the first card. Starting blank removes all blocks and resets the page settings in one undoable action. Layout contains Content width and Page padding. Block gap appears with two or more top-level blocks. **Fonts & colors** contains the page font, default text color and background. Click empty canvas space or the Page settings return link to leave a block’s settings.
- **Public copy:** Home and onboarding introduce the builder. How it works follows a sample portfolio through editing. Builder Help covers editing, arranging blocks, settings, and recovering drafts saved in the browser. Projects use short action names and identify sample stats.

### Inspector layout

The 288 px inspector and mobile Edit drawer use the same collapsible cards. Each heading keeps its icon, title and arrow together. Click a heading or use Enter or Space. Top-level cards stay separate. A vertical guide inside each card branches to its rows and nested sections. Each deeper level indents its labels while controls, hints and reset actions stay aligned to the same column. Below 13.5 rem of usable width, labels stack above controls. Color pickers hide the arrow when space is needed for the full hex value.

Each branch meets the center of its label, including wrapped labels and the resizable Caption field. In the two-column layout the line continues beside help text to the first child. Page padding, block padding and margin show one value or four side values directly below the All/Each switch. Reserve helper text for information the label and value cannot convey, such as inheritance or validation errors. Choosing Solid, Dashed or Dotted reveals **Thickness** (1–8 px) and **Color**. A new border starts at 1 px in `#dedee3`. Choosing **None** hides the controls and preserves their values for the next time you enable a border. Closing a card hides its entire group and preserves its values and open subsections. Tab and Shift+Tab skip hidden controls in the Edit drawer.

Image URL and Destination errors appear below their inputs. Image width, loading, aspect ratio and fit show compact values when closed. Open the menu to see the full descriptions.

**Typography** groups font, size and weight above a divider, with line height, alignment and color below. Text blocks also have Text type. The alignment buttons expose the direction and selection to assistive technology. The same card appears as a collapsed subsection under Image → Content → Caption with its own values and defaults.

#### When controls appear

The inspector displays the values in use on the canvas. A new border starts at 1 px. Some older Buttons and Containers have a border style with no saved thickness. These show 0 px and stay invisible until you increase the thickness. Older vertical margins show separate top and bottom values with zero at the sides. A Free layout with an implicit 300 px minimum shows Auto while stacked. An explicitly saved minimum stays in effect.

The same option group follows the same visibility rules wherever it appears in the desktop inspector and mobile Edit drawer. The inspector follows the current canvas layout. A hidden style control keeps its value. For example, select Row and set Alignment to Center. If the children fill the height of their line, Alignment disappears. Increase the minimum height to give them room and Center returns.

- **Page settings** shows Block gap when there are at least two top-level blocks. Children inside a container count toward that container’s Gap.
- **Links** show Open in new tab for a valid destination. A linked image needs a Link label when its alt text is blank.
- **Container** shows Distribution when there is space along the layout direction and Alignment when the children can move across it. Each wrapped line is considered separately. Wrap requires at least two children. Gap normally needs two children, but it also changes the width of a multi-column grid with just one child.
- **Responsive stacking** hides the original row wrapping, grid columns and Free positions while the group is stacked. When narrow stays available. Choose Keep layout to work with the original mode at that width.
- **Free position** replaces a nested container’s Width, Min width and Max width while active. A child at 100% width has no horizontal travel. A child that fills the available height has no vertical travel.
- **Image** hides placement alignment at full width. The caption keeps its own typography controls. Image fit depends on a fixed aspect ratio. For Container backgrounds, Cover hides Repeat because the image fills the area.
- **Text and Button** show text alignment when the text can move within its box. A fitted button can move within its wrapper when there is room. A full-width button supports label alignment and hides button placement.

### C.3 History and Quiet Feedback

- Undo/redo and choosing a past state update the page and History counter without pop-up notifications, including when a shortcut reaches the beginning/end.
- Consecutive edits to the same Text content or caption color within 750 ms can share one undo step. Changing fields, changing the selection or navigating History ends that group. Edits to the caption text itself are separate steps.
- The open editor keeps the full history. After a refresh, up to 10 states remain, including the current one. The first entry identifies Starting page, Blank page or Saved draft. If earlier states fell outside the saved window, the first entry keeps its original action name, such as Edit text.
- Page appearance, colors, layout, and the page title participate in the same history as blocks. A changed incoming draft from another tab establishes a fresh local baseline; recent history is restored across reloads. Saved draft indicates a loaded draft with no earlier available history, such as a legacy save. Simultaneous edits use a deterministic per-tab tie-breaker so open tabs and the saved draft converge without repeated notifications or resets.
- History opens directly to the list of changes. The menu uses a viewport-positioned body portal above the canvas frame. The selected state is marked, arrow keys/Home/End move focus, Escape returns focus to the trigger, and outside clicks/Tab dismiss it. Long histories scroll inside the menu.
- Routine feedback is quiet. Other notifications show at most three messages, refresh duplicates, expire automatically, fit phone widths, and can be dismissed. Only warnings use interrupting alert semantics.

### C.4 Delete Controls and History Arrows

- Undo/redo use one continuous return-arrow path with an attached arrowhead; redo mirrors the same shape. Both have 36px targets, clear focus/hover states, and their existing keyboard-shortcut tooltips.
- Every selected Text block has a Delete action.
- The side controls follow the selected block and hide when it scrolls out of view. **Move up** is unavailable for the first block and **Move down** for the last. **Duplicate** selects the copy, brings it into view, and shows its controls. While dragging, the surrounding blocks make room for an outlined preview that uses the dragged Text block’s actual content and dimensions.
- Layers shows an always-visible trash button on each browsing row, with a specific accessible name such as Delete Introduction. Other row actions appear below the selected row so they do not squeeze the layer name. Delete or Backspace removes a focused row; keyboard events from name fields and action buttons do not trigger row deletion or selection.

### D. Saved Theme Colors

**Fonts & colors** provides direct background and text color pickers. The swatches in the pickers use the draft's palette, including any custom brand colors saved by older drafts. The canvas applies the saved palette as CSS variables so blocks can share those colors.

### E. Global Page Styles & Layout Customization

Page settings control the canvas background, page typography, and block layout.

1. **Global Canvas Styles**:
   - **`fontFamily`**: Sets the global font for the body element (searchable from the Google Fonts API registry).
   - **`backgroundColor`**: Configures the overall page backdrop fill (defaults to white `#ffffff`, customizable via HEX or theme swatch color variable).
   - **`textColor`**: Overrides the base typography text color.

2. **Page layout**
   - **Page padding** (`padding`) adds room between the page edge and its content. New pages start at 24 px on all sides. Full width with 0 px left and right padding lets full-width blocks reach the page edges.
   - **Block gap** (`gap`) sets the vertical space between neighboring blocks on the page. New pages start at 16 px.
   - **Content width** (`widthMode`) limits how wide the centered block stack can grow. The presets are Up to 768 px (default), Up to 1,024 px, Up to 1,280 px, and Full width. The stack shrinks to fit smaller screens.

3. Every block’s **Spacing** card includes Padding inside the block and Margin around it. Each has an **All** control for even spacing and an **Each** control for top, right, bottom, and left. Page padding uses the same controls. **All** is the default for new spacing settings. Switching back to **All** applies the top value to all four sides. Older unequal spacing opens in **Each** and keeps its values.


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
3. **Workspace Canvas Invalidation**: The canvas dynamically scans active elements, filters unique custom fonts, and loads only the required families in the canvas.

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

The builder interface responds to the browser window size.

### A. Responsive Dashboard Layout Adaptability
| Viewport | Screen Width | Layout Adjustment |
| :--- | :--- | :--- |
| **Narrow editor** | Below `64rem` | Both sidebars move into **Tools**. Choose **Build** for Add blocks and Layers or **Edit** for page and block settings. |
| **Desktop editor** | `64rem` and above | Add blocks and Layers appear on the left. Page and block settings appear on the right. |

### B. The Canvas Frame

The canvas fits the available workspace and displays the same block styles at every width. It owns page scrolling. A full-width page with no side padding leaves the scrollbar gutter available for content when scrolling is unnecessary.

---

## 4. Components UI Inventory (Workspace Outline)

The builder's interactive UI starts in `src/app/builder/_builder/builder-workspace.tsx`.

```
src/app/builder/_builder/
├── builder-workspace.tsx          # Connects editor actions to the screen
├── canvas/                       # Page frame, Text, Image, typing, selection and drag controls
├── panels/
│   ├── left-sidebar.tsx           # Add blocks and Layers
│   ├── component-tree.tsx         # Layer rows and actions
│   ├── right-sidebar.tsx          # Page and block settings panels
│   ├── right-sidebar/             # Inspector sections, dropdowns, and color pickers
│   └── dashboard-navbar.tsx       # Mobile Tools drawer
├── toolbar/                      # Header, history, theme, and notifications
├── state/                        # Document changes and undo/redo
└── persistence/                  # Draft saving, recovery, and tab sync
```

The sample project card and project dialogs live in `src/app/projects/_components/`.

### A. Consistency Rules (Guarding Layout Quality)
1. **Layout Wrapper Limits**: Keep the editor frame fixed to the viewport while the canvas owns its scrolling.
2. **Interactive States**: Use visible hover and keyboard focus cues on controls.
3. **Canvas Outlines**: A solid outline identifies the selected block. A dashed hover outline can suggest a target before selection. During inline editing, one quieter outline marks the writable area inside the block padding. Outlines are hidden during dragging.

4. **History Stack Dropdown**: Integrated directly into the top header navbar adjacent to the Undo/Redo buttons. Renders a compact state selector pill (`History (X/Y)`) that stays visible across all history stack lengths and opens an overlay dropdown menu containing scrollable time-travel steps dynamically labeled based on elements added, deleted, edited, or reordered. Automatically synchronized during `localStorage` hydration and `BroadcastChannel` multi-tab state sync.
5. **Add blocks**: The gallery retains its card layout, search, and category filters. Choose **Content** for Text and Button, **Media** for Image or **Layout** for Container. The empty state appears when the selected category or search has no matches.
6. **Layers Panel**: Rows follow block order on the page. Select, rename, duplicate, move, or delete a block from Layers.
7. **Dropdowns and pickers**: Style dropdowns, the font picker, and color pickers open above the canvas and inspector, including inside the narrow-window drawer. Menus flip upward when there is more room above and scroll when space is limited. Clicking outside dismisses the popup. Escape closes the popup and returns focus to its trigger. A second Escape closes the drawer. Project dialogs sit above editor menus.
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

## 6. Arranging Blocks

With no selection, new blocks go to the end of the page. Select a Container to add a child or select another block to add a sibling after it. Empty containers also offer their own **Add block** picker.

**Layers** shows nested groups in page order. Choose a block, then set **Parent** to a container or **Page**. Use **Move up** and **Move down** to change sibling order. Renaming a container makes it easier to find in the Parent list. Duplicate and Delete include the entire group. Undo reverses either action in one step.

Drag a block with a mouse or pen, or use the grip on touchscreens. On a page with containers, aim inside a container to move a block into it or at a sibling’s edge to insert beside it. Escape cancels a drag.

### Button

Choose **Content → Button**. In **Label & link**, enter a label and a destination. A blank label displays **Button**. Open **Typography** beneath Label to style it. **Size & position** offers Fit label and Full width. Position moves a fitted button within the available space. **Fill, border & effects** includes background, border, corners and hover effects.

Button and Image accept HTTP or HTTPS URLs, page paths starting with a single slash, fragments, email links and phone links. Clearing Destination resets the tab choice. Click the arrow beside a valid destination to test it in a new tab. A regular click on the canvas selects the block.

### Container

Choose **Layout → Container** and add blocks to it. New containers start as a vertical stack with 16 px padding and gap. Select the container to edit its layout, or select a child to change that block. Containers can nest and each has its own layout.

| Layout mode | What it controls |
| --- | --- |
| **Stack** | Children run vertically. Distribution controls vertical placement and alignment controls horizontal placement. |
| **Row** | Children run horizontally. Choose one row or allow wrapping. Distribution runs across the row and alignment runs vertically. |
| **Grid** | Choose one to six equal columns. Children fill cells in Layers order. Alignment positions them vertically within each cell. |
| **Free** | Drag children to place or overlap them. Select a child for **Free position**. Use Layers to reach covered blocks or change their parent. Later siblings paint on top. |

**Free position** works for Text, Image, Button and nested Container blocks. The width starts at 50% of the available content width and accepts 10–100%. Horizontal and vertical positions run from 0% to 100% of the room left after the child's size and margins. A value of 100% reaches the far edge. Positioning overrides the child’s normal width while Free is active. A Free container starts with a 300 px minimum height unless a height or limit is specified. A direct drag shows the moving block. When moving between containers the outline estimates height using the original block, so wrapping can shift its final position. Press Escape to cancel. Moving across overlapping siblings keeps the block in the same container.

**When narrow** applies to Row, Grid and Free. New groups stack vertically at 416 px or less of container width. Fit content uses the enclosing width so the group can expand again. **By page** measures the page content area and preserves the previous behavior for saved horizontal groups. **Keep** retains the original mode. Stacking preserves saved positions, widths and order for when space returns.

**Size** groups minimum and maximum values under Width and Height. Choose Auto, Fit content or custom pixels (1–4096), or set the width as a percentage (1–100%). Previous width and height presets remain available. Constrained heights let excess content scroll. **Spacing** controls padding and margin together or by side. **Background** accepts a color and an optional HTTPS image without credentials. Setting an image reveals its size and position. Contain and Original also offer Repeat. Check text contrast on photos because inherited text uses the fill color. **Border** includes corners. **Effects** adjusts shadow and opacity for the whole group, including its contents. Use Layers to select an invisible group.

Page settings → Layout sets the starting content width to a maximum of 768 px, the page padding to 24 px, and the gap between blocks to 16 px. Text begins with 0 px padding and margin, so the page supplies the default spacing. Use the Text block’s **Spacing** controls for an individual adjustment. Saved block and page spacing is preserved.

### Builder cursors

The editor appearance switches all seven cursor shapes between light and dark artwork. Each shape has a native fallback, which the builder uses in forced-colors mode and on devices without a fine pointer.

| Cursor | Where it appears |
| --- | --- |
| Arrow | Empty workspace and passive surfaces |
| Pointing hand | Selectable blocks, links, and enabled controls |
| I-beam | Text fields and inline text editing |
| Open hand | The selected block’s grip or the nearby target for a small block |
| Closed hand | While holding the grip or dragging a block |
| Crosshair | The two-dimensional color picker |
| Slashed circle | Disabled controls, including unavailable Undo and Redo |

The pointing, open, and closed hands share the same fill and outline colors in each theme. The open and closed shapes show whether a block is being held. **Drop here** marks a valid destination.

---

## 7. Defensive Coding & Edge Cases Prevention

To guarantee builder stability under draft restoration, user-entered content, and local state persistence, the system implements the following defensive coding constraints:

### A. LocalStorage & Multi-Tab State Integrity
- **SSR-Hydration Safety for LocalStorage**: Never evaluate `localStorage` inside `useState` initializers using `typeof window !== "undefined"` checks, as this causes server/client hydration mismatches (server renders `false` while client renders `true`). Instead, initialize component state to a deterministic default (matching SSR output) and synchronize `localStorage` state inside a post-hydration `useEffect` hook.
- **Nested Merging**: When recovering state configurations (`PageSettings`) from `localStorage` or tab-to-tab synchronization (`BroadcastChannel`), the merging logic must perform deep/nested merging on sub-objects (like `themePalette`). Shallow spreads of parent objects are banned to prevent older/partial configuration datasets from corrupting nested palette fields with `undefined` values.
- **Array Verification**: Any canvas tree JSON loaded from local storage must be explicitly validated as an array prior to updating React state to prevent parsing errors/malformed objects from crashing the tree hierarchy.

### B. Color Input Integrity & Verification

The color picker accepts three-, four-, six-, and eight-digit HEX values, RGB and HSL values, and transparent. The text field validates the complete color before applying it and keeps keyboard focus after Apply. Incomplete values and out-of-range channels stay in the field for correction. Theme variables resolve through the page palette. Changing the display format keeps the underlying color, and each picker remembers its selected format while its setting stays mounted.

The saturation and brightness area uses pointer capture and arrow-key input. Hue and opacity use native range controls. Lowering opacity to zero preserves the color channels so the original hue returns if opacity is raised again. The typed HEX, RGB, and HSL formats describe the same color to the precision shown in the interface.

### C. Recovery of Older Drafts

The builder restores all four block types and their container relationships. Text from inside older layouts appears directly on the page. Older tablet and phone styles are skipped, and base styles carry forward.

### D. Touch Accessibility & Portal Positioning Synchronization
- **Touch support**: The color plane uses Pointer Events for mouse, pen, and touch. Hue and opacity use native range controls.
- **Capture-Phase Window Listeners**: Window-level event bindings (such as `scroll`) must utilize capture propagation (`{ capture: true }`) to correctly intercept scrolling events from nested containers like sidebars, allowing accurate re-alignments of absolute-positioned Portal components.
- **Draggable Handle Transitions**: Draggable elements (like the saturation-value pointer and slider handles) must not use CSS transitions (`transition-all`) while active to prevent cursor lag.

### E. Text Styling

Text inherits the page font and text color by default. Use **Typography** for font, size, weight, line height, alignment and color. To restore the inherited font, choose the page option in the font menu. **Use page color** restores the inherited color. The **Border** section controls border style, thickness, and color.

### F. Image Content & Styling

Choose **Add blocks → Media → Image**, then paste a public HTTPS image URL in **Content**. **Alt text** and **Caption** are optional. Expand **Image link** in the same card and enter a **Destination**. A valid destination reveals **Open in new tab** and, when alt text is blank, **Link label**. URL fields validate on blur. **Loading** defaults to Lazy. Choose Eager to load the image right away. Click the image on the canvas to select it.

Ctrl-click or Command-click a linked image or button to test its destination. A regular click selects the block.

Use **Size & position** for width, alignment, aspect ratio and image fit. **Spacing** contains padding and margin. **Borders & effects** groups border style, thickness, color and corner radius above a divider, with shadow and hover effect below it. Rounding stays available with no border. The editor shows a placeholder before you set the URL and a message if the image fails to load.

Inside **Content**, open **Typography** beneath **Caption** to use the same font, size, weight, line height, alignment, and color controls as Text. You can set these options even with an empty caption. They apply only to that caption. Image alignment positions the image and caption together. New captions start at 14 px with a 1.4 line height and inherit the page font and color. The size, weight, and line-height menus offer their caption defaults. The font menu and **Use page color** restore inherited font and color. Older drafts keep their caption appearance when opened.

Choosing a fixed **Aspect ratio** reveals **Image fit** beneath it. Under **Width**, choose a preset or select **Percentage** to enter a custom value from 1% to 100% of the available content width. Press Enter or leave the field to apply the value. An older image saved with automatic sizing shows **Natural** in the width control until you choose a new width option.

## Starter Template and Draft Recovery

New drafts start with one Text block. **Page settings → Title & reset → Start blank** removes all blocks and resets the title and page styles in one undoable action, and the empty canvas offers all four types under **Add block**.

### History After Refresh

While open, the editor retains every history state. After refresh/reopening, it recovers up to 10 states, including the current state (up to nine undo steps). The current page and its nearest undo states take priority; spare space retains redo states. The saved history pointer is restored, including when refreshing after Undo. The history button tooltip states the saved limit.

Saving runs during normal autosave and flushes before refresh/closing. Each tab retains its own history while receiving live page changes safely. Older drafts without saved history load as one Saved draft state and begin recording history going forward. Storage failures show a warning; saved history cannot reconstruct edits from before this feature was enabled.


Saved history uses the same action names throughout the list, including the first retained entry after the 10-state cutoff. There is no special Earlier changes row. Legacy entries whose original name was previously discarded display Edit page.


### Drag Presentation

Pages with containers use a floating preview and highlight valid drop locations. On pages without containers, the held block keeps its width. Text also keeps its wrapping. A pale blue dashed frame follows it while neighboring blocks animate into their projected positions. On release, the block settles from where you let go, whether it moved up, moved down, or returned to its original slot. With reduced motion enabled, the held block still follows the pointer and blocks move immediately into position when released.

If an image loads during a drag, the held block stays under the pointer and the available drop positions update to match the new layout. You can also pick up a Text block while it is settling and continue dragging from its visible position.

### Selecting containers

Click or tap unused space to select the innermost Container at that point. This includes padding, gaps between children, unused grid cells and the blank area around Add block. The picker buttons remain interactive. Select a child by clicking the block itself or choosing it in Layers.

### Selecting Thin and Tiny Components

On the canvas, top-level components narrower or shorter than 24px have a 48px selection and drag area on that axis. This applies to empty or short Text blocks as well. This extra pointer tolerance is invisible. The hover and selection outlines follow the actual block, and the label and action toolbar are positioned from that boundary. Different block sizes or spacing can still produce different outlines. Authored dimensions and page spacing remain unchanged.

Direct clicks on content and editor controls take priority over nearby targets. Overlapping tolerances choose the nearest actual edge within the visible canvas. Mouse/pen dragging can begin in the tolerance area; touch scrolling stays available and selection occurs on tap. Scrolling, leaving the canvas, blur, resizing, dragging, and removal clear the nearby-hover cue.
