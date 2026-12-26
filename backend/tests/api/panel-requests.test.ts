import {beforeEach, describe, expect, it} from 'vitest';
import type {RequestDetail, RequestList, Settings} from '../../shared/panel-types';
import {ADMIN, DESTINATION, call, complete, env, rows, send, world} from './helpers';

const list = async (query = '') => (await call(`/api/solicitudes${query}`)).json<RequestList>();
const open = async (id: string) => (await call(`/api/solicitudes/${id}`)).json<RequestDetail>();
const newest = async () => (await list()).items[0]!.id;
const log = () => rows('SELECT autor, accion, objeto_id, detalle FROM registro ORDER BY id');

/** Adds requests straight to the database, one minute apart (the last one is the newest). */
const add = (people: Record<string, string>[]) =>
	env.DB.batch(
		people.map((p, i) =>
			env.DB.prepare(
				`INSERT INTO solicitudes (id, creada_en, idioma, nombre, apellido, pre_celular, celular, correo, tipo_evento, invitados, moneda, presupuesto, mensaje, estado, aviso)
				 VALUES (?1, strftime('%Y-%m-%dT%H:%M:%SZ', '2026-12-01', ?2), 'es', ?3, ?4, '+1', ?5, ?6, 'boda', 50, 'DOP', '0-500000', ?7, ?8, 'enviado')`,
			).bind(i.toString(16).padStart(32, '0'), `+${i} minutes`, p.nombre ?? 'Ana', p.apellido ?? 'Pérez', p.celular ?? '8095551234', p.correo ?? 'ana@correo.com', p.mensaje ?? 'Hola', p.estado ?? 'nueva'),
		),
	);

describe('list', () => {
	it('newest first, 30 per page, with the count of each state', async () => {
		await add(Array.from({length: 32}, (_, i) => ({nombre: `N${i}`, estado: i < 3 ? 'cerrada' : 'nueva'})));
		const first = await list();
		expect(first.items).toHaveLength(30);
		expect(first.items[0]!.nombre).toBe('N31');
		expect(first).toMatchObject({total: 32, pagina: 1, por_pagina: 30, conteos: {nueva: 29, contactada: 0, cotizada: 0, cerrada: 3, descartada: 0}});
		expect((await list('?pagina=2')).items.map((r) => r.nombre)).toEqual(['N1', 'N0']);
		const closed = await list('?estado=cerrada');
		expect([closed.total, closed.items.length, closed.conteos.nueva]).toEqual([3, 3, 29]);
		// The list does not carry what it does not show
		expect(Object.keys(first.items[0]!)).not.toContain('mensaje');
	});
	it.each([
		['maria nunez', ['María Núñez']],
		['MARÍA', ['María Núñez']],
		['ÁLVARO', ['ÁLVARO Díaz']],
		['alvaro', ['ÁLVARO Díaz']],
		['809-555-77', ['María Núñez']],
		['+1 (829) 555', ['ÁLVARO Díaz']],
		['gmail', ['ÁLVARO Díaz']],
		["o'", ["Rosa O'Neil"]],
		['%', []],
		['zzz', []],
	])('search «%s»', async (q, expected) => {
		await add([
			{nombre: 'María', apellido: 'Núñez', celular: '8095557777', correo: 'mn@correo.com'},
			{nombre: 'ÁLVARO', apellido: 'Díaz', celular: '8295550000', correo: 'ad@gmail.com'},
			{nombre: 'Rosa', apellido: "O'Neil", celular: '8495550000', correo: 'rosa@correo.com'},
		]);
		const r = await list(`?q=${encodeURIComponent(q)}`);
		expect(r.items.map((x) => `${x.nombre} ${x.apellido}`)).toEqual(expected);
		expect(r.total).toBe(expected.length);
	});
	it('search and state together', async () => {
		await add([{nombre: 'Ana', estado: 'cerrada'}, {nombre: 'Ana'}, {nombre: 'Luis', correo: 'luis@correo.com', estado: 'cerrada'}]);
		expect(await list('?q=ana&estado=cerrada')).toMatchObject({total: 1, conteos: {nueva: 1, cerrada: 1}});
	});
});

