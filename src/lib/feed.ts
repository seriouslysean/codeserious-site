import { site } from "./site";
import type { Post } from "./posts";

// The feed embeds each post as HTML. Astro keeps the rendered HTML on
// each entry (getCollection with content), so the feed uses that
// instead of rendering the markdown itself.
export function postHtml(entry: Post): string {
	if (!entry.rendered?.html) {
		throw new Error(`No rendered HTML for ${entry.id}; load posts with content`);
	}
	return absolutizeHtml(entry.rendered.html);
}

// Feed readers cannot resolve relative addresses, so every
// root-relative href and src becomes a full address.
export function absolutizeHtml(html: string): string {
	return html.replace(
		/\b(href|src|poster)=(["'])(\/(?!\/)[^"']*)\2/g,
		(_match, attr, quote, path) => `${attr}=${quote}${site.url}${path}${quote}`,
	);
}

export function rfc3339(date: Date): string {
	return date.toISOString().replace(/\.\d{3}Z$/, "+00:00");
}

export function escapeXml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}
