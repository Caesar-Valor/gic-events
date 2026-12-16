// @ts-check
import {defineConfig} from 'astro/config';
import sitemap from '@astrojs/sitemap';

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
	integrations: [sitemap({i18n: {defaultLocale: 'es', locales: {es: 'es-DO', en: 'en-US'}}})],
	image: {responsiveStyles: true},
});
