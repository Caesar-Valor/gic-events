/* Answers and body reading, shared by every route of the panel. */
import type {Context} from 'hono';
import type {ContentfulStatusCode} from 'hono/utils/http-status';
import type {z} from 'zod';
import type {ApiError} from '../../shared/panel-types';
import type {App} from './environment';

export type C = Context<App>;

export const fail = (c: C, status: ContentfulStatusCode, codigo: string, mensaje: string) => c.json({error: {codigo, mensaje}} satisfies ApiError, status);
export const notFound = (c: C) => fail(c, 404, 'no_encontrado', 'No encontrado.');

/** A mistake of whoever is using the panel, with a message for them. */
export class Invalid extends Error {
	constructor(
		message: string,
		readonly status: 400 | 409 = 400,
	) {
		super(message);
	}
}

export async function readBody<T extends z.ZodType>(c: C, schema: T): Promise<z.infer<T>> {
	const r = schema.safeParse(await c.req.json().catch(() => undefined));
	if (r.success) return r.data;
	// Only the messages written by us are shown (they end in a period); the others are technical details.
	const own = r.error.issues.find((i) => /^(El|La|Las|Los|No|Escribe|Elige) .*\.$/.test(i.message));
	throw new Invalid(own?.message ?? 'Los datos no son válidos.');
}
