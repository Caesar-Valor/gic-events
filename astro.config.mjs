// @ts-check
import {defineConfig} from 'astro/config';
import sitemap from '@astrojs/sitemap';
import {existsSync, renameSync, rmdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

/**
 * Cloudflare Pages serves the closest `04.html` to a missing URL, so the English one must be /en/404.html
 * (Astro writes it as /en/404/index.html).
 */
const nestedNotFound = {
	name: 'gic-nested-404',
	hooks: {
		/** @param {{dir: URL}} options */
		'astro:build:done': ({dir}) => {
			const from = fileURLToPath(new URL('en/404/index.html', dir));
			if (!existsSync(from)) return;
			renameSync(from, fileURLToPath(new URL('en/404.html', dir)));
			rmdirSync(fileURLToPath(new URL('en/404/', dir)));
		},
	},
};

// TODO(cliente): confirm the final domain before launch.
export default defineConfig({
	// SITE_URL / BASE_PATH let the same code build a preview copy (e.g. GitHub Pages under /gic-events).
	site: process.env.SITE_URL || 'https://gicevents.com.do',
	base: process.env.BASE_PATH || '/',
	trailingSlash: 'ignore',
	i18n: {
		locales: ['es', 'en'],
		defaultLocale: 'es',
		routing: {prefixDefaultLocale: false},
	},
	integrations: [nestedNotFound, sitemap({i18n: {defaultLocale: 'es', locales: {es: 'es-DO', en: 'en-US'}}})],
	image: {responsiveStyles: true},
	// The CSS is small (~25 KB): inlining it removes the render-blocking requests (Lighthouse, first paint).
	build: {inlineStylesheets: 'always'},
});
