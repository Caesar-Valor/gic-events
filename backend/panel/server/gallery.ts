/* The gallery: photos (two files each in R2) and YouTube videos. For both roles. */
import {Hono} from 'hono';
import {z} from 'zod';
import {describeError, randomId} from '../../shared/environment';
import {PHOTO_KEY, photoExtension, typeOf} from '../../shared/media';
import type {Category, GalleryItem} from '../../shared/panel-types';
import {logEntry} from '../../shared/requests';
import {oneLine} from '../../shared/text';
import {youtubeId} from '../../shared/youtube';
import type {App} from './environment';
import {Invalid, fail, notFound, readBody, type C} from './http';

/** Title and alternative text when nobody writes one. */
const DEFAULT_TEXT: Record<Category, {es: string; en: string}> = {
	bodas: {es: 'Boda', en: 'Wedding'},
	sociales: {es: 'Evento social', en: 'Social event'},
	corporativos: {es: 'Evento corporativo', en: 'Corporate event'},
};
const COLUMNS = 'id, tipo, categoria, formato, r2_grande, r2_pequena, ancho, alto, youtube_id, titulo_es, titulo_en, alt_es, alt_en, orden, visible';
const ID = /^[a-f0-9]{32}$/;

type Row = Omit<GalleryItem, 'visible'> & {visible: number};
const toItem = (r: Row): GalleryItem => ({...r, visible: r.visible === 1});
const listAll = async (db: D1Database) => (await db.prepare(`SELECT ${COLUMNS} FROM galeria ORDER BY orden, id`).all<Row>()).results.map(toItem);
const find = async (c: C) => {
	const id = c.req.param('id') ?? '';
	const row = ID.test(id) ? await c.env.DB.prepare(`SELECT ${COLUMNS} FROM galeria WHERE id = ?1`).bind(id).first<Row>() : null;
	return row && toItem(row);
};

const text = (max: number) => z.string().transform(oneLine).pipe(z.string().max(max, `El texto no puede pasar de ${max} letras.`));
const texts = {titulo_es: text(80), titulo_en: text(80), alt_es: text(200), alt_en: text(200)};
type TextField = keyof typeof texts;
const TEXT_FIELDS = Object.keys(texts) as TextField[];
const language = (field: TextField) => field.slice(-2) as 'es' | 'en';

const category = z.enum(['bodas', 'sociales', 'corporativos'], 'Elige una categoría.');
const format = z.enum(['normal', 'tall', 'wide']);
const key = z.string().regex(PHOTO_KEY);
const side = z.int().min(1).max(4000);
const optionalTexts = z.strictObject(texts).partial().shape;
const newItem = z.discriminatedUnion('tipo', [
	z.strictObject({tipo: z.literal('foto'), categoria: category, formato: format.default('normal'), grande: key, pequena: key, ancho: side, alto: side, ...optionalTexts}),
	z.strictObject({tipo: z.literal('video'), categoria: category, formato: format.default('normal'), enlace: z.string().max(500), ...optionalTexts}),
]);
const changes = z
	.strictObject({categoria: category, formato: format, visible: z.boolean(), ...texts})
	.partial()
	.refine((x) => Object.keys(x).length > 0);

export const gallery = new Hono<App>();

gallery.get('/', async (c) => c.json({items: await listAll(c.env.DB)}));

/** The body is the image itself: one file per call. The server looks at its first bytes and makes up its name. */
gallery.post('/archivos', async (c) => {
	const bytes = new Uint8Array(await c.req.arrayBuffer());
	const extension = photoExtension(bytes);
	if (!extension) return fail(c, 415, 'formato', 'Esa foto no se puede usar. Elige una JPG, PNG o WebP.');
	const archivo = `galeria/${randomId()}.${extension}`;
	const stored = await c.env.MEDIA.put(archivo, bytes, {httpMetadata: {contentType: typeOf(archivo)}, onlyIf: {etagDoesNotMatch: '*'}});
	if (!stored) throw new Error('The random name already existed');
	return c.json({archivo}, 201);
});

