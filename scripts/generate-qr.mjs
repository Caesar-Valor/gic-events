// Printable QR code of the catalog (quote 003-2026): docs/catalogo-qr.svg and docs/catalogo-qr.png (1024 px).
// Chocolate on marfil, high error correction (H: still reads with up to 30 % of it damaged or covered),
// and "Catálogo · GIC Events" under it in Newsreader italic, drawn as outlines so the SVG needs no font.
// Usage: npm run qr
//        CATALOGO_URL=https://gicevents.com.do/catalogo npm run qr   (TODO(cliente): regenerate with the final domain)
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import opentype from 'opentype.js';
import QRCode from 'qrcode';
import sharp from 'sharp';

/** Address the QR opens. Today: the GitHub Pages preview. */
const CATALOGO_URL = process.env.CATALOGO_URL || 'https://caesar-valor.github.io/gic-events/catalogo';
const LABEL = 'Catálogo · GIC Events';

const root = path.resolve(import.meta.dirname, '..');
const CHOCOLATE = '#54483B';
const MARFIL = '#F2F2F2';
const SIZE = 1024; // square canvas, px
const QR_BOX = 780; // QR with its 4-module quiet zone
const TOP = 56;

// --- QR modules as one path (each dark module a 1×1 square in module units, then scaled).
const qr = QRCode.create(CATALOGO_URL, {errorCorrectionLevel: 'H'});
const n = qr.modules.size;
const quiet = 4;
const unit = QR_BOX / (n + 2 * quiet);
let d = '';
for (let y = 0; y < n; y++) {
	for (let x = 0; x < n; x++) if (qr.modules.get(x, y)) d += `M${x + quiet} ${y + quiet}h1v1h-1z`;
}
const qrLeft = (SIZE - QR_BOX) / 2;

// --- Label as outlines (Newsreader 300 italic, the "GIC Events" line of the catalog page), centered under the QR.
const fontFile = path.join(root, 'node_modules/@fontsource/newsreader/files/newsreader-latin-300-italic.woff');
const buf = await readFile(fontFile);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const fontSize = 58;
const width = font.getAdvanceWidth(LABEL, fontSize);
const baseline = TOP + QR_BOX + 96;
const label = font.getPath(LABEL, (SIZE - width) / 2, baseline, fontSize).toPathData(2);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
<title>${LABEL}: ${CATALOGO_URL}</title>
<rect width="${SIZE}" height="${SIZE}" fill="${MARFIL}"/>
<path transform="translate(${qrLeft} ${TOP}) scale(${unit.toFixed(4)})" fill="${CHOCOLATE}" shape-rendering="crispEdges" d="${d}"/>
<path fill="${CHOCOLATE}" d="${label}"/>
</svg>
`;

const out = path.join(root, 'docs');
await mkdir(out, {recursive: true});
await writeFile(path.join(out, 'catalogo-qr.svg'), svg);
await sharp(Buffer.from(svg)).png().toFile(path.join(out, 'catalogo-qr.png'));
console.log(`QR (${n}×${n} modules, level H) → docs/catalogo-qr.svg, docs/catalogo-qr.png\n${CATALOGO_URL}`);
