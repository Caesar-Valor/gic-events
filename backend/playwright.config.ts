import {defineConfig} from '@playwright/test';
import {READY_PORT} from './tests/browser/addresses';

const screens = {
	telefono: {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true},
	computadora: {viewport: {width: 1440, height: 900}},
};

/* Each screen size has its own copy of everything (database, files and e-mails), so both run at the same time. */
export default defineConfig({
	testDir: 'tests/browser',
	workers: 4,
	timeout: 45_000,
	reporter: 'list', // no traces: the recorder reads blob: images and the panel's security policy rightly blocks it
	outputDir: '../test-results',
	use: {actionTimeout: 10_000, locale: 'es-DO', timezoneId: 'America/Santo_Domingo', contextOptions: {reducedMotion: 'reduce'}, screenshot: 'only-on-failure'},
	projects: Object.entries(screens).map(([name, screen]) => ({name, use: screen})),
	webServer: {command: 'node --import tsx tests/browser/server.ts', url: `http://127.0.0.1:${READY_PORT}`, timeout: 120_000},
});