gallery.post('/', async (c) => {
	const body = await readBody(c, newItem);
	const id = randomId();
	let files: [string | null, string | null, number | null, number | null, string | null];
	if (body.tipo === 'foto') {
		const [large, small, used] = await Promise.all([
			c.env.MEDIA.head(body.grande),
			c.env.MEDIA.head(body.pequena),
			c.env.DB.prepare('SELECT 1 AS si FROM galeria WHERE r2_grande IN (?1, ?2) OR r2_pequena IN (?1, ?2) LIMIT 1').bind(body.grande, body.pequena).first(),
		]);
		if (!large || !small || used) throw new Invalid('La foto no se terminó de subir. Inténtalo otra vez.');
		files = [body.grande, body.pequena, body.ancho, body.alto, null];
	} else {
		const video = youtubeId(body.enlace);
		if (!video) throw new Invalid('El enlace no es de un video de YouTube. Cópialo desde el botón «Compartir».');
		files = [null, null, null, null, video];
	}
	const defaults = DEFAULT_TEXT[body.categoria];
	await c.env.DB.batch([
		c.env.DB.prepare(
			`INSERT INTO galeria (id, tipo, categoria, formato, r2_grande, r2_pequena, ancho, alto, youtube_id, titulo_es, titulo_en, alt_es, alt_en, creado_por, orden)
			 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, (SELECT coalesce(max(orden), -1) + 1 FROM galeria))`,
		).bind(id, body.tipo, body.categoria, body.formato, ...files, ...TEXT_FIELDS.map((f) => body[f] || defaults[language(f)]), c.get('correo')),
		logEntry(c.env.DB, c.get('correo'), 'galeria.crear', id, body.tipo),
	]);
	return c.json({items: await listAll(c.env.DB)}, 201);
});

gallery.put('/orden', async (c) => {
	const {ids} = await readBody(c, z.strictObject({ids: z.array(z.string().regex(ID)).min(1).max(1000)}));
	const current = (await listAll(c.env.DB)).map((g) => g.id);
	if (new Set(ids).size !== ids.length || ids.length !== current.length || !ids.every((id) => current.includes(id))) {
		throw new Invalid('La galería cambió mientras la ordenabas. Recarga e inténtalo otra vez.', 409);
	}
	await c.env.DB.batch([
		c.env.DB.prepare('UPDATE galeria SET orden = n.orden FROM (SELECT value AS id, key AS orden FROM json_each(?1)) AS n WHERE galeria.id = n.id').bind(JSON.stringify(ids)),
		logEntry(c.env.DB, c.get('correo'), 'galeria.ordenar', null),
	]);
	return c.json({items: await listAll(c.env.DB)});
});

gallery.patch('/:id', async (c) => {
	const item = await find(c);
	if (!item) return notFound(c);
	const body = await readBody(c, changes);
	const next = {...item, ...body};
	for (const f of TEXT_FIELDS) {
		// A text nobody wrote follows the category; an emptied one goes back to the automatic text.
		const automatic = item[f] === DEFAULT_TEXT[item.categoria][language(f)] && body[f] === undefined;
		if (automatic || !next[f]) next[f] = DEFAULT_TEXT[next.categoria][language(f)];
	}
	await c.env.DB.batch([
		c.env.DB.prepare('UPDATE galeria SET categoria = ?2, formato = ?3, visible = ?4, titulo_es = ?5, titulo_en = ?6, alt_es = ?7, alt_en = ?8 WHERE id = ?1').bind(
			item.id,
			next.categoria,
			next.formato,
			next.visible ? 1 : 0,
			...TEXT_FIELDS.map((f) => next[f]),
		),
		logEntry(c.env.DB, c.get('correo'), 'galeria.cambiar', item.id, Object.keys(body).join(', ')),
	]);
	return c.json({items: await listAll(c.env.DB)});
});

gallery.delete('/:id', async (c) => {
	const item = await find(c);
	if (!item) return notFound(c);
	await c.env.DB.batch([
		c.env.DB.prepare('DELETE FROM galeria WHERE id = ?1').bind(item.id),
		logEntry(c.env.DB, c.get('correo'), 'galeria.borrar', item.id, item.tipo),
	]);
	const files = [item.r2_grande, item.r2_pequena].filter((k) => k !== null);
	// If this fails the photo is already out of the page; only the file is left behind.
	if (files.length) await c.env.MEDIA.delete(files).catch((e) => console.error('File not deleted:', describeError(e)));
	return c.json({items: await listAll(c.env.DB)});
});
