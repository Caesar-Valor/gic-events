/**
 * Self-hosted brand fonts (Fontsource static files, latin subset, only the weights the design uses). Round 4: the two
 * typefaces of the GIC brand board, nothing else.
 * - Outfit 300: titles, statements, the changing word and accent words;
 * - Inter 400/500: text, labels, menu, buttons and forms; Inter 400 italic: testimonial quotes only.
 */
import outfit300 from '@fontsource/outfit/files/outfit-latin-300-normal.woff2?url';
import inter400 from '@fontsource/inter/files/inter-latin-400-normal.woff2?url';
import inter400i from '@fontsource/inter/files/inter-latin-400-italic.woff2?url';
import inter500 from '@fontsource/inter/files/inter-latin-500-normal.woff2?url';

type Face = {family: string; src: string; weight: number; style?: 'normal' | 'italic'; preload?: boolean};

const FACES: Face[] = [
	{family: 'Outfit', src: outfit300, weight: 300, preload: true},
	{family: 'Inter', src: inter400, weight: 400, preload: true},
	{family: 'Inter', src: inter400i, weight: 400, style: 'italic'},
	{family: 'Inter', src: inter500, weight: 500},
];

/** @font-face rules for every brand font. */
export const fontFaceCss = FACES.map(
	(f) => `@font-face{font-family:'${f.family}';font-style:${f.style ?? 'normal'};font-display:swap;font-weight:${f.weight};src:url(${f.src}) format('woff2');}`,
).join('');

/** Files worth a <link rel="preload"> (hero line + body text). */
export const preloadFonts = FACES.filter((f) => f.preload).map((f) => f.src);
