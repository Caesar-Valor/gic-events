/* The e-mail notice of each request, sent with Resend (plain fetch). Both Workers use it: gic-web sends and retries, gic-panel resends. */
import {formatDate, formatTime} from '../../src/lib/format';
import type {SharedEnv} from './environment';
import {REQUEST_COLUMNS, eventLabel, requestBudget, whatsappDigits, type RequestRow} from './requests';
import {escapeHtml, oneLine} from './text';

const RESEND = 'https://api.resend.com/emails';

export type SendResult = {ok: true} | {ok: false; reason: string};
interface Email {
	to: string;
	replyTo?: string;
	subject: string;
	text: string;
	html: string;
	key: string;
}

/** Why Resend said no, in words for the panel. Resend's own message is left out: it can carry e-mail addresses. */
function reasonFor(status: number, name: string): string {
	const code = `(${status}${name && ` ${name}`})`;
	if (status === 401 || name === 'invalid_api_key' || name === 'restricted_api_key') return `Resend no aceptó la clave ${code}.`;
	if (status === 403) return `Resend no entrega a ese correo mientras no haya un dominio verificado ${code}.`;
	if (status === 429) return `Se llegó al límite de correos de Resend ${code}.`;
	return `Resend no aceptó el correo ${code}.`;
}

async function post(env: SharedEnv, email: Email, key: string): Promise<{status: number; name: string}> {
	const url = env.ENTORNO === 'local' && env.RESEND_URL_LOCAL ? env.RESEND_URL_LOCAL : RESEND;
	const res = await fetch(url, {
		method: 'POST',
		headers: {Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': key},
		body: JSON.stringify({from: env.CORREO_REMITENTE, to: [email.to], ...(email.replyTo && {reply_to: email.replyTo}), subject: email.subject, text: email.text, html: email.html}),
		signal: AbortSignal.timeout(10_000),
	});
	const body = (await res.json().catch(() => null)) as {name?: unknown} | null;
	const name = typeof body?.name === 'string' && /^[a-z_]{1,60}$/.test(body.name) ? body.name : '';
	return {status: res.status, name};
}

export async function sendEmail(env: SharedEnv, email: Email): Promise<SendResult> {
	if (!env.RESEND_API_KEY || !env.CORREO_REMITENTE) return {ok: false, reason: 'Falta configurar Resend.'};
	try {
		let r = await post(env, email, email.key);
		// The key was already used with other content: the address that receives the notices changed in the last 24 hours.
		if (r.status === 409 && r.name === 'invalid_idempotent_request') r = await post(env, email, `${email.key}/${await shortHash(JSON.stringify(email))}`);
		return r.status >= 200 && r.status < 300 ? {ok: true} : {ok: false, reason: reasonFor(r.status, r.name)};
	} catch {
		return {ok: false, reason: 'Resend no respondió.'};
	}
}

async function shortHash(text: string) {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return [...new Uint8Array(digest).slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const shortDate = new Intl.DateTimeFormat('es', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'});

/** The notice of one request. It is always the same for the same request, so a retry never counts as another e-mail. */
export function noticeFor(r: RequestRow, panelUrl: string | undefined): Omit<Email, 'to' | 'key'> {
	const [name, surname, email, prefix, phone] = [r.nombre ?? '', r.apellido ?? '', r.correo ?? '', r.pre_celular ?? '', r.celular ?? ''];
	const event = eventLabel(r.tipo_evento);
	const date = r.fecha ? shortDate.format(new Date(`${r.fecha}T00:00:00Z`)) : 'sin fecha';
	const initial = [...surname][0];
	const rows: [string, string][] = [
		['Nombre', `${name} ${surname}`],
		['WhatsApp', `${prefix} ${phone}`],
		['Correo', email],
		['Tipo de evento', event],
		['Fecha', r.fecha ? formatDate(r.fecha, 'es') : 'Sin fecha'],
		['Hora', r.hora ? formatTime(r.hora, 'es') : 'Sin hora'],
		['Lugar', r.lugar ?? 'Sin lugar'],
		['Invitados', String(r.invitados)],
		['Presupuesto', requestBudget(r)],
		['Idioma', r.idioma === 'es' ? 'Español' : 'Inglés'],
		['Mensaje', r.mensaje ?? ''],
	];
	const links: [string, string][] = [
		...(panelUrl ? [['Abrir en el panel', `${panelUrl.replace(/\/+$/, '')}/solicitudes/${r.id}`] as [string, string]] : []),
		['Escribirle por WhatsApp', `https://wa.me/${whatsappDigits(prefix, phone)}`],
	];
	const intro = 'Llegó una solicitud desde la página. Para contestarle por correo, toca «Responder».';
	return {
		replyTo: email,
		subject: oneLine(`Nueva solicitud: ${event} · ${date} · ${name}${initial ? ` ${initial}.` : ''}`),
		text: [intro, '', ...rows.map(([k, v]) => `${k}: ${v}`), '', ...links.map(([k, v]) => `${k}: ${v}`)].join('\n'),
		html: `<!doctype html><html lang="es"><body style="margin:0;padding:24px;background:#f2f2f2;color:#54483b;font:16px/1.5 Arial,sans-serif"><p>${escapeHtml(intro)}</p><table cellpadding="0" cellspacing="0" style="border-collapse:collapse">${rows
			.map(([k, v]) => `<tr><th align="left" valign="top" style="padding:6px 16px 6px 0">${escapeHtml(k)}</th><td valign="top" style="padding:6px 0">${escapeHtml(v).replaceAll('\n', '<br>')}</td></tr>`)
			.join('')}</table>${links.map(([k, v]) => `<p><a href="${escapeHtml(v)}" style="color:#54483b">${escapeHtml(k)}</a></p>`).join('')}</body></html>`,
	};
}

export const readSetting = (db: D1Database, key: 'correo_destino' | 'meses_conservacion') => db.prepare('SELECT valor FROM ajustes WHERE clave = ?1').bind(key).first<string>('valor');

/** Sends the notice of a request and writes down how it went. A request that is already notified (or erased) is left alone. */
export async function sendNotice(env: SharedEnv, id: string): Promise<SendResult> {
	const [row, to] = await Promise.all([
		env.DB.prepare(`SELECT ${REQUEST_COLUMNS} FROM solicitudes WHERE id = ?1 AND aviso <> 'enviado' AND borrada_en IS NULL`).bind(id).first<RequestRow>(),
		readSetting(env.DB, 'correo_destino'),
	]);
	if (!row) return {ok: true};
	const result: SendResult = to ? await sendEmail(env, {...noticeFor(row, env.URL_PANEL), to, key: id}) : {ok: false, reason: 'Falta el correo que recibe los avisos: ponlo en Ajustes.'};
	await env.DB.prepare('UPDATE solicitudes SET aviso = ?2, aviso_error = ?3, aviso_intentos = aviso_intentos + 1 WHERE id = ?1')
		.bind(id, result.ok ? 'enviado' : 'error', result.ok ? null : result.reason)
		.run();
	return result;
}
