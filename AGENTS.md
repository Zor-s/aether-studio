<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

Additionally, read the project's own documentation in the `docs/` directory to understand its specific architecture, design patterns, and layout.

For every change to the codebase, you must update the documentation in the `docs/` directory after all of the implementation is complete to reflect the changes.

Whenever coding any changes, always check for and handle edge cases.
<!-- END:nextjs-agent-rules -->

## Reuse existing components and options first

Before creating or extending any component, block, or setting, search the codebase and [architecture guide](docs/architecture.md) for existing components, option groups, hooks, and helpers that cover the same behavior. Check how current callers use them.

- Reuse or compose existing pieces when they fit. If a small extension would serve multiple callers, extend the shared implementation and preserve existing behavior.
- For builder blocks, use the [shared inspector sections](docs/architecture.md#inspector-option-visibility) so visibility rules, validation, and defaults stay consistent. Keep each component’s values independent and preserve existing drafts.
- Create a new implementation only when existing pieces cannot reasonably cover the need. Explain the gap in the change summary.
- When changing shared behavior, verify both new and existing callers, including edge cases and hidden settings becoming visible again.

## Keep the inspector and canvas in sync

Every page and block option must have a single source of truth for its effective value. Use the same [shared settings helpers](docs/architecture.md#effective-option-values) in the inspector, visibility rules, canvas, and any related overlays. Never assign separate UI and rendering defaults.

- Resolve missing values, explicit zeros, inheritance, legacy formats, and active responsive or parent overrides consistently. If the saved choice differs from the active layout, show what overrides it.
- Keep saved values separate from derived values. Viewing a setting or changing an unrelated option must preserve the draft's appearance and inactive choices.
- For each new or changed option, test that the inspector agrees with the rendered result. Include new, partial, and older drafts and relevant layout transitions.
