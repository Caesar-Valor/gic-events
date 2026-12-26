// Builds docs/traduccion-revision.md: every text of the site, Spanish next to English, for the client to approve.
// Source of truth: src/i18n/es.json + en.json, the placeholder gallery data and the form's budget ranges.
// Usage: npm run traduccion
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = async (p) => JSON.parse(await readFile(path.join(root, p), 'utf8'));
const es = await read('src/i18n/es.json');
const en = await read('src/i18n/en.json');

/** Friendly names for the dictionary sections and some keys. */
const SECTIONS = {
	meta: 'SEO (título y descripción en Google)', a11y: 'Accesibilidad (lectores de pantalla)', topbar: 'Barra superior', nav: 'Menú',
	footer: 'Pie de página', copyrightShort: 'Contacto › Barra de copyright', hero: 'Inicio › Portada', about: 'Inicio › Nosotros',
	services: 'Inicio › Servicios', video: 'Inicio › Video', counters: 'Inicio › Contadores', marquee: 'Inicio › Marquesina',
	gallery: 'Inicio › Galería', cta: 'Inicio › Llamado a la acción', testimonials: 'Inicio › Testimonios', faq: 'Inicio › Preguntas frecuentes',
	common: 'General', floating: 'Botones flotantes', team: 'Nuestro Equipo', request: 'Contacto (formulario)', privacy: 'Aviso de privacidad',
};
const SKIP = new Set(['id', 'value', 'draft']);
/** Friendly names for keys inside a section ('' hides the level). */
const KEYS = {
	items: '', members: '', fields: '', lines: '', errors: 'error', points: 'punto', bio: 'párrafo', heading: 'título',
	title: 'título', subtitle: 'subtítulo', text: 'texto', button: 'botón', alt: 'texto alternativo de la foto', photoAlt: 'texto alternativo de la foto',
	label: 'etiqueta', placeholder: 'texto de ayuda', name: 'nombre', role: 'cargo', q: 'pregunta', a: 'respuesta', siteName: 'nombre del sitio',
	defaultTitle: 'título por defecto', defaultDescription: 'descripción por defecto', metaTitle: 'título en Google', metaDescription: 'descripción en Google',
	countries: 'código de país', eventTypes: 'tipo de evento', currencies: 'moneda', filters: 'filtro', success: 'envío correcto', failure: 'envío fallido',
	whatsapp: 'mensaje de WhatsApp', intro: 'saludo', copyright: 'copyright', prefix: 'prefijo', draftLabel: 'etiqueta de borrador',
};

const rows = [];
const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, '<br>');
const walk = (a, b, trail) => {
	if (Array.isArray(a)) {
		a.forEach((item, i) => {
			const name = item && typeof item === 'object' ? (item.title ?? item.name ?? item.q ?? item.label ?? `#${i + 1}`) : `#${i + 1}`;
			walk(item, b?.[i], [...trail, typeof item === 'object' ? String(name) : `${i + 1}`]);
		});
	} else if (a && typeof a === 'object') {
		for (const [k, v] of Object.entries(a)) if (!SKIP.has(k)) walk(v, b?.[k], [...trail, k]);
	} else if (typeof a === 'string' || typeof a === 'number') {
		if (typeof a === 'number') return; // counters: same number in both languages
		const [top, ...rest] = trail;
		const parts = rest.map((k) => (k in KEYS ? KEYS[k] : k)).filter(Boolean);
		rows.push([[SECTIONS[top] ?? top, ...parts].join(' › '), a, b ?? '⚠️ FALTA']);
	}
};
for (const key of Object.keys(es)) walk(es[key], en[key], [key]);

// Gallery placeholder data (titles + alt texts live in the data, like the future database).
const gallery = await readFile(path.join(root, 'src/data/gallery.ts'), 'utf8');
for (const m of gallery.matchAll(/id: '(\w+)'[^\n]*?titulo_es: '([^']*)', titulo_en: '([^']*)', alt_es: '([^']*)', alt_en: '([^']*)'/g)) {
	rows.push([`Inicio › Galería › foto ${m[1]} › título`, m[2], m[3]]);
	rows.push([`Inicio › Galería › foto ${m[1]} › texto alternativo`, m[4], m[5]]);
}

// Budget ranges as each page shows them (es-DO / en-US number format).
const BUDGETS = {DOP: ['0-500000', '500000-1000000', '1000000-2000000', '2000000-3000000', '3000000+'], USD: ['0-8000', '8000-16000', '16000-33000', '33000-50000', '50000+']};
const label = (v, cur, tag) => {
	const f = (n) => new Intl.NumberFormat(tag).format(Number(n));
	return `${v.endsWith('+') ? `${f(v.slice(0, -1))}+` : v.split('-').map(f).join(' - ')} ${cur}`;
};
for (const [cur, list] of Object.entries(BUDGETS)) list.forEach((v) => rows.push([`Contacto (formulario) › Presupuesto ${cur}`, label(v, cur, 'es-DO'), label(v, cur, 'en-US')]));
const sample = new Date(Date.UTC(2027, 2, 14, 15, 30));
const dt = (tag, o) => new Intl.DateTimeFormat(tag, {...o, timeZone: 'UTC'}).format(sample);
rows.push(['Formato › Fecha (ejemplo)', dt('es-DO', {dateStyle: 'long'}), dt('en-US', {dateStyle: 'long'})]);
rows.push(['Formato › Hora (ejemplo)', dt('es-DO', {timeStyle: 'short'}), dt('en-US', {timeStyle: 'short'})]);

const md = `# Revisión de la traducción al inglés

Todos los textos de la web, en español y en inglés, para que GIC Events apruebe el inglés.
Para pedir un cambio, marca la fila y escribe la versión correcta en la columna **English**.

- Generado con \`npm run traduccion\` a partir de los diccionarios (\`src/i18n/es.json\` y \`en.json\`): ${rows.length} textos.
- Los textos que el sitio actual ya tiene en inglés (por ejemplo «FIND YOUR SPOT») se mantienen igual en ambas versiones.
- En la versión en inglés el formulario usa dólares (USD) por defecto; en la española, pesos (DOP).
- En las preguntas frecuentes, las que dicen «Respuesta pendiente de confirmar» son un borrador y no se publican hasta tener la respuesta.
- El aviso de privacidad es un borrador: GIC Events debe aprobarlo.

| Sección | Español | English |
| --- | --- | --- |
${rows.map((r) => `| ${r.map(cell).join(' | ')} |`).join('\n')}
`;
await writeFile(path.join(root, 'docs/traduccion-revision.md'), md);
console.log(`✔ docs/traduccion-revision.md (${rows.length} filas)`);
