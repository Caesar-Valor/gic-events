/**
 * Self-hosted fonts per theme (Fontsource files, latin subset).
 * Only the active theme's @font-face rules are emitted, so production never downloads both themes' fonts.
 * In development both sets are emitted so `?tema=marca` can switch live.
 */
import ebGaramond from '@fontsource-variable/eb-garamond/files/eb-garamond-latin-wght-normal.woff2?url';
import ebGaramondItalic from '@fontsource-variable/eb-garamond/files/eb-garamond-latin-wght-italic.woff2?url';
import prompt300 from '@fontsource/prompt/files/prompt-latin-300-normal.woff2?url';
import prompt400 from '@fontsource/prompt/files/prompt-latin-400-normal.woff2?url';
import prompt400Italic from '@fontsource/prompt/files/prompt-latin-400-italic.woff2?url';
import prompt500 from '@fontsource/prompt/files/prompt-latin-500-normal.woff2?url';
import prompt600 from '@fontsource/prompt/files/prompt-latin-600-normal.woff2?url';
import inter from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
import interItalic from '@fontsource-variable/inter/files/inter-latin-wght-italic.woff2?url';
import outfit from '@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2?url';
import playwrite from '@fontsource/playwrite-mx/files/playwrite-mx-latin-400-normal.woff2?url';

export type Theme = 'web' | 'marca';
export const THEMES: readonly Theme[] = ['web', 'marca'];

type Face = {family: string; src: string; weight: string; style?: 'normal' | 'italic'; preload?: boolean};

const FACES: Record<Theme, Face[]> = {
	web: [
		{family: 'EB Garamond Variable', src: ebGaramond, weight: '400 800', preload: true},
		{family: 'EB Garamond Variable', src: ebGaramondItalic, weight: '400 800', style: 'italic'},
		{family: 'Prompt', src: prompt300, weight: '300'},
		{family: 'Prompt', src: prompt400, weight: '400', preload: true},
		{family: 'Prompt', src: prompt400Italic, weight: '400', style: 'italic'},
		{family: 'Prompt', src: prompt500, weight: '500'},
		{family: 'Prompt', src: prompt600, weight: '600'},
	],
	marca: [
		{family: 'Outfit Variable', src: outfit, weight: '100 900', preload: true},
		{family: 'Inter Variable', src: inter, weight: '100 900', preload: true},
		{family: 'Inter Variable', src: interItalic, weight: '100 900', style: 'italic'},
	],
};

/** Script font used only on the contact page phrase (both themes). */
export const SCRIPT_FACE: Face = {family: 'Playwrite MX', src: playwrite, weight: '400'};

const toCss = (f: Face) =>
	`@font-face{font-family:'${f.family}';font-style:${f.style ?? 'normal'};font-display:swap;font-weight:${f.weight};src:url(${f.src}) format('woff2');}`;

/** @font-face CSS for the given themes (+ the script font when requested). */
export const fontFaceCss = (themes: readonly Theme[], withScript = false) =>
	[...themes.flatMap((t) => FACES[t]), ...(withScript ? [SCRIPT_FACE] : [])].map(toCss).join('');

/** Files worth a <link rel="preload"> for the active theme. */
export const preloadFonts = (theme: Theme) => FACES[theme].filter((f) => f.preload).map((f) => f.src);

/** Theme compiled into this build (PUBLIC_THEME, default "web"). */
export const buildTheme = (): Theme => (import.meta.env.PUBLIC_THEME === 'marca' ? 'marca' : 'web');
