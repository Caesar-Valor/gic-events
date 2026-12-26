/* Every test starts with an empty database (two users and the address of the notices) and an empty R2. */
import {applyD1Migrations} from 'cloudflare:test';
import {afterEach, beforeAll, beforeEach, vi} from 'vitest';
import {ADMIN, DESTINATION, EDITOR, env, resetWorld} from './helpers';

const TABLES = ['notas', 'solicitudes', 'galeria', 'registro', 'limites', 'ajustes', 'usuarios'];
/** The log refuses to be erased, so its trigger is taken off for a moment. */
let noErase = '';

beforeAll(async () => {
	await applyD1Migrations(env.DB, env.MIGRATIONS);
	noErase = (await env.DB.prepare("SELECT sql FROM sqlite_master WHERE name = 'registro_no_se_borra'").first<string>('sql'))!;
});
beforeEach(async () => {
	resetWorld();
	await env.DB.batch(
		['DROP TRIGGER registro_no_se_borra', ...TABLES.map((t) => `DELETE FROM ${t}`), noErase, `INSERT INTO usuarios (correo, rol) VALUES ('${ADMIN}', 'admin'), ('${EDITOR}', 'contenido')`, `INSERT INTO ajustes (clave, valor) VALUES ('correo_destino', '${DESTINATION}')`].map((s) =>
			env.DB.prepare(s),
		),
	);
	const {objects} = await env.MEDIA.list();
	if (objects.length) await env.MEDIA.delete(objects.map((o) => o.key));
});
afterEach(() => vi.restoreAllMocks());
