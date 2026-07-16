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

function isHtmlElement(element: Element): element is HTMLElement {
	return element.namespaceURI === HTML_NAMESPACE;
}

export class FileButtonController {
	private readonly observers = new Map<HTMLElement, MutationObserver>();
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

		for (const [root, observer] of this.observers) {
			if (!currentRoots.has(root) || !root.isConnected) {
				observer.disconnect();
				this.observers.delete(root);
			}
		}

		for (const root of currentRoots) {
			this.decorateTree(root);
			if (this.observers.has(root)) {
				continue;
			}

			const observer = new MutationObserver((mutations) => {
				this.handleMutations(mutations);
			});
			observer.observe(root, {
				attributes: true,
				attributeFilter: ['class', 'data-path'],
				childList: true,
				subtree: true,
			});
			this.observers.set(root, observer);
		}
	}

	refreshButtons(): void {
		if (!this.active) {
			return;
		}

		for (const root of this.observers.keys()) {
			this.removeButtons(root);
			this.decorateTree(root);
		}
	}

	stop(): void {
		this.active = false;
		for (const [root, observer] of this.observers) {
			observer.disconnect();
			this.removeButtons(root);
		}

		this.observers.clear();
	}

	private handleMutations(mutations: MutationRecord[]): void {
		if (!this.active) {
			return;
		}

		for (const mutation of mutations) {
			if (mutation.target.nodeType === Node.ELEMENT_NODE) {
				this.reconcileClosestRow(mutation.target as HTMLElement);
			}

			for (const addedNode of Array.from(mutation.addedNodes)) {
				if (addedNode.nodeType === Node.ELEMENT_NODE) {
					this.decorateTree(addedNode as HTMLElement);
				}
			}
		}
	}

	private reconcileClosestRow(element: HTMLElement): void {
		const row = element.matches(FILE_ROW_SELECTOR)
			? element
			: element.closest(FILE_ROW_SELECTOR);
		if (row && isHtmlElement(row)) {
			this.reconcileRow(row);
		}
	}

	private decorateTree(scope: HTMLElement): void {
		if (scope.matches(FILE_ROW_SELECTOR)) {
			this.reconcileRow(scope);
		}

		for (const row of Array.from(
			scope.querySelectorAll(FILE_ROW_SELECTOR),
		)) {
			if (isHtmlElement(row)) {
				this.reconcileRow(row);
			}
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
}
