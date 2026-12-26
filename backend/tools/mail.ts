/* Stands in for Resend on this PC: nothing is sent, each e-mail is written to .local/correos. */
import {mkdirSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import path from 'node:path';

export function catchMail(port: number, folder: string) {
	mkdirSync(folder, {recursive: true});
	const seen = new Map<string, string>();
	return createServer(async (req, res) => {
		const answer = (status: number, body: object) => res.writeHead(status, {'Content-Type': 'application/json'}).end(JSON.stringify(body));
		if (req.method !== 'POST' || req.url !== '/emails') return answer(404, {name: 'not_found'});
		let body = '';
		for await (const chunk of req) body += chunk;
		const key = String(req.headers['idempotency-key'] ?? '');
		// Like Resend: the same key and content is not sent again; the same key with other content is an error.
		if (seen.has(key)) return seen.get(key) === body ? answer(200, {id: key}) : answer(409, {name: 'invalid_idempotent_request'});
		seen.set(key, body);
		const {from, to, reply_to, subject, text, html} = JSON.parse(body) as Record<string, string>;
		const name = `${new Date().toISOString().replace(/[:.]/g, '-')}_${key.replace(/[^\w-]/g, '_').slice(0, 40)}`;
		writeFileSync(path.join(folder, `${name}.txt`), `De: ${from}\nPara: ${to}\nResponder a: ${reply_to ?? '—'}\nAsunto: ${subject}\n\n${text}\n`);
		writeFileSync(path.join(folder, `${name}.html`), html ?? '');
		console.log(`  Correo recibido: ${subject}`);
		answer(200, {id: key});
	}).listen(port, '127.0.0.1');
}
