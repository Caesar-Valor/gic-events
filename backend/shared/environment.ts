/** What both Workers have. Secrets (wrangler secret put): RESEND_API_KEY. */
export interface SharedEnv {
	DB: D1Database;
	/** R2 gic-media: `galeria/…` (photos) and `video/…` (the two videos). */
	MEDIA: R2Bucket;
	/** 'produccion' on Cloudflare; 'local' only from the local.env files. */
	ENTORNO?: string;
	/** Address of the panel, for the link in the e-mail. */
	URL_PANEL?: string;
	RESEND_API_KEY?: string;
	/** Sender of the e-mails: "GIC Events <…>". */
	CORREO_REMITENTE?: string;
	/** Local only: the mail catcher that stands in for Resend. */
	RESEND_URL_LOCAL?: string;
}

/** localhost or the home network. Cloudflare never serves a published Worker at these addresses. */
export function isLocalHost(host: string): boolean {
	return host === 'localhost' || host === '[::1]' || /^(127|10)(\.\d{1,3}){3}$|^192\.168(\.\d{1,3}){2}$|^172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2}$/.test(host);
}

export const isLocal = (env: {ENTORNO?: string}, url: string) => env.ENTORNO === 'local' && isLocalHost(new URL(url).hostname);

/** 32 random hexadecimal characters: ids and file names. */
export const randomId = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** What goes to Cloudflare's logs about an unexpected error: never the request, so no personal data. */
export const describeError = (e: unknown) => (e instanceof Error ? `${e.name}: ${e.message}` : 'unknown error');
