/* The starting media: the 8 photos built into the page and the two videos. Names carry a hash of the file, so running this
   again never makes copies. */
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {LARGE_SIDE, SMALL_SIDE} from '../shared/photo-sizes';
import {LOCAL, ROOT, UsageError, literal, type Store} from './wrangler';

const hash = (data: Buffer, length: number) => createHash('sha256').update(data).digest('hex').slice(0, length);

const VIDEOS = [
	{name: 'hero', file: 'public/video/hero.mp4', variable: 'PUBLIC_HERO_VIDEO_URL'},
	{name: 'trabajo', file: 'originales/gic-events-720p.mp4', variable: 'PUBLIC_VIDEO_URL'},
] as const;

/** Where each video lives in R2 and the variable that tells the page. */
export const videos = () =>
	VIDEOS.map(({name, file, variable}) => {
		const full = path.join(ROOT, file);
		if (!existsSync(full)) throw new UsageError(`Falta el video ${file}`);
		const key = `video/${name}-${hash(readFileSync(full), 12)}.mp4`;
		return {key, file: full, variable, url: `/media/${key}`};
	});

/** src/data/gallery.ts read as text: it imports photos, which only Astro can load. */
function builtInPhotos() {
	const source = readFileSync(path.join(ROOT, 'src/data/gallery.ts'), 'utf8');
	const files = new Map([...source.matchAll(/^import (\w+) from '\.\.\/assets\/(.+)';$/gm)].map((m) => [m[1]!, path.join(ROOT, 'src/assets', m[2]!)]));
	const rows = [...source.matchAll(/^\t\{id: '(g\d+)', (.+)\},$/gm)].map(([, id, rest]) => {
		const field = (name: string) => new RegExp(`\\b${name}: '((?:[^'\\\\]|\\\\.)*)'`).exec(rest!)?.[1]?.replace(/\\(.)/g, '$1');
		const file = files.get(/\bimage: (\w+)/.exec(rest!)?.[1] ?? '');
		const texts = ['titulo_es', 'titulo_en', 'alt_es', 'alt_en'].map(field);
		if (!file || texts.includes(undefined)) throw new Error(`Photo ${id} of src/data/gallery.ts could not be read`);
		return {file, categoria: field('categoria')!, formato: field('formato') ?? 'normal', texts: texts as string[]};
	});
	if (rows.length !== 8) throw new Error(`Expected 8 photos in src/data/gallery.ts, found ${rows.length}`);
	return rows;
}

/** Uploads what is missing. The photos only go in when the gallery is empty: a deleted one never comes back. */
export async function uploadInitialMedia(store: Store): Promise<{photos: number; videos: ReturnType<typeof videos>}> {
	const isEmpty = (await store.rows('SELECT count(*) AS n FROM galeria'))[0]?.n === 0;
	const temporary = path.join(LOCAL, `media-${process.pid}`);
	mkdirSync(temporary, {recursive: true});
	try {
		const uploads: (() => Promise<void>)[] = videos().map((v) => () => store.put(v.key, v.file, 'video/mp4'));
		const sql: string[] = [];
		if (isEmpty) {
			for (const [order, p] of builtInPhotos().entries()) {
				const sizes = await Promise.all(
					[LARGE_SIDE, SMALL_SIDE].map(async (side) => {
						const {data, info} = await sharp(p.file).rotate().resize({width: side, height: side, fit: 'inside', withoutEnlargement: true}).webp({quality: 82}).toBuffer({resolveWithObject: true});
						const key = `galeria/${hash(data, 32)}.webp`;
						const file = path.join(temporary, path.basename(key));
						writeFileSync(file, data);
						uploads.push(() => store.put(key, file, 'image/webp'));
						return {key, info};
					}),
				);
				const [large, small] = sizes as [(typeof sizes)[0], (typeof sizes)[0]];
				const values = [hash(readFileSync(p.file), 32), 'foto', p.categoria, p.formato, large.key, small.key, large.info.width, large.info.height, ...p.texts, order, 'media:inicial'];
				sql.push(`INSERT INTO galeria (id, tipo, categoria, formato, r2_grande, r2_pequena, ancho, alto, titulo_es, titulo_en, alt_es, alt_en, orden, creado_por) VALUES (${values.map(literal).join(', ')})`);
			}
		}
		const queue = [...uploads];
		await Promise.all(
			Array.from({length: store.atOnce}, async () => {
				for (let next = queue.shift(); next; next = queue.shift()) await next();
			}),
		);
		if (sql.length) await store.exec(sql);
		return {photos: sql.length, videos: videos()};
	} finally {
		rmSync(temporary, {recursive: true, force: true});
	}
}
