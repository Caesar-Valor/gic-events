/** Business data shown on the site (not translated). */
export const BUSINESS = {
	email: 'info@gic-events.com',
	whatsappDisplay: '+1 829 562 4787',
	whatsappNumber: '18295624787',
	instagramUrl: 'https://instagram.com/gic.events',
	// TODO(cliente): Facebook link.
	facebookUrl: '',
} as const;

/**
 * Home hero layout (owner is trying both):
 * - 'split': the candles photo whole (vertical) beside the GIC wordmark on champán (HeroSplit.astro);
 * - 'full': the full-width photo with the header over it (Hero.astro).
 */
export const HERO_LAYOUT: 'split' | 'full' = 'split';

/**
 * Promo video shown in the lightbox: a YouTube link (watch, youtu.be, shorts or embed) or an MP4 URL.
 * - Local development: the compressed 720p file in originales/ (git-ignored, never deployed).
 * - Phase 5: MP4 on R2 → set PUBLIC_VIDEO_URL.
 * - Later: the client's YouTube link. TODO(cliente): YouTube channel.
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
