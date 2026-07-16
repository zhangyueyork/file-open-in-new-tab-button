import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { TFile, type App, type DomElementInfo } from 'obsidian';
import { DEFAULT_SETTINGS } from '../src/settings';

const { openExternalMock, openMarkdownMock } = vi.hoisted(() => ({
	openExternalMock: vi.fn(),
	openMarkdownMock: vi.fn(),
}));

vi.mock('../src/open-external', () => ({
	openFileWithDefaultApp: openExternalMock,
}));
vi.mock('../src/open-markdown', () => ({
	openMarkdownInTab: openMarkdownMock,
}));

import { FileButtonController } from '../src/file-button-controller';

beforeAll(() => {
	HTMLElement.prototype.createEl = function createEl<
		K extends keyof HTMLElementTagNameMap,
	>(tag: K, options?: DomElementInfo | string): HTMLElementTagNameMap[K] {
		const element = this.ownerDocument.createElement(tag);
		if (typeof options === 'string') {
			element.className = options;
		} else if (options) {
			if (options.cls) {
				element.className = Array.isArray(options.cls)
					? options.cls.join(' ')
					: options.cls;
			}
			for (const [name, value] of Object.entries(options.attr ?? {})) {
				element.setAttribute(name, String(value));
			}
		}
		this.append(element);
		return element;
	};
});

function createFileRow(path?: string): HTMLElement {
	const row = document.createElement('div');
	row.className = 'nav-file-title';
	if (path) {
		row.dataset.path = path;
	}
	const content = document.createElement('div');
	content.className = 'nav-file-title-content';
	row.append(content);
	return row;
}

function hoverRow(row: HTMLElement): void {
	row.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
}

function leaveRow(row: HTMLElement, relatedTarget: EventTarget): void {
	row.dispatchEvent(
		new PointerEvent('pointerout', { bubbles: true, relatedTarget }),
	);
}

function createApp(root: HTMLElement, files: TFile[]): App {
	const filesByPath = new Map(files.map((file) => [file.path, file]));
	return {
		workspace: {
			getLeavesOfType: vi.fn((type: string) =>
				type === 'file-explorer'
					? [{ view: { containerEl: root } }]
					: [],
			),
		},
		vault: {
			getAbstractFileByPath: vi.fn((path: string) =>
				filesByPath.get(path) ?? null,
			),
		},
	} as unknown as App;
}

