/* Requests (table `solicitudes`): their shape, their labels in Spanish and how a person's data is erased. */
import es from '../../src/i18n/es.json';
import {budgetLabel, type Currency} from '../../src/lib/request-options';

export const STATES = ['nueva', 'contactada', 'cotizada', 'cerrada', 'descartada'] as const;
export type State = (typeof STATES)[number];

export interface RequestRow {
	id: string;
	creada_en: string;
	idioma: 'es' | 'en';
	nombre: string | null;
	apellido: string | null;
	pre_celular: string | null;
	celular: string | null;
	correo: string | null;
	tipo_evento: string;
	lugar: string | null;
	fecha: string | null;
	hora: string | null;
	invitados: number;
	moneda: Currency;
	presupuesto: string;
	mensaje: string | null;
	estado: State;
	aviso: 'pendiente' | 'enviado' | 'error';
	aviso_intentos: number;
	aviso_error: string | null;
	borrada_en: string | null;
}
/** Every column but `envio`, which nobody needs to see. */
export const REQUEST_COLUMNS =
	'id, creada_en, idioma, nombre, apellido, pre_celular, celular, correo, tipo_evento, lugar, fecha, hora, invitados, moneda, presupuesto, mensaje, estado, aviso, aviso_intentos, aviso_error, borrada_en';

export const eventLabel = (type: string) => (es.request.eventTypes as Record<string, string>)[type] ?? type;
export const requestBudget = (r: Pick<RequestRow, 'presupuesto' | 'moneda'>) => budgetLabel(r.presupuesto, r.moneda, 'es');

/** Digits for wa.me. A number of +1 written with its 1 in front does not repeat it (no area code starts with 1). */
export function whatsappDigits(prefix: string, phone: string): string {
	const code = prefix.replace(/\D/g, '');
	return code === '1' && phone.length === 11 && phone.startsWith('1') ? phone : code + phone;
}

/**
 * Erases the personal data of the requests that match `where` (SQL written by us, never from outside) and their notes, and
 * notes it in `registro`. The rows stay, without anything that identifies the person, as the table requires.
 */
export function eraseData(db: D1Database, where: string, params: unknown[], author: string): D1PreparedStatement[] {
	const chosen = `SELECT id FROM solicitudes WHERE borrada_en IS NULL AND ${where}`;
	const p = params.length;
	return [
		db.prepare(`INSERT INTO registro (autor, accion, objeto_id) SELECT ?${p + 1}, 'solicitud.borrar_datos', id FROM (${chosen})`).bind(...params, author),
		db.prepare(`DELETE FROM notas WHERE solicitud_id IN (${chosen})`).bind(...params),
		db
			.prepare(
				`UPDATE solicitudes SET nombre = NULL, apellido = NULL, pre_celular = NULL, celular = NULL, correo = NULL, lugar = NULL,
				        mensaje = NULL, envio = NULL, borrada_en = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
				  WHERE id IN (${chosen}) RETURNING id`,
			)
			.bind(...params),
	];
}

/** Who appears in `registro` when the scheduled task does it. */
export const SYSTEM = 'sistema';
export const logEntry = (db: D1Database, author: string, action: string, id: string | null, detail: string | null = null) =>
	db.prepare('INSERT INTO registro (autor, accion, objeto_id, detalle) VALUES (?1, ?2, ?3, ?4)').bind(author, action, id, detail);
