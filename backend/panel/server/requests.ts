/* Requests: list, search, detail, state, notes, notice, erasing and CSV. Only for `admin` (checked in index.ts). */
import {Hono} from 'hono';
import {z} from 'zod';
import type {Note, RequestDetail, RequestList, RequestSummary} from '../../shared/panel-types';
import {REQUEST_COLUMNS, STATES, eraseData, eventLabel, logEntry, requestBudget, type RequestRow, type State} from '../../shared/requests';
import {sendNotice} from '../../shared/notice';
import {multiLine} from '../../shared/text';
import {csvFile} from './csv';
import type {App} from './environment';
import {Invalid, fail, notFound, readBody, type C} from './http';

const PER_PAGE = 30;
const ID = /^[a-f0-9]{32}$/;
const ACCENTS: [string, string][] = [['á', 'a'], ['é', 'e'], ['í', 'i'], ['ó', 'o'], ['ú', 'u'], ['ü', 'u'], ['ñ', 'n']];
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** The same as fold(), in SQL: SQLite only lowers A–Z, and has no way to remove accents. */
const foldSql = (column: string) => ACCENTS.flatMap(([a, b]) => [[a, b], [a.toUpperCase(), b]]).reduce((sql, [a, b]) => `replace(${sql}, '${a}', '${b}')`, `lower(${column})`);

/** Conditions of the search box and the state filter. instr() instead of LIKE: D1 limits a LIKE pattern to 50 bytes. */
function conditions(c: C): {search: string; state: string; params: unknown[]} {
	const q = fold((c.req.query('q') ?? '').trim()).slice(0, 120);
	const digits = q.replace(/\D/g, '');
	const isPhone = digits.length >= 3 && /^[\d\s()+-]+$/.test(q);
	const state = c.req.query('estado') ?? '';
	const params: unknown[] = [];
	let search = '1';
	if (isPhone) {
		params.push(digits);
		search = `instr(replace(pre_celular, '+', '') || celular, ?1) > 0`;
	} else if (q) {
		params.push(q);
		search = `(instr(${foldSql("nombre || ' ' || apellido")}, ?1) > 0 OR instr(lower(correo), ?1) > 0)`;
	}
	let filter = '1';
	if ((STATES as readonly string[]).includes(state)) {
		params.push(state);
		filter = `estado = ?${params.length}`;
	}
	return {search, state: filter, params};
}

const find = async (c: C): Promise<RequestRow | null> => {
	const id = c.req.param('id') ?? '';
	return ID.test(id) ? c.env.DB.prepare(`SELECT ${REQUEST_COLUMNS} FROM solicitudes WHERE id = ?1`).bind(id).first<RequestRow>() : null;
};
const detail = async (c: C, id: string): Promise<RequestDetail> => {
	const [row, notes] = await c.env.DB.batch([
		c.env.DB.prepare(`SELECT ${REQUEST_COLUMNS} FROM solicitudes WHERE id = ?1`).bind(id),
		c.env.DB.prepare('SELECT id, texto, autor, creada_en FROM notas WHERE solicitud_id = ?1 ORDER BY id').bind(id),
	]);
	return {solicitud: row!.results[0] as RequestRow, notas: notes!.results as Note[]};
};

export const requests = new Hono<App>();

requests.get('/', async (c) => {
	const {search, state, params} = conditions(c);
	const page = Math.max(1, Math.min(10_000, Math.trunc(Number(c.req.query('pagina'))) || 1));
	const [rows, counts] = await c.env.DB.batch([
		c.env.DB.prepare(
			`SELECT id, creada_en, nombre, apellido, tipo_evento, fecha, invitados, estado, aviso, borrada_en FROM solicitudes
			  WHERE ${search} AND ${state} ORDER BY creada_en DESC, id LIMIT ${PER_PAGE} OFFSET ${(page - 1) * PER_PAGE}`,
		).bind(...params),
		c.env.DB.prepare(`SELECT estado, count(*) AS n FROM solicitudes WHERE ${search} GROUP BY estado`).bind(...params.slice(0, search === '1' ? 0 : 1)),
	]);
	const conteos = Object.fromEntries(STATES.map((s) => [s, 0])) as Record<State, number>;
	for (const {estado, n} of counts!.results as {estado: State; n: number}[]) conteos[estado] = n;
	const chosen = c.req.query('estado') as State;
	const total = state === '1' ? Object.values(conteos).reduce((a, b) => a + b, 0) : conteos[chosen];
	return c.json({items: rows!.results as RequestSummary[], pagina: page, por_pagina: PER_PAGE, total, conteos} satisfies RequestList);
});

