// Builds the repeatable monogram pattern (round 2) from the client's print pattern, without redrawing anything:
// one capsule with its GC monogram is cut from material-cliente/Patron-Impresion-19.png, traced with potrace and laid out
// in a tile with the same stagger as the original (columns 298.4 px apart, rows 429.6 px, every other column half a row
// lower; the capsule is 199 × 330 px). The SVG is black: the site uses it as a CSS mask and colors it there.
// The -lino copy is already colored (lino, 70 %) for the page background: a page-high mask is too heavy for phones.
// Output: src/assets/patterns/gic-capsulas.svg (tile), gic-capsulas-lino.svg (colored tile) and src/assets/patterns/gic-capsula.svg (one capsule).
// Usage: npm run pattern
import {writeFile} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import potrace from 'potrace';

const root = path.resolve(import.meta.dirname, '..');
const src = path.join(root, 'material-cliente/Patron-Impresion-19.png');
const out = path.join(root, 'src/assets/patterns');

// Measured on the 2252 px source (dark-pixel runs): first whole capsule of the second column.
const CAPSULE = {left: 255, top: 371, width: 199, height: 330};
const PITCH_X = 298.4;
const PITCH_Y = 429.6;
const MARGIN = 4; // px around the capsule so the outline is not clipped
const SCALE = 3; // upscale before tracing for smoother curves

const box = {left: CAPSULE.left - MARGIN, top: CAPSULE.top - MARGIN, width: CAPSULE.width + 2 * MARGIN, height: CAPSULE.height + 2 * MARGIN};
const prepared = await sharp(src)
	.flatten({background: '#ffffff'})
	.extract(box)
	.grayscale()
	.normalise() // the thin outline is light gray: stretch it so it crosses the threshold
	.resize({width: box.width * SCALE, kernel: 'lanczos3'})
	.png()
	.toBuffer();

const svg = await new Promise((resolve, reject) =>
	potrace.trace(prepared, {threshold: 200, turdSize: 8, optTolerance: 0.3, color: '#000000'}, (err, s) => (err ? reject(err) : resolve(s))),
);
// Whole units of the traced image (1/3 px of the source): invisible at the 50–70 px the capsule is shown.
const d = [...svg.matchAll(/ d="([^"]+)"/g)]
	.map((m) => m[1])
	.join(' ')
	.replace(/-?\d*\.\d+/g, (n) => String(Math.round(Number(n))))
	.replace(/\s*([A-Za-z])\s*/g, '$1')
	.replace(/\s*,\s*/g, ',')
	.replace(/\s{2,}/g, ' ')
	.trim();

const vw = box.width * SCALE;
const vh = box.height * SCALE;
const r = (n) => Math.round(n * 10) / 10;
const symbol = `<symbol id="c" viewBox="0 0 ${vw} ${vh}"><path d="${d}"/></symbol>`;

// Tile = two columns × one row. Gaps are split evenly around each capsule.
const gapX = (PITCH_X - CAPSULE.width) / 2;
const gapY = (PITCH_Y - CAPSULE.height) / 2;
const place = (x, y) => `<use href="#c" x="${r(x - MARGIN)}" y="${r(y - MARGIN)}" width="${box.width}" height="${box.height}"/>`;
const colB = PITCH_X + gapX;
const colBTop = gapY + PITCH_Y / 2;
const tile = [
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(PITCH_X * 2)} ${r(PITCH_Y)}">`,
	symbol,
	place(gapX, gapY),
	place(colB, colBTop),
	place(colB, colBTop - PITCH_Y), // the lower capsule of column B wraps to the top of the tile
	'</svg>',
].join('');
const single = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}"><path d="${d}"/></svg>`;

await writeFile(path.join(out, 'gic-capsulas.svg'), tile + '\n');
await writeFile(path.join(out, 'gic-capsulas-lino.svg'), tile.replace('<svg ', '<svg fill="#e2dfd8" fill-opacity="0.7" ') + '\n');
await writeFile(path.join(out, 'gic-capsula.svg'), single + '\n');
console.log(`✔ gic-capsulas.svg (${(tile.length / 1024).toFixed(1)} KB) and its lino copy, gic-capsula.svg (${(single.length / 1024).toFixed(1)} KB)`);
