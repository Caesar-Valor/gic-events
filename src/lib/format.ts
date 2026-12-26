/**
 * Locale-aware formatting. Spanish pages use es-DO, English pages en-US
 * (numbers, money ranges, dates and times).
 */
import type {Locale} from '../i18n/locales';

export const LOCALE_TAGS: Record<Locale, string> = {es: 'es-DO', en: 'en-US'};

export const formatNumber = (n: number, locale: Locale) => new Intl.NumberFormat(LOCALE_TAGS[locale]).format(n);

/** "2027-03-14" → "14 de marzo de 2027" / "March 14, 2027" (no time-zone shift). */
export const formatDate = (iso: string, locale: Locale) => {
	const [y, m, d] = iso.split('-').map(Number);
	if (!y || !m || !d) return iso;
	return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {dateStyle: 'long', timeZone: 'UTC'}).format(new Date(Date.UTC(y, m - 1, d)));
};

/** "15:30" → "3:30 p. m." / "3:30 PM". */
export const formatTime = (hhmm: string, locale: Locale) => {
	const [h, min] = hhmm.split(':').map(Number);
	if (Number.isNaN(h) || Number.isNaN(min)) return hhmm;
	return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {timeStyle: 'short', timeZone: 'UTC'}).format(new Date(Date.UTC(2000, 0, 1, h, min)));
};