describe('one request', () => {
	let id: string;
	beforeEach(async () => {
		await send(complete());
		id = await newest();
	});

	it('shows all its data', async () => {
		const {solicitud, notas} = await open(id);
		expect(solicitud).toMatchObject({nombre: 'Ana', correo: 'ana@correo.com', mensaje: 'Hola,\nqueremos una boda sencilla.', aviso: 'enviado'});
		expect(solicitud).not.toHaveProperty('envio');
		expect(notas).toEqual([]);
	});
	it('one that does not exist: 404', async () => {
		for (const bad of ['b'.repeat(32), 'x', "'"]) expect((await call(`/api/solicitudes/${bad}`)).status).toBe(404);
	});
	it('changing the state is logged, without the data of the person', async () => {
		const r = await call(`/api/solicitudes/${id}`, {method: 'PATCH', body: {estado: 'contactada'}});
		expect((await r.json<RequestDetail>()).solicitud.estado).toBe('contactada');
		expect(await log()).toEqual([{autor: ADMIN, accion: 'solicitud.estado', objeto_id: id, detalle: 'nueva → contactada'}]);
		expect((await call(`/api/solicitudes/${id}`, {method: 'PATCH', body: {estado: 'otra'}})).status).toBe(400);
		expect((await call(`/api/solicitudes/${id}`, {method: 'PATCH', body: {estado: 'nueva', nombre: 'X'}})).status).toBe(400);
	});
	it('notes with author and date', async () => {
		await call(`/api/solicitudes/${id}/notas`, {body: {texto: 'Llamar el lunes'}});
		const {notas} = await (await call(`/api/solicitudes/${id}/notas`, {body: {texto: '  Quiere flores\nblancas '}})).json<RequestDetail>();
		expect(notas.map((n) => [n.texto, n.autor])).toEqual([['Llamar el lunes', ADMIN], ['Quiere flores\nblancas', ADMIN]]);
		expect(notas[0]!.creada_en).toMatch(/^\d{4}-/);
		for (const texto of ['', '   ', 'a'.repeat(2001)]) expect((await call(`/api/solicitudes/${id}/notas`, {body: {texto}})).status).toBe(400);
	});

	it('resending the notice: only when it did not go out', async () => {
		expect((await call(`/api/solicitudes/${id}/aviso`, {body: {}})).status).toBe(409);
		world.resend = 'down';
		await send(complete());
		const other = (await rows<{id: string}>("SELECT id FROM solicitudes WHERE aviso = 'error'"))[0]!.id;
		const failed = await call(`/api/solicitudes/${other}/aviso`, {body: {}});
		expect(failed.status).toBe(502);
		expect(await failed.text()).toContain('Resend no respondió.');
		world.resend = {status: 200, body: {}};
		const sent = await (await call(`/api/solicitudes/${other}/aviso`, {body: {}})).json<RequestDetail>();
		expect(sent.solicitud).toMatchObject({aviso: 'enviado', aviso_error: null});
		expect(world.emails.map((e) => e.key)).toEqual([id, other]);
	});
	it('if the address changed after Resend accepted the first one, the resend reaches the new address', async () => {
		// Resend accepted it, but the answer was lost on the way
		await env.DB.exec("UPDATE solicitudes SET aviso = 'error'");
		await call('/api/ajustes', {method: 'PUT', body: {correo_destino: 'nuevo@prueba.local', meses_conservacion: null}});
		expect((await call(`/api/solicitudes/${id}/aviso`, {body: {}})).status).toBe(200);
		expect(world.emails.map((e) => e.to[0])).toEqual([DESTINATION, 'nuevo@prueba.local']);
	});

	it('erasing the data leaves none, not in the row, the notes, the log or the CSV', async () => {
		await call(`/api/solicitudes/${id}/notas`, {body: {texto: 'Ana quiere flores'}});
		const {solicitud, notas} = await (await call(`/api/solicitudes/${id}/datos`, {method: 'DELETE'})).json<RequestDetail>();
		expect(solicitud).toMatchObject({nombre: null, apellido: null, pre_celular: null, celular: null, correo: null, lugar: null, mensaje: null, tipo_evento: 'boda', invitados: 120});
		expect(solicitud.borrada_en).toBeTruthy();
		expect(notas).toEqual([]);
		const everything = JSON.stringify([await rows('SELECT * FROM solicitudes'), await rows('SELECT * FROM notas'), await log(), await (await call('/api/solicitudes.csv')).text()]);
		expect(everything).not.toMatch(/Ana|Pérez|8095551234|ana@correo|Botánico|sencilla|flores/);
		expect((await log()).at(-1)).toMatchObject({autor: ADMIN, accion: 'solicitud.borrar_datos', objeto_id: id});
		// It can no longer receive notes or notices
		expect((await call(`/api/solicitudes/${id}/notas`, {body: {texto: 'x'}})).status).toBe(409);
		expect((await call(`/api/solicitudes/${id}/aviso`, {body: {}})).status).toBe(409);
	});
	it('the log cannot be changed or erased', async () => {
		await call(`/api/solicitudes/${id}`, {method: 'PATCH', body: {estado: 'cerrada'}});
		await expect(env.DB.prepare('DELETE FROM registro').run()).rejects.toThrow();
		await expect(env.DB.prepare("UPDATE registro SET autor = 'x'").run()).rejects.toThrow();
	});
});

