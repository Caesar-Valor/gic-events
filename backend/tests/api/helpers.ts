import {applyD1Migrations, createExecutionContext, createScheduledController, waitOnExecutionContext} from 'cloudflare:test';
import {env as workerEnv} from 'cloudflare:workers';
import {SignJWT, exportJWK, generateKeyPair} from 'jose';
import {vi} from 'vitest';
import panel from '../../panel/server/index';
import type {PanelEnv} from '../../panel/server/environment';
import site, {type SiteEnv} from '../../site/index';

type TestEnv = PanelEnv & SiteEnv & {MIGRATIONS: Parameters<typeof applyD1Migrations>[1]};
export const env = workerEnv as unknown as TestEnv;
export const SITE = 'https://gic-web.prueba.workers.dev';
export const PANEL = 'https://gic-panel.prueba.workers.dev';
export const ADMIN = 'admin@prueba.local';
export const EDITOR = 'contenido@prueba.local';
export const DESTINATION = 'avisos-gic@prueba.local';

/* ---------- The outside world: Access, Turnstile and Resend ---------- */
const good = await generateKeyPair('RS256');
const foreign = await generateKeyPair('RS256');
const publicJwk = {...(await exportJWK(good.publicKey)), kid: 'llave-1', alg: 'RS256', use: 'sig'};

export interface SentEmail {
	key: string;
	from: string;
	to: string[];
	reply_to?: string;
	subject: string;
	text: string;
	html: string;
}
/** What the outside services answer. Each test starts with everything working. */
export const world = {
	turnstile: {success: true, action: 'solicitud', hostname: new URL(SITE).hostname} as object,
	turnstileCalls: [] as Record<string, string>[],
	/** Status and body of Resend, or 'down'. */
	resend: {status: 200, body: {id: 'correo-1'}} as {status: number; body: object} | 'down',
	/** E-mails Resend accepted. */
	emails: [] as SentEmail[],
	attempts: 0,
};
export function resetWorld() {
	world.turnstile = {success: true, action: 'solicitud', hostname: new URL(SITE).hostname};
	world.turnstileCalls = [];
	world.resend = {status: 200, body: {id: 'correo-1'}};
	world.emails = [];
	world.attempts = 0;
	vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
		const url = input instanceof Request ? input.url : String(input);
		if (url === `${env.TEAM_DOMAIN}/cdn-cgi/access/certs`) return Response.json({keys: [publicJwk]});
		if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
			world.turnstileCalls.push(JSON.parse(String(init?.body)));
			return Response.json(world.turnstile);
		}
		if (url === 'https://api.resend.com/emails') {
			world.attempts++;
			if (world.resend === 'down') throw new TypeError('network');
			const key = new Headers(init?.headers).get('Idempotency-Key') ?? '';
			const email = {key, ...(JSON.parse(String(init?.body)) as Omit<SentEmail, 'key'>)};
			if (world.resend.status >= 300) return Response.json(world.resend.body, {status: world.resend.status});
			// Like Resend: the same key and content is not sent again; the same key with other content is an error.
			const before = world.emails.find((e) => e.key === key);
			if (before && JSON.stringify(before) !== JSON.stringify(email)) return Response.json({name: 'invalid_idempotent_request'}, {status: 409});
			if (!before) world.emails.push(email);
			return Response.json(world.resend.body);
		}
		throw new Error(`Unexpected call: ${url}`);
	});
}

/* ---------- Site ---------- */
export const UUID = '7d4c1f3a-9f0e-4b61-8a55-0c2f6c1b9e10';
/** What the form sends. */
export const complete = (changes: Record<string, unknown> = {}) => ({
	envio: crypto.randomUUID(),
	idioma: 'es',
	nombre: 'Ana',
	apellido: 'Pérez',
	pre_celular: '+1',
	celular: '(809) 555-1234',
	correo: 'ana@correo.com',
	tipo_evento: 'boda',
	lugar: 'Jardín Botánico',
	fecha: '2030-06-12',
	hora: '16:30',
	invitados: '120',
	moneda: 'DOP',
	presupuesto: '500000-1000000',
	mensaje: 'Hola,\r\nqueremos una boda sencilla.',
	sitio_web: '',
	'cf-turnstile-response': 'token',
	...changes,
});

