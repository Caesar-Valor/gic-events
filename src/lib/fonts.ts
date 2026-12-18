/**
 * Self-hosted brand fonts (Fontsource static files, latin subset, only the weights the design uses):
 * EB Garamond 400 (+ 400 italic) for display titles (Cormorant Garamond was tried: its acute accents sit off-center), Outfit 300/400 for small UI headings,
 * Inter 400/500 for text.
 */
import garamond400 from '@fontsource/eb-garamond/files/eb-garamond-latin-400-normal.woff2?url';
import garamond400i from '@fontsource/eb-garamond/files/eb-garamond-latin-400-italic.woff2?url';
import outfit300 from '@fontsource/outfit/files/outfit-latin-300-normal.woff2?url';
import outfit400 from '@fontsource/outfit/files/outfit-latin-400-normal.woff2?url';
import inter400 from '@fontsource/inter/files/inter-latin-400-normal.woff2?url';
import inter500 from '@fontsource/inter/files/inter-latin-500-normal.woff2?url';

type Face = {family: string; src: string; weight: number; style?: 'normal' | 'italic'; preload?: boolean};

const FACES: Face[] = [
	{family: 'EB Garamond', src: garamond400, weight: 400, preload: true},
	{family: 'EB Garamond', src: garamond400i, weight: 400, style: 'italic'},
	{family: 'Outfit', src: outfit300, weight: 300},
	{family: 'Outfit', src: outfit400, weight: 400},
	{family: 'Inter', src: inter400, weight: 400, preload: true},
	{family: 'Inter', src: inter500, weight: 500},
];

/** @font-face rules for every brand font. */
export const fontFaceCss = FACES.map(
	(f) => `@font-face{font-family:'${f.family}';font-style:${f.style ?? 'normal'};font-display:swap;font-weight:${f.weight};src:url(${f.src}) format('woff2');}`,
).join('');

/** Files worth a <link rel="preload"> (hero heading + body text). */
export const preloadFonts = FACES.filter((f) => f.preload).map((f) => f.src);
