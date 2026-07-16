export interface FileOpenButtonSettings {
	reuseExistingTab: boolean;
	activateNewTab: boolean;
	enablePdf: boolean;
	enableImages: boolean;
	enableSvg: boolean;
	enableAudio: boolean;
	enableVideo: boolean;
	enableOtherFiles: boolean;
}

export type StoredFileOpenButtonSettings = Partial<FileOpenButtonSettings> & {
	enableExternalOpen?: boolean;
};

export const DEFAULT_SETTINGS: FileOpenButtonSettings = {
	reuseExistingTab: true,
	activateNewTab: true,
	enablePdf: true,
	enableImages: true,
	enableSvg: true,
	enableAudio: false,
	enableVideo: false,
	enableOtherFiles: false,
};

export function resolveSettings(
	savedSettings: StoredFileOpenButtonSettings | null | undefined,
): FileOpenButtonSettings {
	const { enableExternalOpen, ...currentSettings } = savedSettings ?? {};

	return {
		...DEFAULT_SETTINGS,
		...currentSettings,
		enableOtherFiles:
			currentSettings.enableOtherFiles ??
			enableExternalOpen ??
			DEFAULT_SETTINGS.enableOtherFiles,
	};
}
