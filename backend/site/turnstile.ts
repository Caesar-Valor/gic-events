/* Checks on the server that Turnstile saw a person, on our page and on this form. */
const VERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
export const ACTION = 'solicitud';

/** Cloudflare's public test keys: they say yes to everything. */
export const isTestKey = (key: string) => /^[123]x0{10}/.test(key);

export async function passesTurnstile(o: {secret: string | undefined; token: string | undefined; ip: string | null; hostname: string; local: boolean}): Promise<boolean> {
	if (!o.secret || (isTestKey(o.secret) && !o.local)) throw new Error('TURNSTILE_SECRET is missing or is a test key');
	if (!o.token) return false;
	try {
		const res = await fetch(VERIFY, {
			method: 'POST',
			headers: {'Content-Type': 'application/json'},
			body: JSON.stringify({secret: o.secret, response: o.token, ...(o.ip && {remoteip: o.ip})}),
			signal: AbortSignal.timeout(8000),
		});
		const r = (await res.json()) as {success?: boolean; action?: string; hostname?: string};
		// The test keys answer with example.com and without an action.
		return r.success === true && (o.local || (r.action === ACTION && r.hostname === o.hostname));
	} catch {
		return false;
	}
}
