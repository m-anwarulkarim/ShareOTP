export function parseCodeAndLink(value: string | null): { code: string | null; link: string | null } {
	if (!value) return { code: null, link: null };
	const urlMatch = value.match(/https?:\/\/\S+/);
	if (urlMatch) {
		const link = urlMatch[0];
		const beforeUrl = value.slice(0, urlMatch.index).replace(/,\s*$/, '').trim();
		return { code: beforeUrl || null, link };
	}
	return { code: value.trim() || null, link: null };
}
