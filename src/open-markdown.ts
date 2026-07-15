import type { App, TFile, WorkspaceLeaf } from 'obsidian';
import type { FileOpenButtonSettings } from './settings';

interface FileBackedView {
	file?: TFile | null;
}

function getLeafFilePath(leaf: WorkspaceLeaf): string | null {
	const view = leaf.view as FileBackedView;
	return view.file?.path ?? null;
}

export async function openMarkdownInTab(
	app: App,
	file: TFile,
	settings: FileOpenButtonSettings,
): Promise<void> {
	if (settings.reuseExistingTab) {
		const existingLeaf = app.workspace
			.getLeavesOfType('markdown')
			.find((leaf) => getLeafFilePath(leaf) === file.path);

		if (existingLeaf) {
			app.workspace.setActiveLeaf(existingLeaf, { focus: true });
			return;
		}
	}

	const previousLeaf = app.workspace.getMostRecentLeaf();
	const newLeaf = app.workspace.getLeaf('tab');
	await newLeaf.openFile(file, { active: settings.activateNewTab });

	if (settings.activateNewTab) {
		app.workspace.setActiveLeaf(newLeaf, { focus: true });
	} else if (previousLeaf && previousLeaf !== newLeaf) {
		app.workspace.setActiveLeaf(previousLeaf, { focus: true });
	}
}

