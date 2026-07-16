import type { FileOpenButtonSettings } from './settings';

const IMAGE_EXTENSIONS = new Set([
	'avif',
	'bmp',
	'gif',
	'jpeg',
	'jpg',
	'png',
	'webp',
]);
const AUDIO_EXTENSIONS = new Set(['flac', 'm4a', 'mp3', 'ogg', 'wav']);
const VIDEO_EXTENSIONS = new Set(['mkv', 'mov', 'mp4', 'ogv', 'webm']);

export function shouldShowExternalOpenButton(
	extension: string,
	settings: FileOpenButtonSettings,
): boolean {
	const normalizedExtension = extension.toLowerCase();
	if (normalizedExtension === 'md') {
		return false;
	}

	if (normalizedExtension === 'pdf') {
		return settings.enablePdf;
	}
	if (normalizedExtension === 'svg') {
		return settings.enableSvg;
	}

	if (IMAGE_EXTENSIONS.has(normalizedExtension)) {
		return settings.enableImages;
	}

	if (AUDIO_EXTENSIONS.has(normalizedExtension)) {
		return settings.enableAudio;
	}

	if (VIDEO_EXTENSIONS.has(normalizedExtension)) {
		return settings.enableVideo;
	}

	return settings.enableOtherFiles;
}
