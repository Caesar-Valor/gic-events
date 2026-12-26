/* Files in R2: which names exist, what a photo is and how a file is served (with byte ranges, which iPhones need for video). */

export const PHOTO_KEY = /^galeria\/[a-z0-9]{32}\.(webp|jpg|png)$/;
const VIDEO_KEY = /^video\/[a-z0-9]+(-[a-z0-9]+)*\.mp4$/;
export const isMediaKey = (key: string) => PHOTO_KEY.test(key) || VIDEO_KEY.test(key);

const TYPES: Record<string, string> = {jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4'};
export const typeOf = (key: string) => TYPES[key.split('.').pop() ?? ''] ?? 'application/octet-stream';

/** What it is by its first bytes, not by its name. Anything else (renamed HTML, SVG, empty…) is not a photo. */
export function photoExtension(b: Uint8Array): 'jpg' | 'png' | 'webp' | null {
	const is = (from: number, bytes: number[]) => bytes.every((x, i) => b[from + i] === x);
	if (is(0, [0xff, 0xd8, 0xff])) return 'jpg';
	if (is(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
	if (is(0, [0x52, 0x49, 0x46, 0x46]) && is(8, [0x57, 0x45, 0x42, 0x50])) return 'webp';
	return null;
}

const notFound = () => new Response('No encontrado', {status: 404, headers: {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'}});

/** Does the browser already have this version? Cloudflare may weaken the ETag (W/"…"). */
const alreadyHas = (header: string | null, etag: string) => !!header && header.split(',').some((e) => e.trim().replace(/^W\//, '') === etag);

/** Answers with a file of R2: 200, 206 (byte range), 304, 404 or 416. The files never change, so they are cached for a year. */
export async function serveMedia(request: Request, bucket: R2Bucket, key: string, scope: 'public' | 'private'): Promise<Response> {
	if (!isMediaKey(key)) return notFound();
	const headers = new Headers({
		'Content-Type': typeOf(key),
		'Cache-Control': `${scope}, max-age=31536000, immutable`,
		'X-Content-Type-Options': 'nosniff',
		'Content-Security-Policy': "default-src 'none'",
		'Accept-Ranges': 'bytes',
	});

	// R2 reads the Range header itself. With If-Range the whole file is always a valid answer.
	const asked = request.headers.has('If-Range') ? null : /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range')?.trim() ?? '');
	const unsatisfiable = (size: number) => {
		headers.set('Content-Range', `bytes */${size}`);
		headers.set('Cache-Control', 'no-store');
		return new Response(null, {status: 416, headers});
	};
	let object: R2ObjectBody | null;
	try {
		object = await bucket.get(key, asked ? {range: request.headers} : {});
	} catch (e) {
		// (10039): the range starts past the end of the file.
		if (!(e instanceof Error) || !e.message.endsWith('(10039)')) throw e;
		const head = await bucket.head(key);
		return head ? unsatisfiable(head.size) : notFound();
	}
	if (!object) return notFound();
	// The local R2 answers with the whole file instead of that error.
	if (asked?.[1] && Number(asked[1]) >= object.size) {
		await object.body.cancel();
		return unsatisfiable(object.size);
	}

	headers.set('ETag', object.httpEtag);
	if (alreadyHas(request.headers.get('If-None-Match'), object.httpEtag)) return new Response(null, {status: 304, headers});
	const range = object.range as {offset?: number; length?: number} | undefined;
	const offset = range?.offset ?? 0;
	const length = range?.length ?? object.size;
	// Any valid range is answered with 206, also one that covers the whole file: Safari asks for bytes=0-1 first and then the rest.
	if (asked && (asked[1] || asked[2])) {
		headers.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${object.size}`);
		headers.set('Content-Length', String(length));
		return new Response(object.body, {status: 206, headers});
	}
	headers.set('Content-Length', String(object.size));
	return new Response(object.body, {headers});
}
