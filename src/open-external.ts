import { shell } from 'electron';
import { stat } from 'node:fs/promises';
import {
	App,
	FileSystemAdapter,
	Notice,
	normalizePath,
} from 'obsidian';

const NOTICE_DURATION_MS = 5000;

export async function openFileWithDefaultApp(
	app: App,
	vaultRelativePath: string,
): Promise<void> {
	try {
		const adapter = app.vault.adapter;
		if (!(adapter instanceof FileSystemAdapter)) {
			throw new Error('当前仓库不是本地文件系统仓库。');
		}

		const normalizedPath = normalizePath(vaultRelativePath);
		const absolutePath = adapter.getFullPath(normalizedPath);
		const fileStat = await stat(absolutePath);
		if (!fileStat.isFile()) {
			throw new Error('目标路径不是文件。');
		}

		const errorMessage = await shell.openPath(absolutePath);
		if (errorMessage) {
			throw new Error(errorMessage);
		}
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		new Notice(`无法使用默认应用打开：${message}`, NOTICE_DURATION_MS);
	}
}

