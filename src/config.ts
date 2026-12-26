export {BUSINESS} from './lib/business';

/** Preview copy (GitHub Pages): not indexed, and the drafts still waiting for the client's approval are shown and labeled. */
export const IS_PREVIEW = import.meta.env.PUBLIC_NOINDEX === 'true';

/**
 * Home hero background clip (round 2): 9.8 s of the client's wedding film (originales/gic_events.mp4: 197.0–197.8 s, candle tables,
 * then 199.5–208.5 s, reception decor; the invitation card with text and the posed team photo are left out), 1280×720 H.264
 * without audio (crf 28, veryfast), ≈ 0.9 MB, and its first frame as poster. Paths are relative to public/.
 * PUBLIC_HERO_VIDEO_URL (written by `npm run media:inicial`) serves the clip from R2 instead: only that route answers byte ranges,
 * which iPhones need to play a video.
 */
export const HERO_VIDEO = {src: import.meta.env.PUBLIC_HERO_VIDEO_URL || '/video/hero.mp4', poster: '/video/hero-poster.jpg'} as const;

/**
 * Full work video of the home section "Nuestro trabajo en video" (WorkVideo.astro): a YouTube link (watch, youtu.be,
 * shorts or embed) or an MP4 URL. Empty → the section is hidden.
 * - Local development: the compressed 720p file in originales/ (git-ignored, never deployed).
 * - Production: PUBLIC_VIDEO_URL, the address in R2 that `npm run media:inicial` prints, or a YouTube link.
 */
export const VIDEO_URL: string =
	import.meta.env.PUBLIC_VIDEO_URL || (import.meta.env.DEV ? `${import.meta.env.BASE_URL.replace(/\/$/, '')}/originales/gic-events-720p.mp4` : '');

export type VideoSource = {kind: 'youtube'; id: string; embedUrl: string} | {kind: 'mp4'; src: string} | {kind: 'none'};

/** Classifies a video URL as YouTube or MP4. */
export const parseVideoUrl = (url: string): VideoSource => {
	if (!url) return {kind: 'none'};
	const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
	if (yt) {
		const id = yt[1];
		return {kind: 'youtube', id, embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`};
	}
	return {kind: 'mp4', src: url};
};
