/* Answer to the form without JavaScript: nothing is stored, and the WhatsApp button has the visitor's data already written. */
import en from '../../src/i18n/en.json';
import es from '../../src/i18n/es.json';
import {BUSINESS} from '../../src/lib/business';
import {requestMessage, whatsappLink} from '../../src/lib/request-message';
import {BUDGETS, LIMITS, budgetLabel, type Currency} from '../../src/lib/request-options';
import {escapeHtml} from '../shared/text';

export function fallbackPage(form: URLSearchParams): Response {
	const locale = form.get('idioma') === 'en' ? 'en' : 'es';
	const t = (locale === 'en' ? en : es).request;
	const get = (name: string) => (form.get(name) ?? '').slice(0, LIMITS.message);
	const currency = get('moneda') as Currency;
	const labels = {
		eventType: Object.hasOwn(t.eventTypes, get('tipo_evento')) ? t.eventTypes[get('tipo_evento') as keyof typeof t.eventTypes] : '',
		budget: Object.hasOwn(BUDGETS, currency) && BUDGETS[currency].includes(get('presupuesto')) ? budgetLabel(get('presupuesto'), currency, locale) : '',
	};
	const link = whatsappLink(BUSINESS.whatsappNumber, requestMessage(get, labels, t.whatsapp, locale));
	const nonce = crypto.randomUUID();
	const html = `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(t.failure.title)}</title>
<style nonce="${nonce}">
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f2f2f2;color:#54483b;font:400 16px/1.7 system-ui,sans-serif}
main{max-width:560px;padding:48px 24px}
h1{font-weight:300;font-size:28px;line-height:1.3}
a{display:inline-flex;align-items:center;min-height:48px;margin-top:16px;padding:0 24px;border:1px solid #54483b;background:#54483b;color:#f2f2f2;text-decoration:none}
a:hover,a:focus-visible{background:#f2f2f2;color:#54483b}
a:focus-visible{outline:2px solid #54483b;outline-offset:3px}
</style>
</head>
<body>
<main>
<h1>${escapeHtml(t.failure.title)}</h1>
<p>${escapeHtml(t.failure.text)}</p>
<a href="${escapeHtml(link)}" rel="noopener noreferrer">${escapeHtml(t.whatsappFallback)}</a>
</main>
</body>
</html>`;
	return new Response(html, {
		// 200 on purpose: it is the page the visitor should read, not an error of the server.
		headers: {
			'Content-Type': 'text/html; charset=utf-8',
			'Content-Language': locale,
			'Content-Security-Policy': `default-src 'none'; style-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
		},
	});
}
