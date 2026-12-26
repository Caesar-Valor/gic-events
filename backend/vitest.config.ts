import path from 'node:path';
import {cloudflareTest, readD1Migrations} from '@cloudflare/vitest-plugin';
import {defineConfig} from 'vitest/config';

export default defineConfig({
	root: import.meta.dirname,
	plugins: [
		cloudflareTest(async () => ({
			main: './panel/server/index.ts',
			// Neither wrangler.jsonc nor the local.env files are read: the tests do not depend on this PC.
			miniflare: {
				compatibilityDate: '2026-12-20',
				d1Databases: ['DB'],
				r2Buckets: ['MEDIA'],
				serviceBindings: {ASSETS: () => new Response('<!doctype html>', {headers: {'Content-Type': 'text/html'}}) as never},
				bindings: {
					ENTORNO: 'produccion',
					TEAM_DOMAIN: 'https://equipo-prueba.cloudflareaccess.com',
					POLICY_AUD: 'aud-de-prueba',
					URL_PANEL: 'https://gic-panel.prueba.workers.dev',
					CORREO_REMITENTE: 'GIC Events <avisos@prueba.local>',
					RESEND_API_KEY: 'clave-de-prueba',
					TURNSTILE_SECRET: '0x-secreto-de-prueba',
					CLAVE_HUELLA: 'huella-de-prueba',
					MIGRATIONS: await readD1Migrations(path.join(import.meta.dirname, 'migrations')),
				},
			},
		})),
	],
	test: {include: ['tests/api/**/*.test.ts'], setupFiles: ['tests/api/setup.ts']},
});
