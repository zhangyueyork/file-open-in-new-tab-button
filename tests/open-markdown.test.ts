import { describe, expect, it, vi } from 'vitest';
import type { App, TFile, WorkspaceLeaf } from 'obsidian';
import { openMarkdownInTab } from '../src/open-markdown';
import { DEFAULT_SETTINGS } from '../src/settings';

function createLeaf(path?: string): WorkspaceLeaf {
	return {
		view: { file: path ? { path } : null },
		openFile: vi.fn(async () => undefined),
	} as unknown as WorkspaceLeaf;
}

function createApp(
	existingLeaves: WorkspaceLeaf[],
	previousLeaf: WorkspaceLeaf | null,
	newLeaf: WorkspaceLeaf,
): App {
	return {
		workspace: {
			getLeavesOfType: vi.fn(() => existingLeaves),
			getMostRecentLeaf: vi.fn(() => previousLeaf),
			getLeaf: vi.fn(() => newLeaf),
			setActiveLeaf: vi.fn(),
		},
	} as unknown as App;
}

describe('openMarkdownInTab', () => {
	it('activates an existing tab by default', async () => {
		const existingLeaf = createLeaf('notes/example.md');
		const newLeaf = createLeaf();
		const app = createApp([existingLeaf], null, newLeaf);

		await openMarkdownInTab(
			app,
			{ path: 'notes/example.md' } as TFile,
			DEFAULT_SETTINGS,
		);

		expect(app.workspace.setActiveLeaf).toHaveBeenCalledWith(existingLeaf, {
			focus: true,
		});
		expect(newLeaf.openFile).not.toHaveBeenCalled();
	});

	it('opens a new active tab when no existing tab is reused', async () => {
		const previousLeaf = createLeaf('notes/previous.md');
		const newLeaf = createLeaf();
		const app = createApp([], previousLeaf, newLeaf);
		const file = { path: 'notes/example.md' } as TFile;

		await openMarkdownInTab(app, file, DEFAULT_SETTINGS);

		expect(newLeaf.openFile).toHaveBeenCalledWith(file, { active: true });
		expect(app.workspace.setActiveLeaf).toHaveBeenCalledWith(newLeaf, {
			focus: true,
		});
	});

	it('restores the previous leaf when opening in the background', async () => {
		const previousLeaf = createLeaf('notes/previous.md');
		const newLeaf = createLeaf();
		const app = createApp([], previousLeaf, newLeaf);
		const file = { path: 'notes/example.md' } as TFile;

		await openMarkdownInTab(app, file, {
			...DEFAULT_SETTINGS,
			activateNewTab: false,
		});

		expect(newLeaf.openFile).toHaveBeenCalledWith(file, { active: false });
		expect(app.workspace.setActiveLeaf).toHaveBeenCalledWith(previousLeaf, {
			focus: true,
		});
	});
});

