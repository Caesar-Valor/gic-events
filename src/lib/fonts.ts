/**
 * Self-hosted brand fonts (Fontsource static files, latin subset, only the weights the design uses).
 * Home redesign after the reference video (docs/rediseno/referencia-video/):
 * - Newsreader 200 for the thin uppercase display titles, 300 italic for the changing word, statements and quotes;
 * - Montserrat 300/400/500 for text, small spaced labels and buttons;
 * - Mrs Saint Delafield (script) for short handwritten touches only: the word above each card, couple names, "¿Conversamos?".
 */
import newsreader200 from '@fontsource/newsreader/files/newsreader-latin-200-normal.woff2?url';
import newsreader300i from '@fontsource/newsreader/files/newsreader-latin-300-italic.woff2?url';
import montserrat300 from '@fontsource/montserrat/files/montserrat-latin-300-normal.woff2?url';
import montserrat400 from '@fontsource/montserrat/files/montserrat-latin-400-normal.woff2?url';
import montserrat500 from '@fontsource/montserrat/files/montserrat-latin-500-normal.woff2?url';
import script400 from '@fontsource/mrs-saint-delafield/files/mrs-saint-delafield-latin-400-normal.woff2?url';

type Face = {family: string; src: string; weight: number; style?: 'normal' | 'italic'; preload?: boolean};

const FACES: Face[] = [
	{family: 'Newsreader', src: newsreader200, weight: 200, preload: true},
	{family: 'Newsreader', src: newsreader300i, weight: 300, style: 'italic'},
	{family: 'Montserrat', src: montserrat300, weight: 300, preload: true},
	{family: 'Montserrat', src: montserrat400, weight: 400},
	{family: 'Montserrat', src: montserrat500, weight: 500},
	{family: 'Mrs Saint Delafield', src: script400, weight: 400},
];

/** @font-face rules for every brand font. */
export const fontFaceCss = FACES.map(
	(f) => `@font-face{font-family:'${f.family}';font-style:${f.style ?? 'normal'};font-display:swap;font-weight:${f.weight};src:url(${f.src}) format('woff2');}`,
).join('');

/** Files worth a <link rel="preload"> (hero line + body text). */
export const preloadFonts = FACES.filter((f) => f.preload).map((f) => f.src);
