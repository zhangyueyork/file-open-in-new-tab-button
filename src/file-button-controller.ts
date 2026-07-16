import { App, Notice, TFile, normalizePath, setIcon } from 'obsidian';
import { shouldShowExternalOpenButton } from './file-type-classifier';
import { openFileWithDefaultApp } from './open-external';
import { openMarkdownInTab } from './open-markdown';
import type { FileOpenButtonSettings } from './settings';

const FILE_EXPLORER_VIEW_TYPE = 'file-explorer';
const FILE_ROW_SELECTOR = '.nav-file-title';
const DECORATABLE_ROW_SELECTOR = `${FILE_ROW_SELECTOR}[data-path]`;
const BUTTON_CLASS = 'file-open-action-button';
const HOST_CLASS = 'file-open-action-button-host';
const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';
const NOTICE_DURATION_MS = 5000;

type FileAction = 'open-markdown-tab' | 'open-with-default-app';

interface ExplorerRootState {
	decoratedRow: HTMLElement | null;
	focusedRow: HTMLElement | null;
	hoveredRow: HTMLElement | null;
	onFocusIn: EventListener;
	onFocusOut: EventListener;
	onPointerOut: EventListener;
	onPointerOver: EventListener;
}

function isHtmlElement(element: Element): element is HTMLElement {
	return element.namespaceURI === HTML_NAMESPACE;
}

export class FileButtonController {
	private readonly roots = new Map<HTMLElement, ExplorerRootState>();
	private active = false;

	constructor(
		private readonly app: App,
		private readonly getSettings: () => FileOpenButtonSettings,
	) {}

	start(): void {
		if (this.active) {
			return;
		}

		this.active = true;
		this.refreshFileExplorerViews();
	}

	refreshFileExplorerViews(): void {
		if (!this.active) {
			return;
		}

		const currentRoots = new Set(
			this.app.workspace
				.getLeavesOfType(FILE_EXPLORER_VIEW_TYPE)
				.map((leaf) => leaf.view.containerEl),
		);

		for (const root of this.roots.keys()) {
			if (!currentRoots.has(root) || !root.isConnected) {
				this.detachRoot(root);
			}
		}

		for (const root of currentRoots) {
			if (this.roots.has(root)) {
				continue;
			}
			this.attachRoot(root);
		}
	}

	refreshButtons(): void {
		if (!this.active) {
			return;
		}

		for (const root of this.roots.keys()) {
			this.updateDecoratedRow(root);
		}
	}

	stop(): void {
		this.active = false;
		for (const root of Array.from(this.roots.keys())) {
			this.detachRoot(root);
		}
	}

	private attachRoot(root: HTMLElement): void {
		const state: ExplorerRootState = {
			decoratedRow: null,
			focusedRow: null,
			hoveredRow: null,
			onFocusIn: (event) => {
				this.handleFocusIn(root, event as FocusEvent);
			},
			onFocusOut: (event) => {
				this.handleFocusOut(root, event as FocusEvent);
			},
			onPointerOut: (event) => {
				this.handlePointerOut(root, event as PointerEvent);
			},
			onPointerOver: (event) => {
				this.handlePointerOver(root, event as PointerEvent);
			},
		};

		root.addEventListener('focusin', state.onFocusIn);
		root.addEventListener('focusout', state.onFocusOut);
		root.addEventListener('pointerout', state.onPointerOut);
		root.addEventListener('pointerover', state.onPointerOver);
		this.roots.set(root, state);
	}

	private detachRoot(root: HTMLElement): void {
		const state = this.roots.get(root);
		if (!state) {
			return;
		}

		root.removeEventListener('focusin', state.onFocusIn);
		root.removeEventListener('focusout', state.onFocusOut);
		root.removeEventListener('pointerout', state.onPointerOut);
		root.removeEventListener('pointerover', state.onPointerOver);
		this.cleanupRow(state.decoratedRow);
		this.removeButtons(root);
		this.roots.delete(root);
	}

	private handlePointerOver(root: HTMLElement, event: PointerEvent): void {
		const state = this.roots.get(root);
		const row = this.findFileRow(root, event.target);
		if (!state || !row) {
			return;
		}

		state.hoveredRow = row;
		this.updateDecoratedRow(root);
	}

	private handlePointerOut(root: HTMLElement, event: PointerEvent): void {
		const state = this.roots.get(root);
		const row = this.findFileRow(root, event.target);
		if (!state || !row || state.hoveredRow !== row) {
			return;
		}

		if (event.relatedTarget instanceof Node && row.contains(event.relatedTarget)) {
			return;
		}

		state.hoveredRow = null;
		this.updateDecoratedRow(root);
	}

	private handleFocusIn(root: HTMLElement, event: FocusEvent): void {
		const state = this.roots.get(root);
		const row = this.findFileRow(root, event.target);
		if (!state || !row) {
			return;
		}

		state.focusedRow = row;
		this.updateDecoratedRow(root);
	}

