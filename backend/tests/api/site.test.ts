import {describe, expect, it, vi} from 'vitest';
import {DESTINATION, PANEL, SITE, callSite, complete, env, rows, runCron, send, world} from './helpers';

type Row = Record<string, string | number | null>;
const requests = () => rows<Row>('SELECT * FROM solicitudes ORDER BY creada_en, rowid');
const body = (r: Response) => r.json<{ok?: boolean; error?: {codigo: string; campos?: string[]}}>();

describe('a request', () => {
	it('complete: is stored with clean data and the notice goes out', async () => {
		const res = await send(complete());
		expect(res.status).toBe(201);
		expect(await body(res)).toEqual({ok: true});
		const [r] = await requests();
		expect(r).toMatchObject({idioma: 'es', nombre: 'Ana', apellido: 'Pérez', pre_celular: '+1', celular: '8095551234', correo: 'ana@correo.com', tipo_evento: 'boda', lugar: 'Jardín Botánico', fecha: '2030-06-12', hora: '16:30', invitados: 120, moneda: 'DOP', presupuesto: '500000-1000000', mensaje: 'Hola,\nqueremos una boda sencilla.', estado: 'nueva', aviso: 'enviado', aviso_intentos: 1, aviso_error: null});

		const [email] = world.emails;
		expect(world.emails).toHaveLength(1);
		expect(email).toMatchObject({key: r!.id, to: [DESTINATION], reply_to: 'ana@correo.com', from: 'GIC Events <avisos@prueba.local>'});
		expect(email!.subject).toBe('Nueva solicitud: Boda · 12 jun 2030 · Ana P.');
		for (const text of [email!.text, email!.html]) {
			for (const part of ['Ana Pérez', '+1 8095551234', 'ana@correo.com', 'Boda', '12 de junio de 2030', 'Jardín Botánico', '120', '500,000 - 1,000,000 DOP', 'queremos una boda sencilla.', `${PANEL}/solicitudes/${r!.id}`, 'https://wa.me/18095551234']) expect(text).toContain(part);
		}
	});

	it('without date, time or venue: they are stored as NULL', async () => {
		expect((await send(complete({fecha: '', hora: '', lugar: '  '}))).status).toBe(201);
		const [r] = await requests();
		expect([r!.fecha, r!.hora, r!.lugar]).toEqual([null, null, null]);
		expect(world.emails[0]!.subject).toBe('Nueva solicitud: Boda · sin fecha · Ana P.');
	});

	it('the same submission twice: one row, one e-mail, and both answer 201', async () => {
		const same = complete();
		expect((await send(same)).status).toBe(201);
		expect((await send(same)).status).toBe(201);
		expect(await requests()).toHaveLength(1);
		expect(world.attempts).toBe(1);
	});

	it('line breaks in the name do not reach the subject, and HTML in the data is escaped in the e-mail', async () => {
		await send(complete({nombre: 'Ana\r\nBcc: otro@correo.com', mensaje: '<img src=x onerror=alert(1)>'}));
		expect(world.emails[0]!.subject).not.toMatch(/[\r\n]/);
		expect(world.emails[0]!.html).not.toContain('<img');
		expect(world.emails[0]!.html).toContain('&lt;img');
	});

	it('the hidden trap filled: looks fine, but nothing is stored or sent', async () => {
		const res = await send(complete({sitio_web: 'https://spam.example'}));
		expect(res.status).toBe(201);
		expect(await body(res)).toEqual({ok: true});
		expect(await requests()).toHaveLength(0);
		expect(world.turnstileCalls).toHaveLength(0);
		expect(world.attempts).toBe(0);
	});
});

