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
	integrations: [
		nestedNotFound,
		sitemap({
			i18n: {defaultLocale: 'es', locales: {es: 'es-DO', en: 'en-US'}},
			// The catalog is a separate product: it is not listed with the website's pages.
			filter: (page) => !/\/(catalogo|en\/catalog)\/?$/.test(page),
		}),
	],
	image: {responsiveStyles: true},
	// No Markdown on the site; Shiki's inline styles would also clash with the CSP below.
	markdown: {syntaxHighlight: false},
	// The CSS is small (~25 KB): inlining it removes the render-blocking requests (Lighthouse, first paint).
	build: {inlineStylesheets: 'always'},
	// Content-Security-Policy as a <meta> on every page: Astro adds the hashes of its own scripts and styles, so an injected
	// script or style does not run. Only these outside services are allowed: YouTube (work video and gallery videos, after a
	// click), Cloudflare Web Analytics (only when PUBLIC_CF_ANALYTICS_TOKEN is set). Phase 5 adds Turnstile here.
	// frame-ancestors (no framing) cannot go in a <meta>: it is in public/_headers for Cloudflare Pages.
	security: {
		csp: {
			directives: [
				"default-src 'self'",
				"img-src 'self' data: https://i.ytimg.com",
				"font-src 'self'",
				"media-src 'self' https:",
				'frame-src https://www.youtube-nocookie.com',
				"connect-src 'self' https://cloudflareinsights.com",
				"object-src 'none'",
				"base-uri 'self'",
				"form-action 'self'",
				'upgrade-insecure-requests',
			],
			scriptDirective: {resources: ["'self'", 'https://static.cloudflareinsights.com']},
			styleDirective: {resources: ["'self'"]},
		},
	},
});
