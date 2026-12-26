import {describe, expect, it} from 'vitest';
import {youtubeId} from '../../shared/youtube';
import type {GalleryItem} from '../../shared/panel-types';
import {EDITOR, JPEG, PNG, WEBP, call, callSite, env, ofSize, rows, upload} from './helpers';

type List = {items: GalleryItem[]};
const list = async () => (await (await call('/api/galeria')).json<List>()).items;
const photo = async (changes: Record<string, unknown> = {}) => {
	const [grande, pequena] = [await upload(), await upload()];
	return call('/api/galeria', {body: {tipo: 'foto', categoria: 'bodas', grande, pequena, ancho: 2000, alto: 1333, ...changes}});
};
const video = (enlace = 'https://youtu.be/abcdefghijk') => call('/api/galeria', {body: {tipo: 'video', categoria: 'sociales', enlace}});
const files = async () => (await env.MEDIA.list()).objects.map((o) => o.key).sort();

describe('uploading', () => {
	it.each([['JPEG', JPEG, 'jpg'], ['PNG', PNG, 'png'], ['WebP', WEBP, 'webp']])('%s: the server makes up the name', async (_n, bytes, extension) => {
		const key = await upload(bytes, EDITOR);
		expect(key).toMatch(new RegExp(`^galeria/[a-f0-9]{32}\\.${extension}$`));
		const res = await call(`/media/${key}`, {as: EDITOR});
		expect(res.headers.get('Cache-Control')).toContain('private');
		expect(new Uint8Array(await res.arrayBuffer())).toEqual(bytes);
	});
	it.each([
		['HTML renamed to .jpg', new TextEncoder().encode('<!doctype html><script>alert(1)</script>')],
		['SVG', new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>')],
		['GIF', new TextEncoder().encode('GIF89a..........')],
		['nothing', new Uint8Array(0)],
	])('%s: rejected and not stored', async (_n, bytes) => {
		expect((await call('/api/galeria/archivos', {body: bytes, headers: {'Content-Type': 'image/jpeg'}})).status).toBe(415);
		expect(await files()).toEqual([]);
	});
	it('up to 4 MB', async () => {
		expect((await call('/api/galeria/archivos', {body: ofSize(4 * 1024 * 1024)})).status).toBe(201);
		expect((await call('/api/galeria/archivos', {body: ofSize(4 * 1024 * 1024 + 1)})).status).toBe(413);
	});
});

describe('creating', () => {
	it('a photo with only its category: the texts are filled in and it shows on the website', async () => {
		const res = await photo();
		expect(res.status).toBe(201);
		const [item] = (await res.json<List>()).items;
		expect(item).toMatchObject({tipo: 'foto', formato: 'normal', visible: true, titulo_es: 'Boda', titulo_en: 'Wedding', alt_es: 'Boda', alt_en: 'Wedding'});
		const site = await (await callSite('/api/galeria')).json<{items: {grande: string; pequena: string}[]}>();
		expect(site.items).toHaveLength(1);
		for (const path of [site.items[0]!.grande, site.items[0]!.pequena]) expect((await callSite(path)).status).toBe(200);
	});
	it('without its files in R2, with made-up names or with files of another photo: rejected', async () => {
		const missing = `galeria/${'0'.repeat(32)}.webp`;
		expect((await photo({pequena: missing})).status).toBe(400);
		expect((await photo({grande: 'video/hero.mp4'})).status).toBe(400);
		expect((await photo({grande: '../x.webp'})).status).toBe(400);
		const first = (await (await photo()).json<List>()).items[0]!;
		expect((await photo({grande: first.r2_grande})).status).toBe(400);
		expect(await list()).toHaveLength(1);
	});
	it('without a category: says what is missing', async () => {
		const r = await photo({categoria: ''});
		expect(r.status).toBe(400);
		expect(await r.text()).toContain('Elige una categoría.');
	});
	it('a video: only its id is stored', async () => {
		expect((await (await video('https://www.youtube.com/watch?v=abcdefghijk&t=10s')).json<List>()).items[0]).toMatchObject({tipo: 'video', youtube_id: 'abcdefghijk', r2_grande: null, titulo_es: 'Evento social'});
		expect((await video('https://vimeo.com/12345')).status).toBe(400);
	});
	it.each([
		['https://www.youtube.com/watch?v=abcdefghijk&list=x', 'abcdefghijk'],
		['https://m.youtube.com/watch?app=desktop&v=abc_efg-ijk', 'abc_efg-ijk'],
		['youtu.be/abcdefghijk?si=x', 'abcdefghijk'],
		['https://youtube.com/shorts/abcdefghijk', 'abcdefghijk'],
		['https://www.youtube.com/live/abcdefghijk?feature=share', 'abcdefghijk'],
		['https://www.youtube-nocookie.com/embed/abcdefghijk', 'abcdefghijk'],
		['https://youtube.com.malo.example/watch?v=abcdefghijk', null],
		['https://www.youtube.com/watch?v=corto', null],
		['https://www.youtube.com/@canal', null],
		['javascript:alert(1)', null],
		['', null],
	])('YouTube link %s', (link, id) => expect(youtubeId(link)).toBe(id));
});

describe('changing', () => {
	const change = (id: string, body: unknown) => call(`/api/galeria/${id}`, {method: 'PATCH', body});
	it('hide, size, texts and category; automatic texts follow the category and written ones stay', async () => {
		await photo({titulo_es: 'Ana y Luis'});
		const id = (await list())[0]!.id;
		await change(id, {categoria: 'corporativos', formato: 'wide'});
		expect((await list())[0]).toMatchObject({formato: 'wide', titulo_es: 'Ana y Luis', titulo_en: 'Corporate event', alt_es: 'Evento corporativo'});
		await change(id, {titulo_es: ''});
		expect((await list())[0]!.titulo_es).toBe('Evento corporativo');
		await change(id, {visible: false});
		expect((await (await callSite('/api/galeria')).json<{items: unknown[]}>()).items).toEqual([]);
		for (const bad of [{}, {formato: 'enorme'}, {youtube_id: 'x'}, {alt_es: 'a'.repeat(201)}]) expect((await change(id, bad)).status).toBe(400);
	});
	it('order: all the ids, once each', async () => {
		for (let i = 0; i < 3; i++) await video();
		const [a, b, c] = (await list()).map((g) => g.id) as [string, string, string];
		const order = (ids: string[]) => call('/api/galeria/orden', {method: 'PUT', body: {ids}});
		expect((await (await order([c, a, b])).json<List>()).items.map((g) => g.id)).toEqual([c, a, b]);
		for (const bad of [[a, b], [a, a, b], [a, b, 'f'.repeat(32)]]) expect((await order(bad)).status).toBe(409);
		expect((await list()).map((g) => g.id)).toEqual([c, a, b]);
	});
	it('deleting removes the row and both files', async () => {
		await photo();
		await photo();
		const [first, second] = await list();
		expect((await call(`/api/galeria/${first!.id}`, {method: 'DELETE'})).status).toBe(200);
		expect((await list()).map((g) => g.id)).toEqual([second!.id]);
		expect(await files()).toEqual([second!.r2_grande, second!.r2_pequena].sort());
		expect((await rows('SELECT accion FROM registro ORDER BY id')).map((r) => r.accion)).toEqual(['galeria.crear', 'galeria.crear', 'galeria.borrar']);
	});
});
