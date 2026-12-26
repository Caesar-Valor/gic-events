/* Settings: who receives the notices and for how long requests are kept. Only for `admin` (checked in index.ts). */
import {Hono} from 'hono';
import {z} from 'zod';
import {EMAIL, LIMITS} from '../../../src/lib/request-options';
import {readSetting, sendEmail} from '../../shared/notice';
import type {Settings} from '../../shared/panel-types';
import {logEntry} from '../../shared/requests';
import type {App} from './environment';
import {Invalid, fail, readBody} from './http';

const MONTHS = 'Los meses tienen que ser un número entero de 6 a 120.';
const schema = z.strictObject({
	correo_destino: z.string().trim().toLowerCase().max(LIMITS.email, 'El correo es demasiado largo.').regex(EMAIL, 'Escribe un correo válido.').nullable(),
	meses_conservacion: z.int(MONTHS).min(6, MONTHS).max(120, MONTHS).nullable(),
});

const read = async (db: D1Database): Promise<Settings> => {
	const [email, months] = await Promise.all([readSetting(db, 'correo_destino'), readSetting(db, 'meses_conservacion')]);
	return {correo_destino: email, meses_conservacion: months === null ? null : Number(months)};
};

export const settings = new Hono<App>();

settings.get('/', async (c) => c.json(await read(c.env.DB)));

settings.put('/', async (c) => {
	const body = await readBody(c, schema);
	const before = await read(c.env.DB);
	const changed = (Object.keys(body) as (keyof Settings)[]).filter((k) => body[k] !== before[k]);
	if (changed.length) {
		await c.env.DB.batch([
			...changed.map((k) =>
				body[k] === null
					? c.env.DB.prepare('DELETE FROM ajustes WHERE clave = ?1').bind(k)
					: c.env.DB.prepare('INSERT INTO ajustes (clave, valor) VALUES (?1, ?2) ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor').bind(k, String(body[k])),
			),
			...changed.map((k) => logEntry(c.env.DB, c.get('correo'), 'ajustes.cambiar', null, k === 'meses_conservacion' ? `${k}: ${body[k] ?? 'sin límite'}` : k)),
		]);
	}
	return c.json(await read(c.env.DB));
});

settings.post('/prueba', async (c) => {
	const to = await readSetting(c.env.DB, 'correo_destino');
	if (!to) throw new Invalid('Escribe y guarda primero el correo que recibe los avisos.');
	const text = 'Este es un correo de prueba del panel de GIC Events. Si lo recibiste, los avisos de solicitudes llegarán aquí.';
	const result = await sendEmail(c.env, {to, subject: 'Correo de prueba · Panel de GIC Events', text, html: `<!doctype html><html lang="es"><body><p>${text}</p></body></html>`, key: `prueba/${crypto.randomUUID()}`});
	await logEntry(c.env.DB, c.get('correo'), 'ajustes.prueba', null, result.ok ? 'enviado' : 'error').run();
	return result.ok ? c.json({ok: true}) : fail(c, 502, 'correo', result.reason);
});