describe('rejected', () => {
	const bad: [string, Record<string, unknown>, string][] = [
		['a budget of the other currency', {moneda: 'USD'}, 'presupuesto'],
		['an unknown event type', {tipo_evento: 'concierto'}, 'tipo_evento'],
		['a bad e-mail', {correo: 'ana@correo'}, 'correo'],
		['a short phone', {celular: '12345'}, 'celular'],
		['letters in the phone', {celular: '809555123a'}, 'celular'],
		['zero guests', {invitados: '0'}, 'invitados'],
		['too many guests', {invitados: '5001'}, 'invitados'],
		['a past date', {fecha: '2020-01-01'}, 'fecha'],
		['a date that does not exist', {fecha: '2030-02-31'}, 'fecha'],
		['an impossible time', {hora: '25:00'}, 'hora'],
		['a blank name', {nombre: '   '}, 'nombre'],
		['a message that is too long', {mensaje: 'a'.repeat(2001)}, 'mensaje'],
		['no submission id', {envio: ''}, 'envio'],
		['another language', {idioma: 'fr'}, 'idioma'],
	];
	it.each(bad)('%s: 400 with the name of the field and not its value', async (_n, change, field) => {
		const res = await send(complete(change));
		expect(res.status).toBe(400);
		expect((await res.clone().json<{error: {campos: string[]}}>()).error.campos).toEqual([field]);
		const value = String(Object.values(change)[0]);
		if (value.trim().length > 3) expect(await res.text()).not.toContain(value);
		expect(await requests()).toHaveLength(0);
	});

	it.each([
		['another origin', {Origin: 'https://otra.example'}, 403],
		['no origin', {Origin: null}, 403],
		['plain text', {'Content-Type': 'text/plain'}, 415],
	])('%s', async (_n, headers, status) => {
		expect((await send(complete(), headers)).status).toBe(status);
		expect(await requests()).toHaveLength(0);
	});
	it('something that is not JSON: 400', async () => expect((await send('{"nombre": "Ana')).status).toBe(400));
	it('more than 32 KB: 413', async () => expect((await send(complete({relleno: 'a'.repeat(33 * 1024)}))).status).toBe(413));

	it.each([
		['false', {success: false}],
		['of another action', {success: true, action: 'otra', hostname: new URL(SITE).hostname}],
		['of another site', {success: true, action: 'solicitud', hostname: 'otra.example'}],
		['of the test keys', {success: true, hostname: 'example.com'}],
	])('a Turnstile check %s: 403 and nothing stored', async (_n, answer) => {
		world.turnstile = answer;
		expect((await send(complete())).status).toBe(403);
		expect(await requests()).toHaveLength(0);
	});
	it('without a Turnstile token: 403 without asking Cloudflare', async () => {
		expect((await send(complete({'cf-turnstile-response': ''}))).status).toBe(403);
		expect(world.turnstileCalls).toHaveLength(0);
	});
	it.each([{TURNSTILE_SECRET: ''}, {TURNSTILE_SECRET: '1x0000000000000000000000000000000AA'}, {CLAVE_HUELLA: ''}])('if the configuration is missing or is a test one, nothing is stored: %j', async (change) => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		const res = await send(complete(), {}, change);
		expect(res.status).toBe(500);
		expect(await res.text()).not.toMatch(/TURNSTILE|HUELLA/);
		expect(await requests()).toHaveLength(0);
		expect(JSON.stringify(error.mock.calls)).not.toContain('ana@correo.com');
	});

	it('the sixth submission of the same connection in an hour: 429. Another connection can still send', async () => {
		for (let i = 0; i < 5; i++) expect((await send(complete())).status).toBe(201);
		expect((await send(complete())).status).toBe(429);
		expect(await requests()).toHaveLength(5);
		expect((await send(complete(), {'CF-Connecting-IP': '203.0.113.8'})).status).toBe(201);
		expect(JSON.stringify(await rows('SELECT * FROM limites'))).not.toContain('203.0.113');
	});
});

describe('the notice', () => {
	it('with the mail down the request is stored; the scheduled task sends it later, once', async () => {
		world.resend = 'down';
		expect((await send(complete())).status).toBe(201);
		let [r] = await requests();
		expect(r).toMatchObject({aviso: 'error', aviso_error: 'Resend no respondió.', aviso_intentos: 1});

		world.resend = {status: 200, body: {id: 'x'}};
		await runCron(new Date(Date.now() + 15 * 60_000));
		[r] = await requests();
		expect(r).toMatchObject({aviso: 'enviado', aviso_error: null, aviso_intentos: 2});
		await runCron(new Date(Date.now() + 30 * 60_000));
		expect(world.emails).toHaveLength(1);
		expect(world.attempts).toBe(2);
	});

	it('the stored reason has no personal data', async () => {
		world.resend = {status: 403, body: {name: 'validation_error', message: 'You can only send to ana@correo.com'}};
		await send(complete());
		expect((await requests())[0]!.aviso_error).toBe('Resend no entrega a ese correo mientras no haya un dominio verificado (403 validation_error).');
	});

	it('without an address in the settings it says so', async () => {
		await env.DB.exec('DELETE FROM ajustes');
		await send(complete());
		expect((await requests())[0]).toMatchObject({aviso: 'error', aviso_error: expect.stringContaining('Ajustes')});
		expect(world.attempts).toBe(0);
	});

	it('the scheduled task leaves alone the ones older than 24 hours, and tries 10 per run', async () => {
		world.resend = 'down';
		await send(complete());
		const add = (n: number, age: string) =>
			env.DB.prepare(
				`INSERT INTO solicitudes (id, creada_en, idioma, nombre, apellido, pre_celular, celular, correo, tipo_evento, invitados, moneda, presupuesto, mensaje)
				 VALUES (?1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', ?2), 'es', 'A', 'B', '+1', '8095551234', 'a@b.co', 'boda', 1, 'DOP', '0-500000', 'x')`,
			).bind(String(n).padStart(32, '0'), age);
		await env.DB.batch([add(1, '-25 hours'), ...Array.from({length: 12}, (_, i) => add(i + 2, '-1 hours'))]);
		world.resend = {status: 200, body: {}};
		world.attempts = 0;
		await runCron(new Date());
		expect(world.attempts).toBe(10);
		await runCron(new Date());
		expect(world.attempts).toBe(13);
		expect((await rows("SELECT id FROM solicitudes WHERE aviso = 'pendiente'")).map((r) => r.id)).toEqual(['1'.padStart(32, '0')]);
	});
});

