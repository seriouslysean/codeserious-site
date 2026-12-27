import type { APIRoute } from "astro";
import { allTags, getPosts, htmlDate, postUrl, tagSlug } from "../lib/posts";
import { site } from "../lib/site";
import { escapeXml } from "../lib/feed";

export const prerender = true;

export const GET: APIRoute = async () => {
	const posts = await getPosts();
	const urls: { loc: string; lastmod?: string }[] = [
		{ loc: `${site.url}/` },
		...posts.map((post) => ({
			loc: `${site.url}${postUrl(post)}`,
			lastmod: htmlDate(post.data.date),
		})),
		{ loc: `${site.url}/blog/` },
		{ loc: `${site.url}/about/` },
		{ loc: `${site.url}/tags/` },
		...allTags(posts).map((tag) => ({ loc: `${site.url}/tags/${tagSlug(tag)}/` })),
	];

	const body = `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
	.map(
		({ loc, lastmod }) =>
			`	<url>\n		<loc>${escapeXml(loc)}</loc>${lastmod ? `\n		<lastmod>${lastmod}</lastmod>` : ""}\n	</url>`,
	)
	.join("\n")}
</urlset>
`;

	return new Response(body, {
		headers: { "Content-Type": "application/xml; charset=utf-8" },
	});
};
