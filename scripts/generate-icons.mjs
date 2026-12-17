// Builds favicon (the GIC letters of the wordmark; TODO(cliente): the official monogram), apple-touch-icon and the Open Graph image from the vector logo.
// Usage: npm run icons   (run `npm run logo` first)
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const BROWN = '#54483B';
const MARFIL = '#F7F3EE'; // page background (round 2: the pinkish #FFF4EF is gone)
const TAUPE = '#837568';

const wordmark = await readFile(path.join(root, 'src/assets/logo/gic-wordmark.svg'), 'utf8');
const [, vw, vh] = wordmark.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);

// --- Monogram: drop the sub-paths of the small "EVENTS" word (they sit inside the C, mid-height).
const d = wordmark.match(/ d="([^"]+)"/g).map((m) => m.slice(4, -1)).join(' ');
const subpaths = d.split(/(?=M)/).filter((s) => s.trim());
const bbox = (s) => {
	const n = s.match(/-?\d+(\.\d+)?/g).map(Number);
	const xs = n.filter((_, i) => i % 2 === 0);
	const ys = n.filter((_, i) => i % 2 === 1);
	return {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)};
};
const isEvents = (b) => b.x0 > vw * 0.6 && b.y0 > vh * 0.3 && b.y1 < vh * 0.7 && b.y1 - b.y0 < vh * 0.25;
const kept = subpaths.filter((s) => !isEvents(bbox(s)));
const boxes = kept.map(bbox);
const minX = Math.min(...boxes.map((b) => b.x0));
const maxX = Math.max(...boxes.map((b) => b.x1));
const minY = Math.min(...boxes.map((b) => b.y0));
const maxY = Math.max(...boxes.map((b) => b.y1));
const side = Math.max(maxX - minX, maxY - minY) * 1.18;
const cx = (minX + maxX) / 2;
const cy = (minY + maxY) / 2;
const monogram = (bg) =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${cx - side / 2} ${cy - side / 2} ${side} ${side}">` +
	(bg ? `<rect x="${cx - side / 2}" y="${cy - side / 2}" width="${side}" height="${side}" fill="${bg}"/>` : '') +
	`<path fill="${BROWN}" fill-rule="evenodd" d="${kept.join(' ')}"/></svg>`;

await writeFile(path.join(root, 'public/favicon.svg'), monogram(MARFIL));
// sharp's density is DPI over a 72-unit inch: pick it so the raster is ~2× the target size.
const dens = (px) => Math.max(1, (72 * px * 2) / side);
await sharp(Buffer.from(monogram(MARFIL)), {density: dens(32)}).resize(32, 32).png().toFile(path.join(root, 'public/favicon-32.png'));
await sharp(Buffer.from(monogram(MARFIL)), {density: dens(180)}).resize(180, 180).png().toFile(path.join(root, 'public/apple-touch-icon.png'));
console.log(`✔ favicon.svg, favicon-32.png, apple-touch-icon.png (kept ${kept.length}/${subpaths.length} sub-paths)`);

// --- Open Graph 1200×630: client photo + marfil panel + wordmark.
const photo = await sharp(path.join(root, 'scripts/assets/og-photo.jpg')).resize(600, 630, {fit: 'cover', position: 'centre'}).toBuffer();
const logo = await sharp(Buffer.from(wordmark.replace('fill="currentColor"', `fill="${BROWN}"`)), {density: (72 * 880) / vw}).resize({width: 440}).png().toBuffer();
const logoMeta = await sharp(logo).metadata();
const tagline = Buffer.from(
	`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="120"><text x="300" y="50" text-anchor="middle" font-family="Georgia, serif" font-size="34" fill="${BROWN}">Events &amp; Wedding Planners</text><text x="300" y="98" text-anchor="middle" font-family="Georgia, serif" font-size="24" letter-spacing="3" fill="${TAUPE}">DOMINICAN REPUBLIC</text></svg>`,
);
await sharp({create: {width: 1200, height: 630, channels: 3, background: MARFIL}})
	.composite([
		{input: photo, left: 0, top: 0},
		{input: logo, left: 600 + (600 - 440) / 2, top: 170},
		{input: tagline, left: 600, top: 190 + (logoMeta.height ?? 150)},
	])
	.jpeg({quality: 86})
	.toFile(path.join(root, 'public/og-image.jpg'));
console.log('✔ og-image.jpg');
