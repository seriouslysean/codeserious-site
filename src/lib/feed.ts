import { readFile } from "node:fs/promises";
import path from "node:path";
import { marked } from "marked";
import type { Post } from "./posts";

function stripFrontmatter(raw: string): string {
	if (!raw.startsWith("---")) return raw;
	const end = raw.indexOf("\n---", 3);
	return end === -1 ? raw : raw.slice(end + 4);
}

// The feed embeds each post as HTML. Astro's render() returns a component,
// not a string, so the feed renders the post's markdown itself at build time.
export async function postHtml(entry: Post): Promise<string> {
	const file = path.join(process.cwd(), "src", "content", "posts", `${entry.id}.md`);
	const html = await marked.parse(stripFrontmatter(await readFile(file, "utf8")));
	return typeof html === "string" ? html : await html;
}

export function rfc3339(date: Date): string {
	return date.toISOString().replace(/\.\d{3}Z$/, "+00:00");
}

// Embedded post HTML keeps its tags, but a bare & in a link would break the
// XML. Escape only & that does not already start an entity.
export function escapeContentHtml(value: string): string {
	return value
		.replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g, "&amp;")
		.replace(/<(img|br|hr|input|meta|link)([^>]*?)(?<!\/)>/g, "<$1$2 />");
}

export function escapeXml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}
