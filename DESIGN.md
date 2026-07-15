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

