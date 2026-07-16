export interface FileOpenButtonSettings {
	reuseExistingTab: boolean;
	activateNewTab: boolean;
	enableExternalOpen: boolean;
	enablePdf: boolean;
	enableImages: boolean;
	enableSvg: boolean;
	enableAudio: boolean;
	enableVideo: boolean;
}

export const DEFAULT_SETTINGS: FileOpenButtonSettings = {
	reuseExistingTab: true,
	activateNewTab: true,
	enableExternalOpen: false,
	enablePdf: true,
	enableImages: true,
	enableSvg: true,
	enableAudio: false,
	enableVideo: false,
};