describe('CSV', () => {
	it('what is filtered, in UTF-8 with BOM, with formulas as text', async () => {
		await add([
			{nombre: '=1+1', apellido: '@SUM(A1)', mensaje: '-2+3', celular: '8095551234'},
			{nombre: '+cmd', apellido: 'Ruiz "el Bueno"', mensaje: 'línea 1\nlínea 2'},
			{nombre: 'Cerrada', estado: 'cerrada'},
		]);
		const res = await call('/api/solicitudes.csv?estado=nueva');
		const bytes = new Uint8Array(await res.arrayBuffer());
		expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
		const csv = new TextDecoder().decode(bytes);
		expect(res.headers.get('Content-Disposition')).toContain('attachment');
		for (const cell of [`"'=1+1"`, `"'@SUM(A1)"`, `"'-2+3"`, `"'+cmd"`, '"Ruiz ""el Bueno"""', '"línea 1\nlínea 2"', '"8095551234"']) expect(csv).toContain(cell);
		expect(csv).not.toContain('Cerrada');
		expect(csv).not.toMatch(/(^|,)"[=+\-@\t\r]/m);
	});
});

describe('settings', () => {
	const put = (body: unknown) => call('/api/ajustes', {method: 'PUT', body});
	it('start without a limit of months, are saved and can be emptied', async () => {
		expect(await (await call('/api/ajustes')).json()).toEqual({correo_destino: DESTINATION, meses_conservacion: null});
		expect(await (await put({correo_destino: ' Nuevo@Correo.com ', meses_conservacion: 24})).json<Settings>()).toEqual({correo_destino: 'nuevo@correo.com', meses_conservacion: 24});
		expect(await (await put({correo_destino: null, meses_conservacion: null})).json<Settings>()).toEqual({correo_destino: null, meses_conservacion: null});
		// The log says what changed, not the address
		expect(JSON.stringify(await log())).not.toContain('nuevo@correo.com');
		expect((await log()).map((l) => l.detalle)).toEqual(['correo_destino', 'meses_conservacion: 24', 'correo_destino', 'meses_conservacion: sin límite']);
	});
	it.each([{meses_conservacion: 5}, {meses_conservacion: 121}, {meses_conservacion: 7.5}, {correo_destino: 'mal'}, {correo_destino: 'a@b'}])('rejects %j', async (change) => {
		expect((await put({correo_destino: DESTINATION, meses_conservacion: null, ...change})).status).toBe(400);
	});
	it('the test e-mail goes to the saved address, or says why it could not', async () => {
		expect((await call('/api/ajustes/prueba', {body: {}})).status).toBe(200);
		expect(world.emails[0]).toMatchObject({to: [DESTINATION], subject: expect.stringContaining('prueba')});
		world.resend = {status: 401, body: {name: 'invalid_api_key'}};
		const r = await call('/api/ajustes/prueba', {body: {}});
		expect(r.status).toBe(502);
		expect(await r.text()).toContain('Resend no aceptó la clave');
		await put({correo_destino: null, meses_conservacion: null});
		expect((await call('/api/ajustes/prueba', {body: {}})).status).toBe(400);
	});
});
