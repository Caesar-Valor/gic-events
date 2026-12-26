// @ts-check
import {defineConfig} from 'astro/config';
import sitemap from '@astrojs/sitemap';
import {existsSync, readFileSync, renameSync, rmdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

/**
 * Cloudflare serves the closest `404.html` to a missing URL, so the English one must be /en/404.html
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

/**
 * CATALOGO_CONFIG.demo, read as text because that file imports photos and cannot be loaded here. While it is true (example
 * products) the catalog stays out of the sitemap, the menu and the footer.
 */
const demoFlag = readFileSync(new URL('./src/data/catalogo.ts', import.meta.url), 'utf8').match(/^\tdemo: (true|false),/m);
if (!demoFlag) throw new Error('CATALOGO_CONFIG.demo not found in src/data/catalogo.ts');
const catalogIsDemo = demoFlag[1] === 'true';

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
	integrations: [
		nestedNotFound,
		sitemap({
			i18n: {defaultLocale: 'es', locales: {es: 'es-DO', en: 'en-US'}},
			// The catalog is listed only with its real products (same condition as its links in the menu and footer).
			filter: (page) => !catalogIsDemo || !/\/(catalogo|en\/catalog)\/?$/.test(page),
		}),
	],
	image: {responsiveStyles: true},
	// No Markdown on the site; Shiki's inline styles would also clash with the CSP below.
	markdown: {syntaxHighlight: false},
	// The CSS is small (~25 KB): inlining it removes the render-blocking requests (Lighthouse, first paint).
	build: {inlineStylesheets: 'always'},
	// Content-Security-Policy as a <meta> on every page: Astro adds the hashes of its own scripts and styles, so an injected
	// script or style does not run. Only these outside services are allowed: YouTube (work video and gallery videos, after a
	// click), Cloudflare Web Analytics (only when PUBLIC_CF_ANALYTICS_TOKEN is set) and Turnstile (quote form, only when
	// PUBLIC_TURNSTILE_SITEKEY is set).
	// frame-ancestors (no framing) cannot go in a <meta>: it is in public/_headers for Cloudflare.
	security: {
		csp: {
			directives: [
				"default-src 'self'",
				"img-src 'self' data: https://i.ytimg.com",
				"font-src 'self'",
				"media-src 'self' https:",
				'frame-src https://www.youtube-nocookie.com https://challenges.cloudflare.com',
				"connect-src 'self' https://cloudflareinsights.com",
				"object-src 'none'",
				"base-uri 'self'",
				"form-action 'self'",
				'upgrade-insecure-requests',
			],
			scriptDirective: {resources: ["'self'", 'https://static.cloudflareinsights.com', 'https://challenges.cloudflare.com']},
			styleDirective: {resources: ["'self'"]},
		},
	},
});
