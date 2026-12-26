import type {APIRoute} from 'astro';
import {withBase} from '../i18n/utils';

/** /robots.txt: everything may be crawled (pages that must stay out carry a noindex meta) + the sitemap address. */
export const GET: APIRoute = ({site}) =>
	new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL(withBase('/sitemap-index.xml'), site)}\n`, {headers: {'Content-Type': 'text/plain; charset=utf-8'}});
