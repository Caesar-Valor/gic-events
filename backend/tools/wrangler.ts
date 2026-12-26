/* Talks to the database and to R2 through wrangler, on this PC or on Cloudflare (--remoto). */
import {spawn, spawnSync} from 'node:child_process';
import {mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {getPlatformProxy} from 'wrangler';

export const ROOT = path.resolve(import.meta.dirname, '../..');
export const BACKEND = path.join(ROOT, 'backend');
export const WRANGLER = path.join(ROOT, 'node_modules/wrangler/bin/wrangler.js');
export const VITE = path.join(ROOT, 'node_modules/vite/bin/vite.js');
export const ASTRO = path.join(ROOT, 'node_modules/astro/bin/astro.mjs');
/** Everything local lives here (git-ignored): database, R2, the page built for this PC and the e-mails. LOCAL_DIR changes it (tests). */
export const LOCAL = path.resolve(ROOT, process.env.LOCAL_DIR ?? '.local');
export const STATE = path.join(LOCAL, 'estado');
export const PANEL_CONFIG = path.join(BACKEND, 'panel/wrangler.jsonc');
export const SITE_CONFIG = path.join(BACKEND, 'site/wrangler.jsonc');
const BUCKET = 'gic-media';
const DATABASE = 'gic-events';

/** A mistake of use: shown without a trace. */
export class UsageError extends Error {}

export async function main(fn: () => void | Promise<void>): Promise<void> {
	try {
		await fn();
	} catch (e) {
		console.error(e instanceof UsageError ? `✗ ${e.message}` : e);
		process.exitCode = 1;
	}
}

const where = (remote: boolean) => (remote ? ['--remote'] : ['--local', '--persist-to', STATE]);
const wranglerEnv = {...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false'};

function d1(args: string[], remote: boolean): string {
	// Without a shell: the values arrive as they are, Windows does not interpret them.
	const r = spawnSync(process.execPath, [WRANGLER, 'd1', ...args, '-c', PANEL_CONFIG, ...where(remote)], {cwd: ROOT, encoding: 'utf8', env: wranglerEnv, maxBuffer: 64 * 1024 * 1024});
	if (r.status !== 0) throw new Error(`wrangler failed:\n${(r.stderr || '') + (r.stdout || '')}`);
	return r.stdout;
}

export const migrate = (remote: boolean) => void d1(['migrations', 'apply', DATABASE], remote);

export interface Store {
	/** Runs one statement and returns its rows. */
	rows: (sql: string) => Promise<Record<string, unknown>[]>;
	/** Runs several statements: if one fails, none stays. */
	exec: (sql: string[]) => Promise<void>;
	/** Puts a file in R2. */
	put: (key: string, file: string, contentType: string) => Promise<void>;
	/** Files it is good to upload at the same time. */
	atOnce: number;
	close: () => Promise<void>;
}

/** The database and R2: through wrangler on Cloudflare; on this PC straight into the simulated ones, which is much faster. */
export async function openStore(remote: boolean): Promise<Store> {
	if (remote) return {rows: async (sql) => query(sql), exec: async (sql) => runFile(sql), put: putRemote, atOnce: 4, close: async () => {}};
	const proxy = await getPlatformProxy<LocalBindings>({configPath: PANEL_CONFIG, envFiles: [], remoteBindings: false, persist: {path: path.join(STATE, 'v3')}});
	const {DB, MEDIA} = proxy.env;
	return {
		rows: async (sql) => (await DB.prepare(sql).all()).results,
		exec: async (sql) => void (await DB.batch(sql.map((s) => DB.prepare(s)))),
		put: async (key, file, contentType) => {
			// The names carry a hash: if it is there, it is the same file.
			if (!(await MEDIA.head(key))) await MEDIA.put(key, readFileSync(file), {httpMetadata: {contentType}});
		},
		atOnce: 1,
		close: () => proxy.dispose(),
	};
}
/** What is used here of D1 and R2 (their own types only exist inside a Worker). */
interface LocalBindings {
	DB: {prepare: (sql: string) => {all: () => Promise<{results: Record<string, unknown>[]}>}; batch: (statements: object[]) => Promise<unknown>};
	MEDIA: {head: (key: string) => Promise<object | null>; put: (key: string, value: Uint8Array, options: {httpMetadata: {contentType: string}}) => Promise<object>};
}

function query(sql: string): Record<string, unknown>[] {
	const out = d1(['execute', DATABASE, '--json', '--command', sql], true);
	return (JSON.parse(out.slice(out.indexOf('['))) as {results: Record<string, unknown>[]}[])[0]?.results ?? [];
}

function runFile(sql: string[]): void {
	const file = path.join(LOCAL, `sql-${process.pid}.sql`);
	mkdirSync(LOCAL, {recursive: true});
	try {
		writeFileSync(file, `${sql.join(';\n')};\n`);
		d1(['execute', DATABASE, '--yes', '--file', file], true);
	} finally {
		rmSync(file, {force: true});
	}
}

function putRemote(key: string, file: string, contentType: string): Promise<void> {
	return new Promise((resolve, reject) => {
		const child = spawn(process.execPath, [WRANGLER, 'r2', 'object', 'put', `${BUCKET}/${key}`, '--file', file, '--content-type', contentType, '-c', PANEL_CONFIG, '--remote'], {cwd: ROOT, env: wranglerEnv, stdio: ['ignore', 'pipe', 'pipe']});
		let output = '';
		for (const s of [child.stdout, child.stderr]) s.on('data', (d) => (output += d));
		child.on('error', reject);
		child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`wrangler could not upload ${key}:\n${output}`))));
	});
}

/** Writes a value inside a SQL statement. */
export function literal(v: string | number | null): string {
	if (v === null) return 'NULL';
	if (typeof v === 'number') {
		if (!Number.isSafeInteger(v)) throw new Error(`Bad number: ${v}`);
		return String(v);
	}
	if (v.includes('\0')) throw new Error('Bad text');
	return `'${v.replaceAll("'", "''")}'`;
}

/** Runs a program with Node and stops if it fails. */
export function run(args: string[], message: string, env: Record<string, string | undefined> = {}): void {
	const r = spawnSync(process.execPath, args, {cwd: ROOT, stdio: 'inherit', env: {...process.env, ...env}});
	if (r.status !== 0) throw new UsageError(message);
}
