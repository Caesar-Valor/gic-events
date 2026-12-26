/* Worker gic-web: receives requests and serves the gallery and its files. The pages are static files that never reach this code.
   No route here reads requests. */
import {Hono, type Context} from 'hono';
import {bodyLimit} from 'hono/body-limit';
import type {ContentfulStatusCode} from 'hono/utils/http-status';
import {describeError, isLocal, randomId, type SharedEnv} from '../shared/environment';
import {serveMedia} from '../shared/media';
import {sendNotice} from '../shared/notice';
import {fallbackPage} from './fallback-page';
import {runScheduled} from './scheduled';
import {invalidFields, requestSchema, type NewRequest} from './schema';
import {passesTurnstile} from './turnstile';

/** Secrets: TURNSTILE_SECRET, CLAVE_HUELLA and RESEND_API_KEY. */
export interface SiteEnv extends SharedEnv {
	TURNSTILE_SECRET?: string;
	CLAVE_HUELLA?: string;
}
type App = {Bindings: SiteEnv};
type C = Context<App>;

const MAX_BODY = 32 * 1024;
const PER_HOUR = 5;

const app = new Hono<App>();

app.use(async (c, next) => {
	await next();
	const defaults = {
		'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
		'X-Content-Type-Options': 'nosniff',
		'Referrer-Policy': 'strict-origin-when-cross-origin',
		'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
		'Cache-Control': 'no-store',
	};
	for (const [name, value] of Object.entries(defaults)) if (!c.res.headers.has(name)) c.res.headers.set(name, value);
});

const fail = (c: C, status: ContentfulStatusCode, codigo: string, extra: object = {}) => c.json({error: {codigo, ...extra}}, status);

/* ---------- Requests ---------- */
app.post('/api/solicitudes', bodyLimit({maxSize: MAX_BODY, onError: (c) => fail(c as C, 413, 'muy_grande')}), async (c) => {
	const type = c.req.header('Content-Type')?.split(';')[0]?.trim().toLowerCase();
	const url = new URL(c.req.url);
	const ownOrigin = c.req.header('Origin') === url.origin;
	if (type === 'application/x-www-form-urlencoded') return fallbackPage(new URLSearchParams(await c.req.text()));
	if (type !== 'application/json') return fail(c, 415, 'formato');
	if (!ownOrigin) return fail(c, 403, 'origen');

	const parsed = requestSchema.safeParse(await c.req.json().catch(() => null));
	if (!parsed.success) return fail(c, 400, 'invalido', {campos: invalidFields(parsed.error)});
	const data = parsed.data;
	const thanks = () => c.json({ok: true}, 201);
	// Only a robot fills the hidden field: it is told that everything went well.
	if (data.sitio_web) return thanks();

	const ip = c.req.header('CF-Connecting-IP') ?? null;
	if ((await countSubmission(c.env, ip ?? 'sin-ip')) > PER_HOUR) return fail(c, 429, 'demasiados');
	const human = await passesTurnstile({secret: c.env.TURNSTILE_SECRET, token: data['cf-turnstile-response'], ip, hostname: url.hostname, local: isLocal(c.env, c.req.url)});
	if (!human) return fail(c, 403, 'comprobacion');

	const id = await store(c.env.DB, data);
	// The notice goes out after answering, and only for a new request.
	if (id) c.executionCtx.waitUntil(sendNotice(c.env, id).catch((e) => console.error('Notice failed:', describeError(e))));
	return thanks();
});

/** Adds this submission to the ones of the same connection in this hour and returns how many there are. The IP is never stored. */
async function countSubmission(env: SiteEnv, ip: string): Promise<number> {
	if (!env.CLAVE_HUELLA) throw new Error('CLAVE_HUELLA is missing');
	const encoder = new TextEncoder();
	const key = await crypto.subtle.importKey('raw', encoder.encode(env.CLAVE_HUELLA), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
	const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(ip)));
	const fingerprint = [...mac].map((b) => b.toString(16).padStart(2, '0')).join('');
	const times = await env.DB.prepare('INSERT INTO limites (huella, hora) VALUES (?1, ?2) ON CONFLICT (huella, hora) DO UPDATE SET veces = veces + 1 RETURNING veces')
		.bind(fingerprint, new Date().toISOString().slice(0, 13))
		.first<number>('veces');
	return times ?? 1;
}

/** Stores the request and returns its id, or null if this same submission was already stored. */
async function store(db: D1Database, r: NewRequest): Promise<string | null> {
	return db
		.prepare(
			`INSERT INTO solicitudes (id, envio, idioma, nombre, apellido, pre_celular, celular, correo, tipo_evento, lugar, fecha, hora, invitados, moneda, presupuesto, mensaje)
			 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)
			 ON CONFLICT (envio) DO NOTHING RETURNING id`,
		)
		.bind(randomId(), r.envio, r.idioma, r.nombre, r.apellido, r.pre_celular, r.celular, r.correo, r.tipo_evento, r.lugar, r.fecha, r.hora, r.invitados, r.moneda, r.presupuesto, r.mensaje)
		.first<string>('id');
}

/* ---------- Gallery ---------- */
type GalleryRow = Record<'id' | 'tipo' | 'categoria' | 'formato' | 'titulo_es' | 'titulo_en' | 'alt_es' | 'alt_en', string> &
	Record<'r2_grande' | 'r2_pequena' | 'youtube_id', string | null> &
	Record<'ancho' | 'alto', number | null>;

app.get('/api/galeria', async (c) => {
	const {results} = await c.env.DB.prepare(
		`SELECT id, tipo, categoria, formato, r2_grande, r2_pequena, ancho, alto, youtube_id, titulo_es, titulo_en, alt_es, alt_en
		   FROM galeria WHERE visible = 1 ORDER BY orden, id`,
	).all<GalleryRow>();
	const items = results.map((g) => ({
		id: g.id,
		tipo: g.tipo,
		categoria: g.categoria,
		formato: g.formato,
		pequena: g.r2_pequena && `/media/${g.r2_pequena}`,
		grande: g.r2_grande && `/media/${g.r2_grande}`,
		ancho: g.ancho,
		alto: g.alto,
		youtube_id: g.youtube_id,
		titulo: {es: g.titulo_es, en: g.titulo_en},
		alt: {es: g.alt_es, en: g.alt_en},
	}));
	return c.json({items}, 200, {'Cache-Control': 'public, max-age=60'});
});

app.get('/media/*', (c) => serveMedia(c.req.raw, c.env.MEDIA, c.req.path.slice('/media/'.length), 'public'));

app.notFound((c) => fail(c, 404, 'no_encontrado'));
app.onError((e, c) => {
	console.error(describeError(e));
	return fail(c, 500, 'interno');
});

export default {
	fetch: app.fetch,
	scheduled: (event, env) => runScheduled(env, new Date(event.scheduledTime)),
} satisfies ExportedHandler<SiteEnv>;
