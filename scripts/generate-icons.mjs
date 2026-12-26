// Builds favicon, apple-touch-icon (the official monogram) and the Open Graph image (photo, chocolate veil and the light wordmark: no text,
// so no font is needed) from the vector logos in src/assets/logo, taken from the client's PDF (Drive: LOGOTIPO/PDF/Logo Digital.pdf).
// Usage: npm run icons
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const CHOCOLATE = '#54483B';
const MARFIL = '#F2F2F2';

const logo = async (name) => {
	const svg = await readFile(path.join(root, `src/assets/logo/${name}.svg`), 'utf8');
	const [, w, h] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
	return {w, h, d: svg.match(/ d="([^"]+)"/)[1]};
};
const mono = await logo('gic-monograma');
const word = await logo('gic-wordmark');

// --- Favicon and home-screen icon: marfil monogram on a chocolate square.
const icon = (height) => {
	const side = mono.h / height;
	return (
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(mono.w - side) / 2} ${(mono.h - side) / 2} ${side} ${side}">` +
		`<rect x="${(mono.w - side) / 2}" y="${(mono.h - side) / 2}" width="${side}" height="${side}" fill="${CHOCOLATE}"/>` +
		`<path fill="${MARFIL}" d="${mono.d}"/></svg>`
	);
};
const png = (svg, px, file) =>
	sharp(Buffer.from(svg), {density: (72 * px * 4) / Number(svg.match(/width="([\d.]+)"/)[1])}).resize(px, px).png().toFile(path.join(root, 'public', file));
await writeFile(path.join(root, 'public/favicon.svg'), icon(0.86));
await png(icon(0.86), 32, 'favicon-32.png');
await png(icon(0.62), 180, 'apple-touch-icon.png');
console.log('✔ favicon.svg, favicon-32.png, apple-touch-icon.png');

// --- Open Graph 1200×630: the hero in one still. The logo fits the centered square that some apps crop.
const W = 1200;
const H = 630;
const logoW = 520;
const veil = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${CHOCOLATE}" fill-opacity="0.72"/></svg>`);
const light = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${word.w} ${word.h}"><path fill="${MARFIL}" d="${word.d}"/></svg>`), {density: (72 * logoW * 2) / word.w})
	.resize({width: logoW})
	.png()
	.toBuffer({resolveWithObject: true});
await sharp(path.join(root, 'scripts/assets/og-photo.jpg'))
	.resize(W, H, {fit: 'cover', position: 'centre'})
	.composite([
		{input: veil},
		{input: light.data, left: Math.round((W - logoW) / 2), top: Math.round((H - light.info.height) / 2)},
	])
	.jpeg({quality: 86})
	.toFile(path.join(root, 'public/og-image.jpg'));
console.log('✔ og-image.jpg');
