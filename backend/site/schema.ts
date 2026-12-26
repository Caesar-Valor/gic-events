/* What POST /api/solicitudes accepts. The options and limits come from the form's own list (src/lib/request-options.ts). */
import {z} from 'zod';
import {LOCALES} from '../../src/i18n/locales';
import {BUDGETS, COUNTRY_CODES, CURRENCIES, EMAIL, EVENT_TYPES, LIMITS} from '../../src/lib/request-options';
import {multiLine, oneLine} from '../shared/text';

const line = (max: number) => z.string().transform(oneLine).pipe(z.string().min(1).max(max));
/** Optional fields arrive as '' when they are left blank: they are stored as NULL. */
const optional = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (typeof v === 'string' && !v.trim() ? null : (v ?? null)), schema.nullable());

const DAY = 86_400_000;
/** A real date that is not in the past (with a day of margin: the visitor may be in another time zone). */
const isUpcoming = (iso: string) => {
	const time = Date.parse(`${iso}T00:00:00Z`);
	return !Number.isNaN(time) && new Date(time).toISOString().startsWith(iso) && time >= Date.now() - 2 * DAY;
};

export const requestSchema = z
	.object({
		envio: z.uuid(),
		idioma: z.enum(LOCALES),
		nombre: line(LIMITS.name),
		apellido: line(LIMITS.name),
		pre_celular: z.enum(COUNTRY_CODES),
		celular: z
			.string()
			.regex(/^[\d\s()+-]+$/)
			.transform((s) => s.replace(/\D/g, ''))
			.pipe(z.string().min(LIMITS.phoneDigits[0]).max(LIMITS.phoneDigits[1])),
		correo: z.string().trim().max(LIMITS.email).regex(EMAIL),
		tipo_evento: z.enum(EVENT_TYPES),
		lugar: optional(line(LIMITS.venue)),
		fecha: optional(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(isUpcoming)),
		hora: optional(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)),
		invitados: z.coerce.number().int().min(LIMITS.guests[0]).max(LIMITS.guests[1]),
		moneda: z.enum(CURRENCIES),
		presupuesto: z.string(),
		mensaje: z.string().transform(multiLine).pipe(z.string().min(1).max(LIMITS.message)),
		sitio_web: z.string().optional(),
		'cf-turnstile-response': z.string().max(2048).optional(),
	})
	.refine((r) => BUDGETS[r.moneda].includes(r.presupuesto), {path: ['presupuesto']});

export type NewRequest = z.infer<typeof requestSchema>;

/** Names of the fields with an error, never their values. */
export const invalidFields = (error: z.ZodError) => [...new Set(error.issues.map((i) => String(i.path[0] ?? 'formulario')))];
