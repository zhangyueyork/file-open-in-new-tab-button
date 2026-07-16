import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, resolveSettings } from '../src/settings';

describe('resolveSettings', () => {
	it('uses the new defaults when no settings were saved', () => {
		expect(resolveSettings(null)).toEqual(DEFAULT_SETTINGS);
	});

	it('migrates the legacy attachment switch to other files', () => {
		const settings = resolveSettings({
			enableExternalOpen: true,
			enableImages: false,
		});

		expect(settings.enableOtherFiles).toBe(true);
		expect(settings.enableImages).toBe(false);
		expect(settings).not.toHaveProperty('enableExternalOpen');
	});

	it('prefers the new other-files value over the legacy value', () => {
		const settings = resolveSettings({
			enableExternalOpen: true,
			enableOtherFiles: false,
		});

		expect(settings.enableOtherFiles).toBe(false);
	});
});
