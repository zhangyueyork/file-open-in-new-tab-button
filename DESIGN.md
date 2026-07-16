# File Open in New Tab Button — Design

## Understanding summary

- Build an independent Obsidian desktop plugin for file explorer hover actions.
- Markdown files receive a button that opens the file in a new tab.
- Users can choose whether a new tab becomes active; the default is active.
- Users can choose whether an already-open Markdown file is reused; the default is reuse.
- An optional attachment button opens supported files with the operating system's default application.
- Attachment support has a master switch plus PDF, image, audio, and video category switches.
- The plugin will be installed in the current `work-vault` and released through a standalone GitHub repository.

## Assumptions and constraints

- Markdown actions are always enabled and only appear while hovering or focusing a file row.
- Attachment actions are disabled by default. PDF and image categories are selected by default; audio and video are not.
- Office documents, archives, and other files that Obsidian already delegates to the operating system are not decorated.
- No note content is read, changed, or uploaded. The plugin does not make network requests.
- File explorer trees may be large and may be dynamically rerendered by Obsidian, themes, or other plugins.
- The plugin uses public workspace and vault APIs for file operations, with a small isolated DOM adapter for file explorer buttons.

## Chosen approach

Use a file explorer DOM decorator per file explorer leaf. It observes child and relevant attribute mutations, reconciles the affected row, and injects at most one action button. Opening behavior, file classification, and settings remain separate from DOM code.

Alternatives considered:

1. Patch Obsidian's internal file explorer components. Rejected because it is more fragile across Obsidian versions.
2. Use commands or context menus only. Rejected because it does not provide the requested one-click row action.

## Components and data flow

1. `FileButtonController` observes file explorer roots and resolves each row's `data-path` through the vault.
2. Markdown files receive an `open-markdown-tab` action.
3. Enabled attachment categories receive an `open-with-default-app` action.
4. `openMarkdownInTab` reuses an existing Markdown leaf when configured, otherwise creates a tab and applies foreground/background behavior.
5. `openFileWithDefaultApp` resolves a local absolute path, validates it, and asks Electron to use the system file association.
6. The settings tab persists changes and triggers immediate button reconciliation.

## Reliability and accessibility

- Observe child additions/removals plus `class` and `data-path` changes.
- Reconcile the mutation target so a button removed during a row rerender is restored.
- Allow long labels to shrink while keeping the button in the available row width.
- Expose buttons on hover and keyboard focus, with localized title and ARIA labels.
- Remove observers, buttons, and host classes during unload.
- Show a concise notice for missing files, unsupported vault adapters, and operating-system errors.

## Testing strategy

- File classification and defaults.
- Existing-tab reuse, new foreground tabs, and background tabs.
- Initial and dynamic file row decoration.
- Delayed `data-path` assignment and rerender recovery.
- Click event isolation and attachment setting behavior.
- Cleanup on unload, lint, type checking, and production build.

## Decision log

| Decision | Alternatives | Reason |
| --- | --- | --- |
| Create a standalone plugin | Merge with Folder Open Button | Keeps separate purposes and settings isolated. |
| Use a DOM decorator | Patch internal components; commands only | Best balance between requested UI, maintainability, and compatibility. |
| Reuse existing tabs by default | Always create duplicates | Matches the requested default and reduces tab clutter. |
| Activate new tabs by default | Always open in background | Matches the requested default while remaining configurable. |
| Use a master attachment switch and four categories | One fixed list | Gives users control without adding per-extension complexity. |
| Enable PDF and images as category defaults | Enable every category | Matches the primary use case while keeping audio and video opt-in. |
| Reconcile mutation targets and attributes | Watch added nodes only | Prevents intermittent missing buttons after file explorer rerenders. |

## v1.0.1 reliability fix

### Understanding summary

- Fix the renderer freeze caused by the observer reacting to its own class writes.
- Preserve Markdown and attachment actions, settings, and defaults.
- Keep attribute observation so delayed or rerendered file rows are still recovered.
- Support the current vault scale of roughly 934 files and 162 enabled attachment actions.
- Recreate the deleted plugin directory only after the fix passes validation.
- Release the compatible fix as v1.0.1 without adding features.

### Assumptions

- Obsidian remains closed while the installed plugin is replaced.
- DOM reconciliation must not write a class when the requested state already exists.
- No polling, delayed full-tree scans, or observer suspension is needed for this focused fix.

### Final design

Make row reconciliation strictly idempotent. Remove the action button only when it exists, remove the host class only when present, and add the host class only when absent. A correct existing button also restores a missing host class without replacing the button. Keep the current child, `class`, and `data-path` observation behavior.

Add regression coverage that spies on `DOMTokenList.remove` during a settings refresh of an unsupported file row. The refresh must perform no class removal when the host class is already absent. Also verify that an externally removed host class is restored once while retaining the existing button.

### Decision log