export async function callSite(path: string, init: RequestInit = {}, changes: Partial<SiteEnv> = {}): Promise<Response> {
	const ctx = createExecutionContext();
	const res = await site.fetch(new Request(SITE + path, init), {...env, ...changes}, ctx);
	await waitOnExecutionContext(ctx);
	return res;
}
export const send = (body: unknown, headers: Record<string, string | null> = {}, changes?: Partial<SiteEnv>) => {
	const h = new Headers({'Content-Type': 'application/json', Origin: SITE, 'CF-Connecting-IP': '203.0.113.7'});
	for (const [k, v] of Object.entries(headers)) v === null ? h.delete(k) : h.set(k, v);
	return callSite('/api/solicitudes', {method: 'POST', headers: h, body: typeof body === 'string' ? body : JSON.stringify(body)}, changes);
};
export const runCron = async (time: Date) => site.scheduled(createScheduledController({scheduledTime: time, cron: '*/15 * * * *'}), env);

/* ---------- Panel ---------- */
export interface TokenOptions {
	aud?: string;
	issuer?: string;
	expires?: number;
	otherKey?: boolean;
	noEmail?: boolean;
}
export function token(email: string, o: TokenOptions = {}): Promise<string> {
	const now = Math.floor(Date.now() / 1000);
	return new SignJWT(o.noEmail ? {} : {email})
		.setProtectedHeader({alg: 'RS256', kid: 'llave-1'})
		.setIssuer(o.issuer ?? (env.TEAM_DOMAIN as string))
		.setAudience(o.aud ?? (env.POLICY_AUD as string))
		.setIssuedAt(now - 7200)
		.setExpirationTime(now + (o.expires ?? 3600))
		.sign(o.otherKey ? foreign.privateKey : good.privateKey);
}

interface Call {
	as?: string | null;
	jwt?: string;
	method?: string;
	body?: unknown;
	headers?: Record<string, string | null>;
	env?: Partial<PanelEnv>;
	origin?: string;
}
/** Calls the panel's Worker. By default the admin enters with a valid token. */
export async function call(path: string, p: Call = {}): Promise<Response> {
	const headers = new Headers();
	const jwt = p.jwt ?? (p.as === null ? null : await token(p.as ?? ADMIN));
	if (jwt) headers.set('Cf-Access-Jwt-Assertion', jwt);
	const method = p.method ?? (p.body === undefined ? 'GET' : 'POST');
	const origin = p.origin ?? PANEL;
	const binary = p.body instanceof Uint8Array;
	if (method !== 'GET') {
		headers.set('Origin', origin);
		headers.set('Content-Type', binary ? 'application/octet-stream' : 'application/json');
		headers.set('X-Panel', '1');
	}
	for (const [k, v] of Object.entries(p.headers ?? {})) v === null ? headers.delete(k) : headers.set(k, v);
	const body = method === 'GET' ? undefined : binary ? (p.body as Uint8Array<ArrayBuffer>) : JSON.stringify(p.body ?? {});
	return panel.fetch(new Request(origin + path, {method, headers, body}), {...env, ...p.env});
}

/** Everything in the database and in R2, to check that nothing changed. */
export async function snapshot(): Promise<string> {
	const tables = ['usuarios', 'ajustes', 'solicitudes', 'notas', 'galeria', 'registro'];
	const r = await env.DB.batch(tables.map((t) => env.DB.prepare(`SELECT * FROM ${t}`)));
	const files = (await env.MEDIA.list()).objects.map((o) => o.key);
	return JSON.stringify([...r.map((x) => x.results), files]);
}
export const rows = async <T = Record<string, unknown>>(sql: string, ...params: unknown[]) => (await env.DB.prepare(sql).bind(...params).all<T>()).results;

/* ---------- Test photos: only the first bytes matter ---------- */
const join = (...parts: Uint8Array[]) => {
	const all = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
	let i = 0;
	for (const p of parts) all.set(p, (i += p.length) - p.length);
	return all;
};
const filler = (n: number) => new Uint8Array(n).fill(7);
export const JPEG = join(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), filler(2000));
export const PNG = join(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), filler(2000));
export const WEBP = join(new TextEncoder().encode('RIFF'), new Uint8Array([0, 0, 0, 0]), new TextEncoder().encode('WEBPVP8 '), filler(2000));
export const ofSize = (n: number) => join(JPEG.slice(0, 4), filler(n - 4));

export async function upload(bytes: Uint8Array = WEBP, as = ADMIN): Promise<string> {
	const r = await call('/api/galeria/archivos', {body: bytes, as});
	if (r.status !== 201) throw new Error(`upload answered ${r.status}`);
	return (await r.json<{archivo: string}>()).archivo;
}
