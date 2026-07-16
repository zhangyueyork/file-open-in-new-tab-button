# Changelog

## 1.1.0 - 2026-07-16

### Features

- Add independent attachment category settings and a fallback “other files” setting.

### Fixes

- Prevent hover action buttons from changing file row height in compact themes.
- Replace startup-wide file decoration and mutation observation with on-demand hover and focus events.
- Prevent renderer freezes caused by bulk button injection and observer feedback.
- Add regression coverage proving a 934-row tree performs no startup file lookups or button creation.

## 1.0.0 - 2026-07-15

### Features

- Add a hover action for opening Markdown files in a new tab.
- Add configurable existing-tab reuse and foreground/background behavior.
- Add optional default-application actions for PDF, image, audio, and video attachments.
- Restore actions after dynamic file explorer rerenders.