	private handleFocusOut(root: HTMLElement, event: FocusEvent): void {
		const state = this.roots.get(root);
		const row = this.findFileRow(root, event.target);
		if (!state || !row || state.focusedRow !== row) {
			return;
		}

		if (event.relatedTarget instanceof Node && row.contains(event.relatedTarget)) {
			return;
		}

		state.focusedRow = null;
		this.updateDecoratedRow(root);
	}

	private findFileRow(
		root: HTMLElement,
		target: EventTarget | null,
	): HTMLElement | null {
		if (!(target instanceof Element)) {
			return null;
		}

		const row = target.closest(FILE_ROW_SELECTOR);
		return row && root.contains(row) && isHtmlElement(row) ? row : null;
	}

	private updateDecoratedRow(root: HTMLElement): void {
		const state = this.roots.get(root);
		if (!state) {
			return;
		}

		if (state.focusedRow && !root.contains(state.focusedRow)) {
			state.focusedRow = null;
		}
		if (state.hoveredRow && !root.contains(state.hoveredRow)) {
			state.hoveredRow = null;
		}

		const nextRow = state.focusedRow ?? state.hoveredRow;
		if (state.decoratedRow && state.decoratedRow !== nextRow) {
			this.cleanupRow(state.decoratedRow);
		}

		state.decoratedRow = nextRow;
		if (nextRow) {
			this.reconcileRow(nextRow);
		}
	}

	private reconcileRow(row: HTMLElement): void {
		const action = row.matches(DECORATABLE_ROW_SELECTOR)
			? this.getAction(row.getAttribute('data-path'))
			: null;
		const currentButton = row.querySelector<HTMLButtonElement>(
			`:scope > .${BUTTON_CLASS}`,
		);

		if (!action) {
			if (currentButton) {
				currentButton.remove();
			}
			if (row.classList.contains(HOST_CLASS)) {
				row.classList.remove(HOST_CLASS);
			}
			return;
		}

		if (currentButton?.dataset.action === action) {
			if (!row.classList.contains(HOST_CLASS)) {
				row.classList.add(HOST_CLASS);
			}
			return;
		}

		if (currentButton) {
			currentButton.remove();
		}
		if (!row.classList.contains(HOST_CLASS)) {
			row.classList.add(HOST_CLASS);
		}
		const button = row.createEl('button', {
			cls: BUTTON_CLASS,
			attr: this.getButtonAttributes(action),
		});
		button.dataset.action = action;
		setIcon(
			button,
			action === 'open-markdown-tab' ? 'file-plus-2' : 'external-link',
		);

		button.addEventListener('pointerdown', (event) => {
			event.stopPropagation();
		});

		button.addEventListener('click', (event) => {
			event.preventDefault();
			event.stopPropagation();
			void this.executeAction(row, action);
		});
	}

	private getAction(path: string | null): FileAction | null {
		if (!path) {
			return null;
		}

		const abstractFile = this.app.vault.getAbstractFileByPath(
			normalizePath(path),
		);
		if (!(abstractFile instanceof TFile)) {
			return null;
		}

		if (abstractFile.extension.toLowerCase() === 'md') {
			return 'open-markdown-tab';
		}

		return shouldShowExternalOpenButton(
			abstractFile.extension,
			this.getSettings(),
		)
			? 'open-with-default-app'
			: null;
	}

	private getButtonAttributes(action: FileAction): Record<string, string> {
		const label =
			action === 'open-markdown-tab'
				? '在新标签页中打开'
				: '使用默认应用打开';
		return {
			type: 'button',
			'aria-label': label,
			title: label,
		};
	}

	private async executeAction(
		row: HTMLElement,
		action: FileAction,
	): Promise<void> {
		const path = row.getAttribute('data-path');
		if (!path) {
			return;
		}

		if (action === 'open-with-default-app') {
			await openFileWithDefaultApp(this.app, path);
			return;
		}

		const abstractFile = this.app.vault.getAbstractFileByPath(
			normalizePath(path),
		);
		if (!(abstractFile instanceof TFile)) {
			new Notice('无法打开文件：文件不存在。', NOTICE_DURATION_MS);
			return;
		}

		try {
			await openMarkdownInTab(
				this.app,
				abstractFile,
				this.getSettings(),
			);
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			new Notice(`无法在标签页中打开：${message}`, NOTICE_DURATION_MS);
		}
	}

	private removeButtons(root: HTMLElement): void {
		for (const button of Array.from(
			root.querySelectorAll(`.${BUTTON_CLASS}`),
		)) {
			button.remove();
		}

		for (const host of Array.from(root.querySelectorAll(`.${HOST_CLASS}`))) {
			host.classList.remove(HOST_CLASS);
		}
	}

	private cleanupRow(row: HTMLElement | null): void {
		if (!row) {
			return;
		}

		const button = row.querySelector(`:scope > .${BUTTON_CLASS}`);
		if (button) {
			button.remove();
		}
		if (row.classList.contains(HOST_CLASS)) {
			row.classList.remove(HOST_CLASS);
		}
	}
}
