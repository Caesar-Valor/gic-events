// Vectorizes the GIC logos with potrace and writes recolorable SVGs (fill="currentColor").
// Source priority: official client material (material-cliente/) → provisional logos from the current site.
// Usage: npm run logo
import {existsSync} from 'node:fs';
import {writeFile} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import potrace from 'potrace';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'src/assets/logo');

/** name → candidate sources, first existing one wins */
const LOGOS = {
	// logo-oscuro (dark on white) traces cleanly; logo-claro is light gray on white and is only a fallback.
	'gic-wordmark': ['material-cliente/logo-oscuro.png', 'material-cliente/logo-claro.png', 'src/assets/logos-provisionales/logo.png'],
	'gic-laurel': ['src/assets/logos-provisionales/logo-black.png'], // not in the official material yet: TODO(cliente)
};

const trace = (buffer) =>
	new Promise((resolve, reject) =>
		potrace.trace(buffer, {threshold: 160, turdSize: 4, optTolerance: 0.2, color: '#000000'}, (err, svg) => (err ? reject(err) : resolve(svg))),
	);

for (const [name, candidates] of Object.entries(LOGOS)) {
	const src = candidates.map((c) => path.join(root, c)).find((c) => existsSync(c));
	if (!src) throw new Error(`No source found for ${name}`);
	// Flatten on white, trim the empty margin, grayscale, and upscale small sources for smoother curves.
	const meta = await sharp(src).metadata();
	const scale = Math.max(1, Math.ceil(3000 / (meta.width ?? 3000)));
	const prepared = await sharp(src)
		.flatten({background: '#ffffff'})
		.trim({threshold: 20})
		.grayscale()
		.normalise() // stretch contrast so light logos (e.g. gray on white) still cross the threshold
		.resize({width: (meta.width ?? 1000) * scale, kernel: 'lanczos3'})
		.png()
		.toBuffer();
	const {width, height} = await sharp(prepared).metadata();
	let svg = await trace(prepared);
	svg = svg
		.replace(/<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" fill="currentColor">`)
		.replace(/ fill="#000000"/g, '')
		.replace(/stroke="none"/g, '');
	if (!/ d="[^"]{20,}"/.test(svg)) throw new Error(`Tracing ${path.relative(root, src)} produced an empty path`);
	await writeFile(path.join(out, `${name}.svg`), svg);
	console.log(`✔ ${name}.svg  ← ${path.relative(root, src)}  (${width}×${height})`);
}