export async function requestsCsv(c: C): Promise<Response> {
	const {search, state, params} = conditions(c);
	const {results} = await c.env.DB.prepare(`SELECT ${REQUEST_COLUMNS} FROM solicitudes WHERE ${search} AND ${state} ORDER BY creada_en DESC, id`)
		.bind(...params)
		.all<RequestRow>();
	const local = new Intl.DateTimeFormat('sv-SE', {timeZone: 'America/Santo_Domingo', dateStyle: 'short', timeStyle: 'short'});
	return csvFile('solicitudes-gic.csv', [
		['Recibida', 'Estado', 'Nombre', 'Apellido', 'Código de país', 'WhatsApp', 'Correo', 'Tipo de evento', 'Fecha del evento', 'Hora', 'Lugar', 'Invitados', 'Presupuesto', 'Mensaje', 'Idioma', 'Aviso por correo'],
		...results.map((r) => [
			local.format(new Date(r.creada_en)),
			r.borrada_en ? `${r.estado} (datos borrados)` : r.estado,
			r.nombre,
			r.apellido,
			// Without its "+": a cell that starts with it would need the apostrophe.
			r.pre_celular?.replace('+', '') ?? null,
			r.celular,
			r.correo,
			eventLabel(r.tipo_evento),
			r.fecha,
			r.hora,
			r.lugar,
			String(r.invitados),
			requestBudget(r),
			r.mensaje,
			r.idioma,
			r.aviso,
		]),
	]);
}

requests.get('/:id', async (c) => {
	const row = await find(c);
	return row ? c.json(await detail(c, row.id)) : notFound(c);
});

requests.patch('/:id', async (c) => {
	const row = await find(c);
	if (!row) return notFound(c);
	const {estado} = await readBody(c, z.strictObject({estado: z.enum(STATES)}));
	if (estado !== row.estado) {
		await c.env.DB.batch([
			c.env.DB.prepare('UPDATE solicitudes SET estado = ?2 WHERE id = ?1').bind(row.id, estado),
			logEntry(c.env.DB, c.get('correo'), 'solicitud.estado', row.id, `${row.estado} → ${estado}`),
		]);
	}
	return c.json(await detail(c, row.id));
});

const noteSchema = z.strictObject({
	texto: z.string().transform(multiLine).pipe(z.string().min(1, 'La nota no puede quedar vacía.').max(2000, 'La nota no puede pasar de 2,000 letras.')),
});
requests.post('/:id/notas', async (c) => {
	const row = await find(c);
	if (!row) return notFound(c);
	const {texto} = await readBody(c, noteSchema);
	if (row.borrada_en) throw new Invalid('No se pueden agregar notas: los datos de esta persona se borraron.', 409);
	await c.env.DB.batch([
		c.env.DB.prepare('INSERT INTO notas (solicitud_id, texto, autor) VALUES (?1, ?2, ?3)').bind(row.id, texto, c.get('correo')),
		logEntry(c.env.DB, c.get('correo'), 'solicitud.nota', row.id),
	]);
	return c.json(await detail(c, row.id), 201);
});

requests.post('/:id/aviso', async (c) => {
	const row = await find(c);
	if (!row) return notFound(c);
	if (row.borrada_en) throw new Invalid('No hay nada que avisar: los datos de esta persona se borraron.', 409);
	if (row.aviso === 'enviado') throw new Invalid('El aviso ya se había enviado.', 409);
	const result = await sendNotice(c.env, row.id);
	await logEntry(c.env.DB, c.get('correo'), 'solicitud.aviso', row.id, result.ok ? 'enviado' : 'error').run();
	return result.ok ? c.json(await detail(c, row.id)) : fail(c, 502, 'aviso', result.reason);
});

requests.delete('/:id/datos', async (c) => {
	const row = await find(c);
	if (!row) return notFound(c);
	await c.env.DB.batch(eraseData(c.env.DB, 'id = ?1', [row.id], c.get('correo')));
	return c.json(await detail(c, row.id));
});
