/** The 11-character id of a YouTube link (watch, youtu.be, shorts, embed or live), or null. */
export function youtubeId(link: string): string | null {
	let url: URL;
	try {
		url = new URL(/^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`);
	} catch {
		return null;
	}
	const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
	const parts = url.pathname.split('/').filter(Boolean);
	let id: string | null | undefined = null;
	if (host === 'youtu.be') id = parts[0];
	else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
		if (parts[0] === 'watch') id = url.searchParams.get('v');
		else if (['shorts', 'embed', 'live'].includes(parts[0] ?? '')) id = parts[1];
	}
	return id && /^[\w-]{11}$/.test(id) ? id : null;
}
