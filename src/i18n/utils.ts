import es from './es.json';
import en from './en.json';

export const LOCALES = ['es', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'es';

export type Dictionary = typeof es;
// The English dictionary must have exactly the same keys as the Spanish one.
const DICTIONARIES: Record<Locale, Dictionary> = {es, en: en satisfies Dictionary};

/** Dictionary for a locale. */
export const useTranslations = (locale: Locale) => DICTIONARIES[locale];

/** Replaces {placeholders} in a dictionary string. */
export const fill = (text: string, values: Record<string, string | number>) =>
	text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));

/** Base path the site is served from ('' at the domain root, '/gic-events' on a GitHub Pages preview). */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Prefixes a root-relative path with the base path. */
export const withBase = (path: string) => (BASE && path.startsWith('/') ? `${BASE}${path}` : path);

/** Removes the base path from a pathname. */
const stripBase = (pathname: string) => (BASE && pathname.startsWith(BASE) ? pathname.slice(BASE.length) || '/' : pathname);

export const localeFromUrl = (url: URL): Locale => {
	const path = stripBase(url.pathname);
	return path === '/en' || path.startsWith('/en/') ? 'en' : 'es';
};

/** Every public page, with its path in each language (current URLs are kept in Spanish). */
export const ROUTES = {
	home: {es: '/', en: '/en/'},
	team: {es: '/nuestro-equipo', en: '/en/our-team'},
	request: {es: '/nueva-solicitud', en: '/en/request'},
	catalog: {es: '/catalogo', en: '/en/catalog'},
	privacy: {es: '/privacidad', en: '/en/privacy'},
} as const satisfies Record<string, Record<Locale, string>>;
export type RouteKey = keyof typeof ROUTES;

/** Home sections and their anchor id per language. */
export const SECTIONS = {
	about: {es: 'nosotros', en: 'about'},
	whatWeDo: {es: 'lo-que-hacemos', en: 'what-we-do'},
	services: {es: 'servicios', en: 'services'},
	gallery: {es: 'galeria', en: 'gallery'},
	video: {es: 'video', en: 'video'},
	team: {es: 'equipo', en: 'team'},
	faq: {es: 'preguntas-frecuentes', en: 'faq'},
	quote: {es: 'cotizar', en: 'quote'},
} as const satisfies Record<string, Record<Locale, string>>;
export type SectionKey = keyof typeof SECTIONS;

export const routePath = (key: RouteKey, locale: Locale) => withBase(ROUTES[key][locale]);
export const sectionHref = (key: SectionKey, locale: Locale) => withBase(`${ROUTES.home[locale]}#${SECTIONS[key][locale]}`);

/** Same page in the other language (falls back to that language's home). */
export const alternatePath = (pathname: string, target: Locale) => {
	const clean = stripBase(pathname).replace(/\/$/, '') || '/';
	for (const paths of Object.values(ROUTES)) {
		const match = Object.values(paths).some((p) => (p.replace(/\/$/, '') || '/') === clean);
		if (match) return withBase(paths[target]);
	}
	return withBase(ROUTES.home[target]);
};
