/* Makes the two sizes of a photo in the browser. Drawing it again also removes the location the phone saved in it. */
import {LARGE_SIDE, SMALL_SIDE} from '../../shared/photo-sizes';

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

async function resize(img: HTMLImageElement, side: number): Promise<{blob: Blob; width: number; height: number}> {
	const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
	const width = Math.max(1, Math.round(img.naturalWidth * scale));
	const height = Math.max(1, Math.round(img.naturalHeight * scale));
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('canvas');
	// JPEG has no transparency: without this it would turn black.
	ctx.fillStyle = '#fff';
	ctx.fillRect(0, 0, width, height);
	ctx.imageSmoothingQuality = 'high';
	ctx.drawImage(img, 0, 0, width, height);
	let blob = await toBlob(canvas, 'image/webp', 0.82);
	// Safari cannot make WebP and gives back a huge PNG without saying so.
	if (blob?.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', 0.85);
	canvas.width = canvas.height = 0; // frees the memory at once: phones have little
	if (!blob) throw new Error('blob');
	return {blob, width, height};
}

export async function preparePhoto(file: File) {
	const url = URL.createObjectURL(file);
	try {
		const img = new Image();
		img.src = url;
		await img.decode();
		const large = await resize(img, LARGE_SIDE);
		const small = await resize(img, SMALL_SIDE);
		return {large, small};
	} finally {
		URL.revokeObjectURL(url);
	}
}
