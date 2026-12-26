import {describe, expect, it} from 'vitest';
import {callSite, env} from './helpers';

describe('gallery and files', () => {
	it('only what is visible, in order, with both languages', async () => {
		const add = (id: string, order: number, visible: number) =>
			env.DB.prepare(
				`INSERT INTO galeria (id, tipo, categoria, r2_grande, r2_pequena, ancho, alto, titulo_es, titulo_en, alt_es, alt_en, orden, visible, creado_por)
				 VALUES (?1, 'foto', 'bodas', 'galeria/g.webp', 'galeria/p.webp', 2000, 1333, 'Boda', 'Wedding', 'Una boda', 'A wedding', ?2, ?3, 'x')`,
			).bind(id.repeat(32), order, visible);
		await env.DB.batch([add('a', 2, 1), add('b', 1, 1), add('c', 0, 0)]);
		const res = await callSite('/api/galeria');
		expect(res.headers.get('Cache-Control')).toBe('public, max-age=60');
		const {items} = await res.json<{items: {id: string}[]}>();
		expect(items.map((i) => i.id[0])).toEqual(['b', 'a']);
		expect(items[1]).toEqual({id: 'a'.repeat(32), tipo: 'foto', categoria: 'bodas', formato: 'normal', pequena: '/media/galeria/p.webp', grande: '/media/galeria/g.webp', ancho: 2000, alto: 1333, youtube_id: null, titulo: {es: 'Boda', en: 'Wedding'}, alt: {es: 'Una boda', en: 'A wedding'}});
	});

	const VIDEO = 'video/hero-0123abcd.mp4';
	const media = (range?: string, headers: Record<string, string> = {}) => callSite(`/media/${VIDEO}`, {headers: {...(range && {Range: range}), ...headers}});
	const digits = '0123456789';

	it('a whole video: 200, cached for a year, and 304 when the browser already has it', async () => {
		await env.MEDIA.put(VIDEO, digits);
		const res = await media();
		expect(res.status).toBe(200);
		expect(new TextDecoder().decode(await res.arrayBuffer())).toBe(digits);
		expect(Object.fromEntries(res.headers)).toMatchObject({'content-type': 'video/mp4', 'cache-control': 'public, max-age=31536000, immutable', 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff', 'content-length': '10'});
		expect((await media(undefined, {'If-None-Match': res.headers.get('ETag')!})).status).toBe(304);
	});
	it.each([
		['bytes=0-1', '01', 'bytes 0-1/10'],
		['bytes=4-', '456789', 'bytes 4-9/10'],
		['bytes=-3', '789', 'bytes 7-9/10'],
		['bytes=0-', digits, 'bytes 0-9/10'],
		['bytes=8-99', '89', 'bytes 8-9/10'],
	])('a range (%s): 206', async (range, text, contentRange) => {
		await env.MEDIA.put(VIDEO, digits);
		const res = await media(range);
		expect(res.status).toBe(206);
		expect(res.headers.get('Content-Range')).toBe(contentRange);
		expect(res.headers.get('Content-Length')).toBe(String(text.length));
		expect(new TextDecoder().decode(await res.arrayBuffer())).toBe(text);
	});
	it('a range past the end: 416 with the size', async () => {
		await env.MEDIA.put(VIDEO, digits);
		const res = await media('bytes=50-');
		expect(res.status).toBe(416);
		expect(res.headers.get('Content-Range')).toBe('bytes */10');
	});
	it.each(['galeria/no-existe.webp', `galeria/${'a'.repeat(32)}.webp`, 'otra/cosa.mp4', 'video/../galeria/x', 'video/hero.exe', ''])('404: /media/%s', async (key) => {
		await env.MEDIA.put('otra/cosa.mp4', 'x');
		await env.MEDIA.put('video/hero.exe', 'x');
		expect((await callSite(`/media/${key}`)).status).toBe(404);
	});
});
