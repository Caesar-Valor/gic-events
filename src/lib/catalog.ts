/**
 * Catalog helpers shared by the page (build time) and its browser script: prices, search and the WhatsApp message.
 * Pure functions only, no DOM.
 */

/** "RD$ 17,500": always a comma every three digits (es-DO would write 1500 without it). */
export const formatRD = (n: number) => `RD$ ${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

/** Lowercase without accents, for search. */
export const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Replaces {placeholders}. */
export const fillText = (text: string, values: Record<string, string | number>) =>
	text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''));

const escapeHtml = (s: string) =>
	s.replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c] ?? c);

/** Searchable product: the texts the query is matched against. */
export interface SearchTarget {
	name: string;
	description: string;
	category: string;
}

/** Words of the query worth matching on their own (short words such as "de" or "of" are skipped unless nothing else is left). */
const queryWords = (q: string) => {
	const words = q.split(/\s+/).filter(Boolean);
	const long = words.filter((w) => w.length > 2);
	return long.length ? long : words;
};

/** A word and its singular forms ("sillas" → "silla", "luces" → "luc"), so the plural suggestions find singular names. */
const variants = (w: string) => {
	const out = [w];
	if (w.length > 4 && w.endsWith('es')) out.push(w.slice(0, -2));
	if (w.length > 3 && w.endsWith('s')) out.push(w.slice(0, -1));
	return out;
};

/**
 * Builds the matcher for a query. When some product holds the whole phrase ("centro de mesa"), only those match;
 * otherwise every meaningful word must appear (in any of its singular forms) in the name, description or category.
 */
export const createMatcher = (query: string, all: SearchTarget[]) => {
	const q = normalize(query.trim()).replace(/\s+/g, ' ');
	if (!q) return {active: false, test: () => true, terms: [] as string[]};
	const text = (p: SearchTarget) => normalize(`${p.name} ${p.description} ${p.category}`);
	if (all.some((p) => text(p).includes(q))) return {active: true, test: (p: SearchTarget) => text(p).includes(q), terms: [q]};
	const words = queryWords(q);
	return {
		active: true,
		test: (p: SearchTarget) => {
			const t = text(p);
			return words.every((w) => variants(w).some((v) => t.includes(v)));
		},
		terms: words.flatMap(variants),
	};
};

/**
 * Escaped text with <mark> around the matched terms (accents ignored). Only works when each character normalizes
 * to one character (true for Spanish and English text); otherwise the text is returned without marks.
 */
export const highlight = (text: string, terms: string[]) => {
	if (!terms.length) return escapeHtml(text);
	const chars = Array.from(text);
	const norm = chars.map((c) => normalize(c));
	if (norm.some((c) => c.length !== 1)) return escapeHtml(text);
	const flat = norm.join('');
	const marked = new Array<boolean>(chars.length).fill(false);
	for (const term of terms) {
		let i = flat.indexOf(term);
		while (i !== -1 && term) {
			for (let k = i; k < i + term.length; k++) marked[k] = true;
			i = flat.indexOf(term, i + term.length);
		}
	}
	let out = '';
	let open = false;
	chars.forEach((c, i) => {
		if (marked[i] && !open) (out += '<mark>'), (open = true);
		if (!marked[i] && open) (out += '</mark>'), (open = false);
		out += escapeHtml(c);
	});
	return open ? `${out}</mark>` : out;
};

/** Texts of the WhatsApp message (dictionary `catalog.message`). */
export interface MessageTexts {
	intro: string;
	line: string;
	total: string;
	date: string;
	place: string;
	guests: string;
	name: string;
	notes: string;
}

export interface MessageLine {
	quantity: number;
	name: string;
	/** Line total (quantity × unit price). */
	amount: number;
	/** "desde" price: the amount is a minimum. */
	from: boolean;
}

export interface MessageDetails {
	/** Already formatted for the page language (14/02/2027 or 02/14/2027). */
	date: string;
	place?: string;
	guests?: string;
	name: string;
	notes?: string;
}

/**
 * The WhatsApp message: greeting, one line per product, estimated total and the event details
 * (empty optional fields are left out).
 */
export const buildMessage = (texts: MessageTexts, fromWord: string, lines: MessageLine[], details: MessageDetails) => {
	const total = lines.reduce((sum, l) => sum + l.amount, 0);
	const rows = [
		texts.intro,
		...lines.map((l) => fillText(texts.line, {q: l.quantity, name: l.name, price: `${l.from ? `${fromWord} ` : ''}${formatRD(l.amount)}`})),
		fillText(texts.total, {total: formatRD(total)}),
		fillText(texts.date, {date: details.date}),
	];
	if (details.place) rows.push(fillText(texts.place, {place: details.place}));
	if (details.guests) rows.push(fillText(texts.guests, {guests: details.guests}));
	rows.push(fillText(texts.name, {name: details.name}));
	if (details.notes) rows.push(fillText(texts.notes, {notes: details.notes}));
	return rows.join('\n');
};

/** "2027-02-14" → "14/02/2027" (es-DO) or "02/14/2027" (en-US), without time-zone shifts. */
export const formatShortDate = (iso: string, localeTag: string) => {
	const [y, m, d] = iso.split('-').map(Number);
	if (!y || !m || !d) return iso;
	return new Intl.DateTimeFormat(localeTag, {day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC'}).format(new Date(Date.UTC(y, m - 1, d)));
};
