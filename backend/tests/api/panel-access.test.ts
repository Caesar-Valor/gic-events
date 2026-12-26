import {describe, expect, it, vi} from 'vitest';
import {ADMIN, EDITOR, JPEG, PANEL, call, env, rows, send, complete, snapshot, token, type TokenOptions} from './helpers';

const ID = 'a'.repeat(32);
/** Every route of the API, and the page. */
const ROUTES: [string, string, unknown?][] = [
	['GET', '/'],
	['GET', '/galeria'],
	['GET', '/assets/index.js'],
	['GET', '/api/yo'],
	['GET', '/api/solicitudes'],
	['GET', '/api/solicitudes.csv'],
	['GET', `/api/solicitudes/${ID}`],
	['PATCH', `/api/solicitudes/${ID}`, {estado: 'cerrada'}],
	['POST', `/api/solicitudes/${ID}/notas`, {texto: 'x'}],
	['POST', `/api/solicitudes/${ID}/aviso`, {}],
	['DELETE', `/api/solicitudes/${ID}/datos`, {}],
	['GET', '/api/galeria'],
	['POST', '/api/galeria', {tipo: 'video', categoria: 'bodas', enlace: 'https://youtu.be/abcdefghijk'}],
	['PATCH', `/api/galeria/${ID}`, {visible: false}],
	['DELETE', `/api/galeria/${ID}`, {}],
	['PUT', '/api/galeria/orden', {ids: [ID]}],
	['POST', '/api/galeria/archivos', JPEG],
	['GET', '/api/ajustes'],
	['PUT', '/api/ajustes', {correo_destino: null, meses_conservacion: 6}],
	['POST', '/api/ajustes/prueba', {}],
	['GET', `/media/galeria/${ID}.webp`],
];
const ADMIN_ONLY = ROUTES.filter(([, path]) => /solicitudes|ajustes/.test(path));
/** One request and one photo with the ids above. */
const seed = () =>
	env.DB.batch([
		env.DB.prepare(
			`INSERT INTO solicitudes (id, envio, idioma, nombre, apellido, pre_celular, celular, correo, tipo_evento, invitados, moneda, presupuesto, mensaje)
			 VALUES (?1, 'e', 'es', 'Ana', 'Pérez', '+1', '8095551234', 'ana@correo.com', 'boda', 1, 'DOP', '0-500000', 'x')`,
		).bind(ID),
		env.DB.prepare(
			`INSERT INTO galeria (id, tipo, categoria, youtube_id, titulo_es, titulo_en, alt_es, alt_en, orden, creado_por) VALUES (?1, 'video', 'bodas', 'abcdefghijk', 'a', 'a', 'a', 'a', 0, 'x')`,
		).bind(ID),
	]);

describe('entry', () => {
	const bad: [string, TokenOptions][] = [
		['expired', {expires: -60}],
		['of another application (AUD)', {aud: 'otra-aud'}],
		['of another team', {issuer: 'https://otro.cloudflareaccess.com'}],
		['signed with another key', {otherKey: true}],
		['without e-mail', {noEmail: true}],
	];
	it.each(ROUTES)('%s %s: 403 without a valid entry, and nothing changes', async (method, path, body) => {
		await seed();
		const before = await snapshot();
		expect((await call(path, {method, body, as: null})).status).toBe(403);
		for (const [name, options] of bad) expect((await call(path, {method, body, jwt: await token(ADMIN, options)})).status, name).toBe(403);
		for (const missing of [{TEAM_DOMAIN: ''}, {POLICY_AUD: ''}, {TEAM_DOMAIN: undefined, POLICY_AUD: undefined}]) expect((await call(path, {method, body, env: missing})).status).toBe(403);
		expect(await snapshot()).toBe(before);
	});
	it('403 with a token without signature (alg none)', async () => {
		const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/=+$/, '');
		const jwt = `${b64({alg: 'none'})}.${b64({email: ADMIN, iss: env.TEAM_DOMAIN, aud: env.POLICY_AUD, exp: 9e9})}.`;
		expect((await call('/api/yo', {jwt})).status).toBe(403);
	});
	it("403 if Cloudflare's keys cannot be read", async () => {
		vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('no network'));
		expect((await call('/api/yo', {env: {TEAM_DOMAIN: 'https://caido.cloudflareaccess.com'}})).status).toBe(403);
	});
	it('with a valid entry it opens, and the e-mail does not tell capitals apart', async () => {
		expect(await (await call('/api/yo', {as: 'Admin@Prueba.local'})).json()).toEqual({correo: ADMIN, rol: 'admin'});
		expect((await call('/')).status).toBe(200);
	});
	it('an e-mail that Access lets in but is not in the table, or was removed, gets 403 in the whole API', async () => {
		await env.DB.prepare('UPDATE usuarios SET activo = 0 WHERE correo = ?').bind(EDITOR).run();
		for (const as of ['nadie@prueba.local', EDITOR]) for (const [method, path, body] of ROUTES.filter(([, p]) => /^\/(api|media)/.test(p))) expect((await call(path, {method, body, as})).status, `${as} ${path}`).toBe(403);
	});
});

