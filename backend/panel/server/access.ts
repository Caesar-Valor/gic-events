/* Who gets in. Closed by default: without a valid Cloudflare Access token, 403. (Same as panel-catalogo.) */
import {createRemoteJWKSet, jwtVerify} from 'jose';
import type {Role} from '../../shared/panel-types';
import {isLocal} from '../../shared/environment';
import type {PanelEnv} from './environment';

const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

/** The team's public keys. jose caches them and asks again when Cloudflare changes them. */
function keysOf(team: string) {
	let keys = keySets.get(team);
	if (!keys) keySets.set(team, (keys = createRemoteJWKSet(new URL(`${team}/cdn-cgi/access/certs`))));
	return keys;
}

const normalize = (email: unknown) => (typeof email === 'string' ? email.trim().toLowerCase() : '');

/** The e-mail of whoever makes the request, or null if it cannot be proved. */
export async function identify(request: Request, env: PanelEnv): Promise<string | null> {
	if (isLocal(env, request.url)) return normalize(env.CORREO_LOCAL) || null;

	const team = env.TEAM_DOMAIN?.trim().replace(/\/+$/, '');
	const aud = env.POLICY_AUD?.trim();
	if (!team?.startsWith('https://') || !aud) return null;

	const token = request.headers.get('Cf-Access-Jwt-Assertion');
	if (!token) return null;
	try {
		const {payload} = await jwtVerify(token, keysOf(team), {issuer: team, audience: aud, algorithms: ['RS256'], requiredClaims: ['exp', 'email']});
		return normalize(payload.email) || null;
	} catch (e) {
		console.warn('Entry rejected:', e instanceof Error ? e.name : 'unknown');
		return null;
	}
}

/** What that e-mail may do. The role lives in the database: taking it away works at once. */
export const roleOf = (db: D1Database, email: string) => db.prepare('SELECT rol FROM usuarios WHERE correo = ?1 AND activo = 1').bind(email).first<Role>('rol');
