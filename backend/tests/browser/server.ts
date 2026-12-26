/* Starts one copy of `npm run local` for each screen size, both at once and with empty databases, and answers on READY_PORT
   when the two are open. */
import {spawn} from 'node:child_process';
import {rmSync} from 'node:fs';
import {createServer} from 'node:http';
import path from 'node:path';
import {ROOT} from '../../tools/wrangler';
import {COPIES, READY_PORT, addressesOf} from './addresses';

const children = Object.values(COPIES).map((c) => {
	const folder = path.join(ROOT, c.folder);
	if (!path.basename(folder).startsWith('pruebas-')) throw new Error('The tests need their own folder');
	rmSync(folder, {recursive: true, force: true});
	return spawn(process.execPath, ['--import', 'tsx', 'backend/tools/local.ts'], {
		cwd: ROOT,
		stdio: 'inherit',
		env: {...process.env, ALREADY_BUILT: '1', LOCAL_DIR: c.folder, PORT_SITE: String(c.site), PORT_PANEL: String(c.panel), PORT_MAIL: String(c.mail)},
	});
});
const close = () => {
	for (const c of children) c.kill();
	process.exit(1);
};
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, close);
for (const c of children) c.on('exit', close);

const answers = async (url: string) => {
	while (!(await fetch(url).then((r) => r.ok, () => false))) await new Promise((r) => setTimeout(r, 300));
};
await Promise.all(Object.keys(COPIES).flatMap((name) => [answers(addressesOf(name).site), answers(`${addressesOf(name).panel}/api/yo`)]));
createServer((_req, res) => res.end('ready')).listen(READY_PORT, '127.0.0.1');