describe('local mode', () => {
	const local = {ENTORNO: 'local', CORREO_LOCAL: ADMIN};
	it.each(['http://localhost:8791', 'http://192.168.1.25:8791'])('enters without a token at %s', async (origin) => {
		expect((await call('/api/yo', {as: null, env: local, origin})).status).toBe(200);
	});
	it.each([PANEL, 'https://192.168.1.25.ejemplo.com', 'https://localhost.ejemplo.com'])('does not work on the internet: %s', async (origin) => {
		expect((await call('/api/yo', {as: null, env: local, origin})).status).toBe(403);
	});
	it('without CORREO_LOCAL nobody enters', async () => {
		expect((await call('/api/yo', {as: null, env: {ENTORNO: 'local'}, origin: 'http://localhost:8791'})).status).toBe(403);
	});
});

describe('`contenido`', () => {
	it.each(ADMIN_ONLY)('%s %s: answers like a route that does not exist', async (method, path, body) => {
		await seed();
		const before = await snapshot();
		const res = await call(path, {method, body, as: EDITOR});
		const missing = await call('/api/no-existe', {method, body, as: EDITOR});
		expect(res.status).toBe(404);
		expect(await res.text()).toBe(await missing.text());
		expect(await snapshot()).toBe(before);
	});
	it('can manage the gallery', async () => {
		await seed();
		expect((await call('/api/galeria', {as: EDITOR})).status).toBe(200);
		expect((await call(`/api/galeria/${ID}`, {method: 'PATCH', body: {visible: false}, as: EDITOR})).status).toBe(200);
		expect(await rows('SELECT autor, accion, objeto_id, detalle FROM registro')).toEqual([{autor: EDITOR, accion: 'galeria.cambiar', objeto_id: ID, detalle: 'visible'}]);
	});
});

describe('calls that write', () => {
	const bad: [string, Record<string, string | null>, number][] = [
		['without Origin', {Origin: null}, 403],
		['with another Origin', {Origin: 'https://malo.ejemplo.com'}, 403],
		['without X-Panel', {'X-Panel': null}, 403],
		['as plain text', {'Content-Type': 'text/plain'}, 415],
		['as a form', {'Content-Type': 'application/x-www-form-urlencoded'}, 415],
	];
	const writes = ROUTES.filter(([m]) => m !== 'GET');
	it.each(bad)('%s: rejected and nothing changes', async (_n, headers, status) => {
		await seed();
		const before = await snapshot();
		for (const [method, path, body] of writes) {
			if (path.endsWith('/archivos') && status === 415) continue; // the only one that does not send JSON
			expect((await call(path, {method, body, headers})).status, path).toBe(status);
		}
		expect(await snapshot()).toBe(before);
	});
});

describe('headers and errors', () => {
	it.each(['/', '/galeria', '/api/yo', '/api/nada', '/api/solicitudes'])('%s carries the security headers', async (path) => {
		for (const as of [ADMIN, EDITOR, null]) {
			const r = await call(path, {as});
			const csp = r.headers.get('Content-Security-Policy') ?? '';
			expect(csp).toContain("default-src 'none'");
			expect(csp).toContain("frame-ancestors 'none'");
			expect(csp).not.toContain('unsafe');
			expect(r.headers.get('X-Content-Type-Options')).toBe('nosniff');
			expect(r.headers.get('Referrer-Policy')).toBe('same-origin');
		}
	});
	it('a database failure shows no SQL', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const DB = {
			prepare: () => {
				throw new Error('D1_ERROR: near SELECT at /server/index.ts');
			},
		} as unknown as D1Database;
		const r = await call('/api/yo', {env: {DB}});
		expect(r.status).toBe(500);
		expect(r.headers.get('Content-Security-Policy')).toBeTruthy();
		expect(await r.text()).not.toMatch(/D1|SELECT|index\.ts/);
	});
	it('nothing written to the logs carries personal data', async () => {
		const lines: unknown[] = [];
		for (const level of ['log', 'warn', 'error', 'info'] as const) vi.spyOn(console, level).mockImplementation((...a) => void lines.push(a));
		await send(complete());
		await send(complete({correo: 'mal'}));
		await call('/api/solicitudes?q=ana');
		await call('/api/yo', {jwt: await token(ADMIN, {expires: -60})});
		expect(JSON.stringify(lines)).not.toMatch(/ana|Pérez|8095551234|boda sencilla|prueba\.local/i);
	});
});
