/**
 * Option values of the request form. Shared by the browser form (phase 3) and the server
 * validation in POST /api/solicitudes (backend/site). Labels live in the dictionaries (request.*).
 */
export const EVENT_TYPES = ['boda', 'cumpleanos', 'bautizo', 'corporativo', 'propuesta', 'baby-shower', 'fiestas-corporativas', 'otros'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const CURRENCIES = ['DOP', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Country calling codes offered next to the WhatsApp field; +1 (Dominican Republic) first. */
export const COUNTRY_CODES = ['+1', '+34', '+52', '+57', '+58', '+507', '+506', '+51', '+54', '+56', '+44'] as const;

/** Budget ranges per currency. USD ranges are provisional equivalents: TODO(cliente). */
export const BUDGETS: Record<Currency, readonly string[]> = {
	DOP: ['0-500000', '500000-1000000', '1000000-2000000', '2000000-3000000', '3000000+'],
	USD: ['0-8000', '8000-16000', '16000-33000', '33000-50000', '50000+'],
};

import type {Locale} from '../i18n/locales';
import {formatNumber} from './format';

/** Default currency of the form per language. */
export const DEFAULT_CURRENCY: Record<Locale, Currency> = {es: 'DOP', en: 'USD'};

/** "500000-1000000" + DOP → "500,000 - 1,000,000 DOP" (number format of the page's language). */
export const budgetLabel = (value: string, currency: Currency, locale: Locale) => {
	const fmt = (n: string) => formatNumber(Number(n), locale);
	const label = value.endsWith('+') ? `${fmt(value.slice(0, -1))}+` : value.split('-').map(fmt).join(' - ');
	return `${label} ${currency}`;
};

/** What counts as an e-mail address: the browser's own rule, plus a domain with a dot (Resend rejects the others). */
export const EMAIL = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)+$/;

/** Field limits (the server applies the same ones). */
export const LIMITS = {name: 80, email: 120, venue: 160, message: 2000, phoneDigits: [7, 15], guests: [1, 5000]} as const;
