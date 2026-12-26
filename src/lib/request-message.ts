/**
 * The request written as a WhatsApp message, with the visitor's data already filled in. Shared by the quote form
 * (QuoteForm.astro) and by the page the server answers with when there is no JavaScript (backend/site).
 */
import {formatDate, formatTime} from './format';
import type {Locale} from '../i18n/locales';

export interface RequestMessageTexts {
	intro: string;
	lines: Record<'nombre' | 'celular' | 'correo' | 'tipoEvento' | 'lugar' | 'fecha' | 'hora' | 'invitados' | 'presupuesto' | 'mensaje', string>;
}

/** `get` returns a field by its form name; `labels` are the visible texts of the chosen options. */
export const requestMessage = (get: (name: string) => string, labels: {eventType: string; budget: string}, texts: RequestMessageTexts, locale: Locale) => {
	const pick = (name: string) => get(name).trim();
	const L = texts.lines;
	const rows: [string, string][] = [
		[L.nombre, `${pick('nombre')} ${pick('apellido')}`.trim()],
		[L.celular, pick('celular') && `${pick('pre_celular')} ${pick('celular')}`.trim()],
		[L.correo, pick('correo')],
		[L.tipoEvento, labels.eventType],
		[L.lugar, pick('lugar')],
		[L.fecha, pick('fecha') && formatDate(pick('fecha'), locale)],
		[L.hora, pick('hora') && formatTime(pick('hora'), locale)],
		[L.invitados, pick('invitados')],
		[L.presupuesto, labels.budget],
		[L.mensaje, pick('mensaje')],
	];
	return [texts.intro, '', ...rows.filter(([, v]) => v).map(([k, v]) => `*${k}:* ${v}`)].join('\n');
};

/** wa.me link to a number (digits only) with a message already written. */
export const whatsappLink = (number: string, text?: string) => `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
