import { describe, expect, it } from 'vitest';
import { shouldShowExternalOpenButton } from '../src/file-type-classifier';
import { DEFAULT_SETTINGS } from '../src/settings';

describe('shouldShowExternalOpenButton', () => {
	it('keeps all attachment buttons disabled behind the master switch', () => {
		expect(shouldShowExternalOpenButton('pdf', DEFAULT_SETTINGS)).toBe(false);
		expect(shouldShowExternalOpenButton('png', DEFAULT_SETTINGS)).toBe(false);
		expect(shouldShowExternalOpenButton('svg', DEFAULT_SETTINGS)).toBe(false);
	});

	it('supports independently configurable attachment categories', () => {
		const settings = { ...DEFAULT_SETTINGS, enableExternalOpen: true };

		expect(shouldShowExternalOpenButton('PDF', settings)).toBe(true);
		expect(shouldShowExternalOpenButton('webp', settings)).toBe(true);
		expect(shouldShowExternalOpenButton('svg', settings)).toBe(true);
		expect(shouldShowExternalOpenButton('mp3', settings)).toBe(false);
		expect(shouldShowExternalOpenButton('mp4', settings)).toBe(false);
		expect(shouldShowExternalOpenButton('xlsx', settings)).toBe(false);

		expect(
			shouldShowExternalOpenButton('mp3', {
				...settings,
				enableAudio: true,
			}),
		).toBe(true);
	});

	it('controls SVG independently from other image files', () => {
		const settings = { ...DEFAULT_SETTINGS, enableExternalOpen: true };

		expect(
			shouldShowExternalOpenButton('svg', {
				...settings,
				enableImages: false,
			}),
		).toBe(true);
		expect(
			shouldShowExternalOpenButton('png', {
				...settings,
				enableImages: false,
			}),
		).toBe(false);
		expect(
			shouldShowExternalOpenButton('svg', {
				...settings,
				enableSvg: false,
			}),
		).toBe(false);
		expect(
			shouldShowExternalOpenButton('png', {
				...settings,
				enableSvg: false,
			}),
		).toBe(true);
	});
});
