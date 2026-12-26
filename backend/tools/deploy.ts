/* npm run desplegar -- web | panel
   Refuses to publish with the local mode on, with test keys of Turnstile or without the database of Cloudflare. */
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {loadEnv} from 'vite';
import {unstable_readConfig} from 'wrangler';
import {isTestKey} from '../site/turnstile';
import {ASTRO, BACKEND, PANEL_CONFIG, ROOT, SITE_CONFIG, UsageError, VITE, WRANGLER, main, run} from './wrangler';

const SECRETS = {web: ['TURNSTILE_SECRET', 'RESEND_API_KEY', 'CLAVE_HUELLA'], panel: ['RESEND_API_KEY']};
const LOCAL_ONLY = ['CORREO_LOCAL', 'RESEND_URL_LOCAL'];

await main(() => {
	const [worker, ...rest] = process.argv.slice(2);
	if ((worker !== 'web' && worker !== 'panel') || rest.length) throw new UsageError('Uso: npm run desplegar -- web | panel');

	const config = worker === 'web' ? SITE_CONFIG : PANEL_CONFIG;
	const {vars, d1_databases} = unstable_readConfig({config});
	if (vars.ENTORNO !== 'produccion' || process.env.ENTORNO === 'local') throw new UsageError('ENTORNO tiene que ser «produccion»: en «local» el panel quedaría abierto. No se desplegó nada.');
	const leaked = [...LOCAL_ONLY, ...SECRETS[worker]].filter((name) => name in vars);
	if (leaked.length) throw new UsageError(`${leaked.join(', ')} no va en wrangler.jsonc. No se desplegó nada.`);
	if (!/^[0-9a-f-]{36}$/.test(d1_databases[0]?.database_id ?? '')) throw new UsageError(`Falta el database_id en ${path.relative(ROOT, config)}. No se desplegó nada.`);

	// Without it the notices would go out without the link to the request.
	if (!/^https:\/\/[^/]+$/.test(String(vars.URL_PANEL))) throw new UsageError(`Falta URL_PANEL en ${path.relative(ROOT, config)}: la dirección del panel, con https:// y sin barra al final. No se desplegó nada.`);

	if (worker === 'web') {
		// From .env.production, or from the window where this runs.
		const env = loadEnv('production', ROOT, ['PUBLIC_', 'SITE_URL']);
		const sitekey = env.PUBLIC_TURNSTILE_SITEKEY ?? '';
		if (!sitekey) throw new UsageError('Falta PUBLIC_TURNSTILE_SITEKEY en .env.production: sin ella el formulario no podría enviar nada.');
		if (isTestKey(sitekey)) throw new UsageError('PUBLIC_TURNSTILE_SITEKEY es una clave de prueba: dejaría pasar a los robots. No se desplegó nada.');
		requireSecrets(config, SECRETS.web);
		run([ASTRO, 'build'], 'La página no compiló.', env);
	} else {
		requireSecrets(config, SECRETS.panel);
		run([VITE, 'build', '-c', path.join(BACKEND, 'panel/vite.config.ts')], 'El panel no compiló.');
	}
	run([WRANGLER, 'deploy', '-c', config], 'El despliegue se detuvo.');
});

/** Cloudflare only tells the names of the secrets, not their values. */
function requireSecrets(config: string, names: string[]) {
	const r = spawnSync(process.execPath, [WRANGLER, 'secret', 'list', '-c', config], {cwd: ROOT, encoding: 'utf8', env: {...process.env, WRANGLER_SEND_METRICS: 'false'}});
	const missing = names.filter((n) => !r.stdout?.includes(`"${n}"`));
	if (missing.length) throw new UsageError(`Faltan secretos en Cloudflare: ${missing.join(', ')}. Guárdalos con: npx wrangler secret put NOMBRE -c ${path.relative(ROOT, config)}`);
}