| Decision | Alternatives | Reason |
| --- | --- | --- |
| Use guarded, idempotent class writes | Pause and reconnect observers | Fixes the root cause with fewer moving parts and no observation gap. |
| Keep class observation | Observe only child additions and `data-path` | Preserves recovery for delayed class assignment and theme/plugin rerenders. |
| Add focused mutation regression tests | Add timing, debounce, or full-tree stress logic | Directly covers the failure without introducing unrelated complexity. |

## v1.0.1 startup stability redesign

### Evidence and revised understanding

- Obsidian still froze with v1.0.1 while no settings data existed, so attachment actions were disabled.
- Disabling the plugin immediately restored normal startup and a populated file explorer.
- The remaining startup path scanned roughly 934 file rows and injected actions into about 476 Markdown rows.
- The observer also watched all descendant child and class changes, creating excessive coupling with Obsidian's dynamic file tree.

### Final design

Replace startup decoration and `MutationObserver` with event delegation on each file explorer root. The plugin registers `pointerover`, `pointerout`, `focusin`, and `focusout` listeners only. A root owns at most one decorated row: the focused row when present, otherwise the hovered row. Leaving the row removes its button and host class.

No file rows are queried or modified during startup. Dynamic, renamed, and rerendered rows require no observer because the next pointer or focus event resolves the current row and path. Settings changes reconcile only the currently active row. Layout changes attach or detach the four root listeners without scanning descendants.

### Decision log

| Decision | Alternatives | Reason |
| --- | --- | --- |
| Decorate only the hovered or focused row | Predecorate every supported file | Matches the requested hover behavior and keeps startup work constant. |
| Use delegated root events | Observe the full file tree | Automatically handles dynamic rows without mutation feedback or bulk processing. |
| Keep at most one button per explorer root | Retain hidden buttons on every row | Minimizes DOM size and isolates layout effects. |
| Reconcile settings on the active row only | Rescan the tree after each setting change | New rows naturally use current settings on their next interaction. |

## Hover layout stability and SVG setting

### Understanding summary

- The hover-only button must not change the file row's height in compact themes such as Blue Topaz.
- SVG default-application actions need an independent setting instead of following the image category.
- The new SVG setting defaults to enabled so existing users keep the current behavior after upgrading.
- Event delegation and on-demand decoration remain unchanged; no startup scanning or mutation observation is reintroduced.
- The change adds no network access and does not read file contents.

### Chosen approach

Position the action button absolutely inside the active file row and reserve only horizontal space in the title content. This removes the fixed 22 px button from normal layout, so it cannot increase row height. Keep the existing hover/focus lifecycle and accessibility labels.

Remove `svg` from the image extension set, add an explicit `enableSvg` setting, and classify SVG before other image formats. Existing saved data is migrated by merging it with the default settings, which supplies `enableSvg: true` when the key is absent.

Alternatives considered:

1. Reduce the inline button to match the smallest known theme row. Rejected because another compact theme could still be shorter and reproduce the jump.
2. Render a floating button outside the file row. Rejected because positioning and cleanup would become more fragile during scrolling and tree rerenders.

### Decision log

| Decision | Alternatives | Reason |
| --- | --- | --- |
| Absolutely position the action button | Keep a smaller inline flex item | Guarantees the button cannot participate in row height calculation. |
| Reserve title space with inline-end padding | Let the button overlap long names | Preserves readability without changing vertical geometry. |
| Add `enableSvg`, default enabled | Keep SVG under images; default disabled | Gives the requested independent control while preserving upgrade behavior. |

## Independent attachment categories and other files

### Understanding summary

- PDF, image, SVG, audio, and video are independent categories rather than children of a master attachment switch.
- Their toggles must remain interactive regardless of every other category's state.
- The former attachment switch becomes an “other files” category for every remaining non-Markdown file type.
- Markdown keeps its dedicated new-tab action, and folders remain undecorated.
- Defaults remain PDF, images, and SVG enabled; audio, video, and other files disabled.
- Classification remains on demand during hover or focus, with no file-tree scan, content read, or network access.

### Final design

Replace `enableExternalOpen` with `enableOtherFiles`. Loading settings migrates the legacy value only when the new field is absent, while subsequent saves contain only the new schema. The setting page lists the five explicit categories and then “其他文件”; none of these toggles is disabled by another toggle.

The classifier handles Markdown as excluded, then the five named categories, and finally returns `enableOtherFiles` for any remaining extension, including extensionless files. The file button controller continues to exclude folders by resolving only `TFile` rows.

### Decision log

| Decision | Alternatives | Reason |
| --- | --- | --- |
| Add `enableOtherFiles` and migrate the legacy key | Reuse `enableExternalOpen` | Makes the persisted setting match its actual meaning and avoids future confusion. |
| Treat other files as the classifier fallback | Maintain an extension allowlist | Correctly includes Office, archives, Canvas, Excalidraw, and unknown formats. |
| Keep every category toggle interactive | Disable categories behind another switch | Matches the independent category model and prevents misleading theme-dependent disabled states. |
