/**
 * Background pattern for the light (marfil) sections: the GIC laurel mark (without the word "events"), small and
 * repeated on a staggered grid (one mark in the center of the tile, one split over its four corners).
 *
 * The vector laurel has thousands of curves (a vector tile would weigh ~0.5 MB), so the tile is rendered once to a
 * transparent WebP at 2× (sharp). Source: src/assets/logo/gic-laurel.svg; output: src/assets/patterns/laurel-tile.webp,
 * used by .bg-laurel (styles/base.css, URL set in BaseLayout). Colour, opacity and sizes live here.
 *
 * Run: npm run pattern
 */
import {mkdirSync, readFileSync} from 'node:fs';
import sharp from 'sharp';

const TILE = 280; // tile size in CSS px
const MARK = 72; // mark width in CSS px
const COLOR = '#c2a68a'; // caqui
const OPACITY = 0.36;
const SCALE = 2; // rendered at 2× for sharp edges on high-density screens

const svg = readFileSync('src/assets/logo/gic-laurel.svg', 'utf8');
const [vx, vy, vw, vh] = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
const d = svg.match(/ d="([^"]+)"/)[1];

// The word "events" sits under the laurel: drop the subpaths that start below 80 % of the height.
const ys = (p) => (p.match(/-?\d*\.?\d+/g) ?? []).map(Number).filter((_, i) => i % 2 === 1);
const kept = d
	.split(/(?=M)/)
	.map((p) => p.trim())
	.filter((p) => p && Math.min(...ys(p)) < vy + vh * 0.8);
const maxY = Math.max(...kept.flatMap(ys));
const markH = ((maxY - vy) * MARK) / vw;

const k = MARK / vw;
const use = (cx, cy) => `<use href="#m" transform="translate(${cx - MARK / 2} ${cy - markH / 2}) scale(${k}) translate(${-vx} ${-vy})"/>`;
const half = TILE / 2;
const tile = `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE * SCALE}" height="${TILE * SCALE}" viewBox="0 0 ${TILE} ${TILE}">
<defs><path id="m" fill-rule="evenodd" d="${kept.join(' ')}"/></defs>
<g fill="${COLOR}" fill-opacity="${OPACITY}">${[use(half, half), use(0, 0), use(TILE, 0), use(0, TILE), use(TILE, TILE)].join('')}</g>
</svg>`;

mkdirSync('src/assets/patterns', {recursive: true});
const info = await sharp(Buffer.from(tile)).webp({quality: 82, alphaQuality: 90, effort: 6}).toFile('src/assets/patterns/laurel-tile.webp');
console.log(`laurel-tile.webp: ${(info.size / 1024).toFixed(1)} KB, mark ${MARK}×${markH.toFixed(0)} px, tile ${TILE} px (${TILE * SCALE} px file)`);
