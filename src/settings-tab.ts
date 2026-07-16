import { App, PluginSettingTab, Setting } from 'obsidian';
import type FileOpenInNewTabButtonPlugin from './main';

export class FileOpenButtonSettingTab extends PluginSettingTab {
	constructor(
		app: App,
		plugin: FileOpenInNewTabButtonPlugin,
	) {
		super(app, plugin);
		this.plugin = plugin;
	}

	declare plugin: FileOpenInNewTabButtonPlugin;

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl).setName('Markdown 文件').setHeading();

		new Setting(containerEl)
			.setName('复用已有标签页')
			.setDesc('文件已打开时切换到已有标签页，而不是创建重复标签页。')
			.addToggle((toggle) => {
				toggle
					.setValue(this.plugin.settings.reuseExistingTab)
					.onChange(async (value) => {
						await this.plugin.updateSettings({ reuseExistingTab: value });
					});
			});

		new Setting(containerEl)
			.setName('立即切换到新标签页')
			.setDesc('关闭后，新标签页将在后台打开。')
			.addToggle((toggle) => {
				toggle
					.setValue(this.plugin.settings.activateNewTab)
					.onChange(async (value) => {
						await this.plugin.updateSettings({ activateNewTab: value });
					});
			});

		new Setting(containerEl).setName('默认应用').setHeading();

		new Setting(containerEl)
			.setName('为附件显示按钮')
			.setDesc('在文件列表中显示“使用默认应用打开”按钮。')
			.addToggle((toggle) => {
				toggle
					.setValue(this.plugin.settings.enableExternalOpen)
					.onChange(async (value) => {
						await this.plugin.updateSettings({ enableExternalOpen: value });
						this.display();
					});
			});

		this.addAttachmentToggle(
			'PDF',
			'为 PDF 文件显示按钮。',
			'enablePdf',
		);
		this.addAttachmentToggle(
			'图片',
			'支持 PNG、JPG、GIF、WebP 等常见图片（不含 SVG）。',
			'enableImages',
		);
		this.addAttachmentToggle(
			'SVG',
			'为 SVG 文件显示“使用默认应用打开”按钮。',
			'enableSvg',
		);
		this.addAttachmentToggle(
			'音频',
			'支持 MP3、WAV、M4A、FLAC 和 OGG。',
			'enableAudio',
		);
		this.addAttachmentToggle(
			'视频',
			'支持 MP4、WebM、MOV、MKV 和 OGV。',
			'enableVideo',
		);
	}

	private addAttachmentToggle(
		name: string,
		description: string,
		key:
			| 'enablePdf'
			| 'enableImages'
			| 'enableSvg'
			| 'enableAudio'
			| 'enableVideo',
	): void {
		new Setting(this.containerEl)
			.setName(name)
			.setDesc(description)
			.addToggle((toggle) => {
				toggle
					.setValue(this.plugin.settings[key])
					.setDisabled(!this.plugin.settings.enableExternalOpen)
					.onChange(async (value) => {
						await this.plugin.updateSettings({ [key]: value });
					});
			});
	}
}
