export function extractYouTubeId(url: string): string | null {
	try {
		const parsed = new URL(url);
		if (parsed.hostname.includes('youtu.be')) {
			const id = parsed.pathname.replace(/^\//, '').split('/')[0];
			return id || null;
		}
		if (parsed.hostname.includes('youtube.com')) {
			if (parsed.pathname === '/watch') return parsed.searchParams.get('v');
			const match = parsed.pathname.match(/^\/(embed|shorts|live)\/([^/?]+)/);
			if (match?.[2]) return match[2];
		}
	} catch {
		// ignore invalid URL
	}
	return null;
}

export function getThumbnailFromValues(youtubeUrl: string, coverImage: string | null | undefined): string | null {
	if (coverImage?.trim()) return coverImage.trim();
	const id = extractYouTubeId(youtubeUrl);
	return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}
