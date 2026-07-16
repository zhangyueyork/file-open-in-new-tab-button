# File Open in New Tab Button

An Obsidian desktop plugin that adds focused hover actions to files in the file explorer.

## Features

- Open Markdown files in a new tab directly from the file explorer.
- Reuse an existing Markdown tab or create a duplicate tab.
- Open new tabs in the foreground or background.
- Optionally open PDF, image, SVG, audio, and video attachments with the operating system's default application.
- Restore buttons after file explorer rerenders and support long, deeply nested file names.

## Default behavior

- Markdown button: enabled.
- Reuse an existing tab: enabled.
- Activate a new tab: enabled.
- Attachment button: disabled.
- Attachment category defaults: PDF, images, and SVG enabled; audio and video disabled.

The attachment master switch must be enabled before its selected categories appear in the file explorer. Office documents and archives are intentionally excluded because Obsidian already delegates them to the operating system.

## Supported attachment extensions

- PDF: `pdf`
- Images: `avif`, `bmp`, `gif`, `jpeg`, `jpg`, `png`, `webp`
- SVG: `svg`
- Audio: `flac`, `m4a`, `mp3`, `ogg`, `wav`
- Video: `mkv`, `mov`, `mp4`, `ogv`, `webm`

## Manual installation

1. Download `main.js`, `manifest.json`, and `styles.css` from the latest release.
2. Create `<vault>/.obsidian/plugins/file-open-in-new-tab-button/`.
3. Copy the three files into that directory.
4. Reload Obsidian and enable **File Open in New Tab Button** under Community plugins.

## Development

```bash
npm install
npm run check
```

## License

[MIT](LICENSE)
