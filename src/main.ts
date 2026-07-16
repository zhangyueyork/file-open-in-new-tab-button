import { Plugin } from 'obsidian';
import { FileButtonController } from './file-button-controller';
import { FileOpenButtonSettingTab } from './settings-tab';
import {
	DEFAULT_SETTINGS,
	resolveSettings,
	type FileOpenButtonSettings,
	type StoredFileOpenButtonSettings,
} from './settings';

export default class FileOpenInNewTabButtonPlugin extends Plugin {
	settings: FileOpenButtonSettings = DEFAULT_SETTINGS;
	private controller: FileButtonController | null = null;

	async onload(): Promise<void> {
		await this.loadSettings();
		this.controller = new FileButtonController(
			this.app,
			() => this.settings,
		);
		this.addSettingTab(new FileOpenButtonSettingTab(this.app, this));

		this.app.workspace.onLayoutReady(() => {
			this.controller?.start();
		});

		this.registerEvent(
			this.app.workspace.on('layout-change', () => {
				this.controller?.refreshFileExplorerViews();
			}),
		);
	}

	onunload(): void {
		this.controller?.stop();
		this.controller = null;
	}

	async updateSettings(
		changes: Partial<FileOpenButtonSettings>,
	): Promise<void> {
		this.settings = { ...this.settings, ...changes };
		await this.saveData(this.settings);
		this.controller?.refreshButtons();
	}

	private async loadSettings(): Promise<void> {
		const savedSettings = (await this.loadData()) as
			| StoredFileOpenButtonSettings
			| null;
		this.settings = resolveSettings(savedSettings);
	}
}