describe('the scheduled cleaning', () => {
	const old = (id: string, months: number) =>
		env.DB.prepare(
			`INSERT INTO solicitudes (id, envio, creada_en, idioma, nombre, apellido, pre_celular, celular, correo, tipo_evento, lugar, invitados, moneda, presupuesto, mensaje, aviso)
			 VALUES (?1, ?1, strftime('%Y-%m-%dT%H:%M:%SZ', '2027-03-01T08:00:00Z', ?2), 'es', 'Rosa', 'Vieja', '+1', '8095550000', 'rosa@correo.com', 'boda', 'Casa', 1, 'DOP', '0-500000', 'secreto', 'enviado')`,
		).bind(id.repeat(32), `-${months} months`);
	const CLEANING = new Date('2027-03-01T08:00:00Z');

	it('erases the counters of more than a day', async () => {
		await env.DB.exec("INSERT INTO limites (huella, hora) VALUES ('a', '2027-02-27T10'), ('b', '2027-03-01T07')");
		await runCron(new Date('2027-03-01T10:15:00Z'));
		expect(await rows('SELECT huella FROM limites')).toEqual([{huella: 'b'}]);
	});
	it('with no limit set, erases nobody', async () => {
		await env.DB.batch([old('a', 40)]);
		await runCron(CLEANING);
		expect((await rows('SELECT nombre FROM solicitudes'))[0]!.nombre).toBe('Rosa');
	});
	it('with a limit, once a day erases the older ones like the button', async () => {
		await env.DB.batch([old('a', 13), old('b', 11), env.DB.prepare("INSERT INTO ajustes (clave, valor) VALUES ('meses_conservacion', '12')"), env.DB.prepare("INSERT INTO notas (solicitud_id, texto, autor) VALUES (?1, 'nota', 'x')").bind('a'.repeat(32))]);
		await runCron(new Date('2027-03-01T07:45:00Z'));
		expect(await rows('SELECT id FROM solicitudes WHERE borrada_en IS NOT NULL')).toHaveLength(0);
		await runCron(CLEANING);
		const after = await rows('SELECT * FROM solicitudes ORDER BY id');
		expect(after.map((r) => r.nombre)).toEqual([null, 'Rosa']);
		expect(JSON.stringify(after[0])).not.toMatch(/Rosa|Vieja|8095550000|rosa@|Casa|secreto/);
		expect(await rows('SELECT * FROM notas')).toHaveLength(0);
		expect(await rows('SELECT autor, accion, objeto_id FROM registro')).toEqual([{autor: 'sistema', accion: 'solicitud.borrar_datos', objeto_id: 'a'.repeat(32)}]);
	});
});

describe('the form without JavaScript', () => {
	const post = (data: Record<string, string>) => callSite('/api/solicitudes', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded', Origin: SITE}, body: new URLSearchParams(data)});
	const plain = (changes: Record<string, string>) => {
		const {envio: _e, 'cf-turnstile-response': _t, ...rest} = complete();
		return {...(rest as Record<string, string>), ...changes};
	};
	it('answers a page with WhatsApp already written, escapes everything and stores nothing', async () => {
		const res = await post(plain({nombre: '"><script>alert(1)</script>', tipo_evento: 'constructor', moneda: '__proto__'}));
		const html = await res.text();
		expect(res.headers.get('Content-Type')).toContain('text/html');
		expect(res.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
		expect(html).toContain('<html lang="es">');
		expect(html).toContain('No pudimos enviar tu solicitud.');
		expect(html).not.toContain('<script');
		const link = /<a href="([^"]+)"/.exec(html)![1]!;
		const text = new URL(link).searchParams.get('text')!;
		expect(link).toMatch(/^https:\/\/wa\.me\/18295624787\?text=/);
		expect(text).toContain('*Nombre:* "><script>alert(1)</script> Pérez');
		expect(text).not.toContain('Tipo de evento');
		expect(await requests()).toHaveLength(0);
	});
	it('in English when the form is in English', async () => {
		const html = await (await post(plain({idioma: 'en'}))).text();
		expect(html).toContain('<html lang="en">');
		expect(html).toContain('We could not send your request.');
		expect(decodeURIComponent(html)).toContain('*Event type:* Wedding');
	});
});

describe('nothing reads requests from outside', () => {
	it.each(['/api/solicitudes', '/api/solicitudes/1', '/api/solicitudes.csv', '/api/ajustes', '/api/yo', '/api/nada'])('GET %s: 404', async (path) => {
		await send(complete());
		const res = await callSite(path);
		expect(res.status).toBe(404);
		expect(await res.text()).not.toContain('Ana');
		expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
		expect(res.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
	});
});