describe('FileButtonController', () => {
	beforeEach(() => {
		document.body.replaceChildren();
		openExternalMock.mockReset();
		openMarkdownMock.mockReset();
	});

	it('adds a Markdown tab button and prevents the row click', async () => {
		const root = document.createElement('div');
		const row = createFileRow('notes/example.md');
		root.append(row);
		document.body.append(root);
		const file = new TFile('notes/example.md');
		const app = createApp(root, [file]);
		const rowClick = vi.fn();
		row.addEventListener('click', rowClick);
		const controller = new FileButtonController(app, () => DEFAULT_SETTINGS);

		controller.start();
		hoverRow(row);
		const button = row.querySelector<HTMLButtonElement>(
			'.file-open-action-button',
		);
		expect(button?.dataset.icon).toBe('file-plus-2');
		button?.click();

		await vi.waitFor(() => {
			expect(openMarkdownMock).toHaveBeenCalledWith(
				app,
				file,
				DEFAULT_SETTINGS,
			);
		});
		expect(rowClick).not.toHaveBeenCalled();
		controller.stop();
	});

	it('adds only enabled attachment buttons', async () => {
		const root = document.createElement('div');
		const pdfRow = createFileRow('files/report.pdf');
		const excelRow = createFileRow('files/data.xlsx');
		root.append(pdfRow, excelRow);
		document.body.append(root);
		const app = createApp(root, [
			new TFile('files/report.pdf'),
			new TFile('files/data.xlsx'),
		]);
		const settings = {
			...DEFAULT_SETTINGS,
			enableExternalOpen: true,
		};
		const controller = new FileButtonController(app, () => settings);

		controller.start();
		hoverRow(pdfRow);
		expect(pdfRow.querySelector('.file-open-action-button')).not.toBeNull();
		expect(excelRow.querySelector('.file-open-action-button')).toBeNull();

		pdfRow.querySelector<HTMLButtonElement>('button')?.click();
		await vi.waitFor(() => {
			expect(openExternalMock).toHaveBeenCalledWith(app, 'files/report.pdf');
		});
		controller.stop();
	});

	it('does no startup decoration and removes the button after hover', () => {
		const root = document.createElement('div');
		const row = createFileRow('notes/example.md');
		root.append(row);
		document.body.append(root);
		const controller = new FileButtonController(
			createApp(root, [new TFile('notes/example.md')]),
			() => DEFAULT_SETTINGS,
		);
		controller.start();

		expect(row.querySelector('.file-open-action-button')).toBeNull();
		hoverRow(row);
		expect(row.querySelector('.file-open-action-button')).not.toBeNull();
		leaveRow(row, root);

		expect(row.querySelector('.file-open-action-button')).toBeNull();
		expect(row.classList.contains('file-open-action-button-host')).toBe(false);
		controller.stop();
	});

	it('supports keyboard focus without predecorating the row', () => {
		const root = document.createElement('div');
		const row = createFileRow('notes/example.md');
		root.append(row);
		document.body.append(root);
		const controller = new FileButtonController(
			createApp(root, [new TFile('notes/example.md')]),
			() => DEFAULT_SETTINGS,
		);
		controller.start();

		row.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
		expect(row.querySelector('.file-open-action-button')).not.toBeNull();
		row.dispatchEvent(
			new FocusEvent('focusout', { bubbles: true, relatedTarget: root }),
		);

		expect(row.querySelector('.file-open-action-button')).toBeNull();
		controller.stop();
	});

	it('uses a path assigned before the first hover', () => {
		const root = document.createElement('div');
		const row = createFileRow();
		root.append(row);
		document.body.append(root);
		const app = createApp(root, [new TFile('notes/delayed.md')]);
		const controller = new FileButtonController(app, () => DEFAULT_SETTINGS);
		controller.start();

		row.dataset.path = 'notes/delayed.md';
		hoverRow(row);

		expect(row.querySelector('.file-open-action-button')).not.toBeNull();
		controller.stop();
	});

	it('restores a removed button on the next pointer event and cleans up', () => {
		const root = document.createElement('div');
		const row = createFileRow('notes/example.md');
		root.append(row);
		document.body.append(root);
		const controller = new FileButtonController(
			createApp(root, [new TFile('notes/example.md')]),
			() => DEFAULT_SETTINGS,
		);
		controller.start();
		hoverRow(row);

		row.querySelector('.file-open-action-button')?.remove();
		const rerenderedContent = document.createElement('span');
		row.append(rerenderedContent);
		rerenderedContent.dispatchEvent(
			new PointerEvent('pointerover', {
				bubbles: true,
				relatedTarget: row,
			}),
		);

		expect(row.querySelector('.file-open-action-button')).not.toBeNull();

		controller.stop();
		expect(row.querySelector('.file-open-action-button')).toBeNull();
		expect(row.classList.contains('file-open-action-button-host')).toBe(false);
	});

	it('does not scan a 934-row tree and decorates only the hovered row', () => {
		const root = document.createElement('div');
		const files = Array.from({ length: 934 }, (_, index) =>
			new TFile(
				index < 476
					? `notes/note-${index}.md`
					: `files/attachment-${index}.xlsx`,
			),
		);
		const rows = files.map((file) => createFileRow(file.path));
		root.append(...rows);
		document.body.append(root);
		const app = createApp(root, files);
		const controller = new FileButtonController(app, () => DEFAULT_SETTINGS);

		controller.start();

		expect(app.vault.getAbstractFileByPath).not.toHaveBeenCalled();
		expect(root.querySelectorAll('.file-open-action-button')).toHaveLength(0);
		hoverRow(rows[475] as HTMLElement);
		expect(root.querySelectorAll('.file-open-action-button')).toHaveLength(1);
		expect(app.vault.getAbstractFileByPath).toHaveBeenCalledOnce();
		controller.stop();
	});
});
