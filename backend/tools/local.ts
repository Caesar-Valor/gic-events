/* npm run local [-- --rol contenido]   ·   npm run local:wifi
   Builds the page and the panel, prepares the local database the first time and opens everything on this PC. */
import {spawn, type ChildProcess} from 'node:child_process';
import {networkInterfaces} from 'node:os';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {catchMail} from './mail';
import {uploadInitialMedia, videos} from './media';
import {ASTRO, BACKEND, LOCAL, PANEL_CONFIG, ROOT, SITE_CONFIG, STATE, UsageError, VITE, WRANGLER, main, migrate, openStore, run} from './wrangler';

const port = (name: string, fallback: number) => Number(process.env[name] ?? fallback);
const PORTS = {site: port('PORT_SITE', 8790), panel: port('PORT_PANEL', 8791), mail: port('PORT_MAIL', 8792)};
/** Cloudflare's public test key: the check always passes. */
const TEST_SITEKEY = '1x00000000000000000000AA';
/** wrangler's own local traces: the two processes would fight over their database (SQLITE_BUSY). */
const NO_TRACES = {X_LOCAL_OBSERVABILITY: 'false', X_LOCAL_EXPLORER: 'false'};
const USERS = {admin: 'admin@prueba.local', contenido: 'contenido@prueba.local'};
/** The page built for this PC, in its own folder: `dist` is only for what gets published, and this one carries the test key. */
const SITE_DIR = path.join(ROOT, '.local/pagina');
const MAIL_DIR = path.join(LOCAL, 'correos');

function build() {
	console.log('  Armando la página y el panel…');
	run([ASTRO, 'build', '--outDir', SITE_DIR, '--silent'], 'La página no compiló.', {
		PUBLIC_TURNSTILE_SITEKEY: TEST_SITEKEY,
		PUBLIC_NOINDEX: 'true',
		...Object.fromEntries(videos().map((x) => [x.variable, x.url])),
	});
	run([VITE, 'build', '-c', path.join(BACKEND, 'panel/vite.config.ts'), '--logLevel', 'warn'], 'El panel no compiló.');
}

await main(async () => {
	const {values: v} = parseArgs({options: {wifi: {type: 'boolean', default: false}, rol: {type: 'string', default: 'admin'}, 'solo-armar': {type: 'boolean', default: false}}});
	if (v.rol !== 'admin' && v.rol !== 'contenido') throw new UsageError('--rol tiene que ser admin o contenido');

	// The browser tests build once (--solo-armar) and then open two copies.
	if (!process.env.ALREADY_BUILT) build();
	if (v['solo-armar']) return;
	console.log('  Preparando la base y los archivos…');
	migrate(false);
	const store = await openStore(false);
	try {
		await store.exec([
			...Object.entries(USERS).map(([role, email]) => `INSERT INTO usuarios (correo, rol) VALUES ('${email}', '${role}') ON CONFLICT DO NOTHING`),
			"INSERT INTO ajustes (clave, valor) VALUES ('correo_destino', 'avisos@prueba.local') ON CONFLICT DO NOTHING",
		]);
		await uploadInitialMedia(store);
	} finally {
		await store.close();
	}

	const mail = catchMail(PORTS.mail, MAIL_DIR);
	const open = (config: string, address: string, number: number, extra: string[]) =>
		spawn(
			process.execPath,
			[WRANGLER, 'dev', '-c', config, '--env-file', path.join(path.dirname(config), 'local.env'), '--ip', address, '--port', String(number), '--inspector-port', '0', '--persist-to', STATE, '--show-interactive-dev-session=false', '--log-level', 'warn', '--var', `RESEND_URL_LOCAL:http://127.0.0.1:${PORTS.mail}/emails`, '--var', `URL_PANEL:http://localhost:${PORTS.panel}`, ...extra],
			{cwd: ROOT, stdio: ['ignore', 'inherit', 'inherit'], env: {...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', ...NO_TRACES}},
		);
	const children: ChildProcess[] = [];
	let closing = false;
	const close = () => {
		if (closing) return;
		closing = true;
		mail.close();
		for (const c of children) c.kill();
	};
	for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, close);
	const watch = (child: ChildProcess) => {
		children.push(child);
		child.on('exit', (code) => {
			if (!closing) process.exitCode = code || 1;
			close();
		});
	};
	// The page is never opened to the wifi: its security policy asks for https.
	watch(open(SITE_CONFIG, '127.0.0.1', PORTS.site, ['--assets', SITE_DIR, '--test-scheduled']));
	// One after the other: both use the same database, and opening it at the same moment can fail (SQLITE_BUSY).
	while (!closing && !(await fetch(`http://127.0.0.1:${PORTS.site}/api/galeria`).then((r) => r.ok, () => false))) await new Promise((r) => setTimeout(r, 200));
	if (closing) return;
	watch(open(PANEL_CONFIG, v.wifi ? '0.0.0.0' : '127.0.0.1', PORTS.panel, ['--var', `CORREO_LOCAL:${USERS[v.rol]}`]));

	console.log(`\n  Página   http://localhost:${PORTS.site}\n  Panel    http://localhost:${PORTS.panel}  (entras como ${v.rol})`);
	if (v.wifi) for (const nets of Object.values(networkInterfaces())) for (const n of nets ?? []) if (n.family === 'IPv4' && !n.internal) console.log(`           http://${n.address}:${PORTS.panel}  (en el teléfono)`);
	console.log(`  Correos  ${MAIL_DIR}`);
	console.log(`\n  ${v.wifi ? 'Cualquiera en tu wifi puede abrir el panel mientras esto corre.' : 'Solo en esta PC. Para ver el panel en tu teléfono: npm run local:wifi.'} Ctrl+C para cerrar.\n`);
});
