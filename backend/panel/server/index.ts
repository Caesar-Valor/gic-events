/* Worker gic-panel: checks who gets in, serves the page and answers /api. Same order of checks as panel-catalogo. */
import {Hono} from 'hono';
import {bodyLimit} from 'hono/body-limit';
import {describeError} from '../../shared/environment';
import {PHOTO_KEY, serveMedia} from '../../shared/media';
import type {Me} from '../../shared/panel-types';
import {MAX_PHOTO_BYTES} from '../../shared/photo-sizes';
import {identify, roleOf} from './access';
import type {App} from './environment';
import {gallery} from './gallery';
import {Invalid, fail, notFound, type C} from './http';
import {requests, requestsCsv} from './requests';
import {settings} from './settings';

const app = new Hono<App>();

const HEADERS = {
	'Content-Security-Policy': [
		"default-src 'none'",
		"script-src 'self'",
		"style-src 'self'",
		"font-src 'self'",
		// blob: the photo being resized; i.ytimg.com: the covers of the YouTube videos
		"img-src 'self' blob: data: https://i.ytimg.com",
		"connect-src 'self'",
		"base-uri 'none'",
		"form-action 'none'",
		"frame-ancestors 'none'",
	].join('; '),
	'X-Content-Type-Options': 'nosniff',
	'Referrer-Policy': 'same-origin',
	'Strict-Transport-Security': 'max-age=31536000',
	'Cache-Control': 'no-store',
};

/* ---------- Headers and entry, for everything ---------- */
app.use(async (c, next) => {
	for (const [name, value] of Object.entries(HEADERS)) c.header(name, value);
	const email = await identify(c.req.raw, c.env);
	if (!email) return fail(c, 403, 'sin_acceso', 'No tienes acceso.');
	c.set('correo', email);
	await next();
});

/* ---------- Role, from the database on every call ---------- */
const withRole = async (c: C, next: () => Promise<void>) => {
	const role = await roleOf(c.env.DB, c.get('correo'));
	if (!role) return fail(c, 403, 'sin_alta', `El correo ${c.get('correo')} no está dado de alta en el panel.`);
	c.set('rol', role);
	await next();
};
app.use('/api/*', withRole);
app.use('/media/*', withRole);

/* ---------- Calls that write ---------- */
/** Uploading a photo: the only one that does not send JSON. */
const isUpload = (c: C) => c.req.method === 'POST' && c.req.path === '/api/galeria/archivos';
app.use('/api/*', async (c, next) => {
	if (c.req.method === 'GET' || c.req.method === 'HEAD') return next();
	if (c.req.header('Origin') !== new URL(c.req.url).origin || c.req.header('X-Panel') !== '1') return fail(c, 403, 'origen', 'Petición no permitida.');
	if (!isUpload(c) && c.req.header('Content-Type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') return fail(c, 415, 'formato', 'Petición no permitida.');
	return next();
});
const jsonLimit = bodyLimit({maxSize: 64 * 1024, onError: (c) => fail(c as C, 413, 'muy_grande', 'Son demasiados datos a la vez.')});
const photoLimit = bodyLimit({maxSize: MAX_PHOTO_BYTES, onError: (c) => fail(c as C, 413, 'muy_grande', 'La foto pesa más de 4 MB. Elige otra.')});
app.use('/api/*', (c, next) => (isUpload(c) ? photoLimit(c, next) : jsonLimit(c, next)));

/* ---------- Requests and settings do not exist for `contenido` ---------- */
const onlyAdmin = async (c: C, next: () => Promise<void>) => (c.get('rol') === 'admin' ? next() : notFound(c));
for (const path of ['/api/solicitudes', '/api/solicitudes/*', '/api/solicitudes.csv', '/api/ajustes', '/api/ajustes/*']) app.use(path, onlyAdmin);

app.get('/api/yo', (c) => c.json({correo: c.get('correo'), rol: c.get('rol')} satisfies Me));
app.get('/api/solicitudes.csv', requestsCsv);
app.route('/api/solicitudes', requests);
app.route('/api/galeria', gallery);
app.route('/api/ajustes', settings);
app.all('/api/*', notFound);

/** The photos of the gallery, also the hidden ones, only for who can enter. */
app.get('/media/*', async (c) => {
	const key = c.req.path.slice('/media/'.length);
	return PHOTO_KEY.test(key) ? serveMedia(c.req.raw, c.env.MEDIA, key, 'private') : notFound(c);
});

/* ---------- The page ---------- */
app.get('*', async (c) => {
	const url = new URL(c.req.url);
	const isAsset = url.pathname.startsWith('/assets/');
	// Every address of the panel (/galeria, /solicitudes/<id>…) is the same page.
	const file = await c.env.ASSETS.fetch(isAsset ? c.req.raw : new Request(new URL('/', url), {method: c.req.method, headers: c.req.raw.headers}));
	const r = new Response(file.body, file);
	for (const [name, value] of Object.entries(HEADERS)) r.headers.set(name, value);
	// The files in /assets carry a hash in their name: they never change.
	r.headers.set('Cache-Control', file.ok && isAsset ? 'private, max-age=31536000, immutable' : 'private, no-cache');
	return r;
});

app.notFound(notFound);
app.onError((e, c) => {
	if (e instanceof Invalid) return fail(c, e.status, 'invalido', e.message);
	console.error(describeError(e));
	return fail(c, 500, 'interno', 'Algo falló de nuestro lado. Inténtalo otra vez.');
});

export default app;
