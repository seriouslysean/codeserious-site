import type { APIRoute } from "astro";
import { getPosts, postUrl } from "../../lib/posts";
import { site } from "../../lib/site";
import { escapeContentHtml, escapeXml, postHtml, rfc3339 } from "../../lib/feed";

export const prerender = true;

export const GET: APIRoute = async () => {
	const posts = await getPosts();
	const entries = await Promise.all(
		posts.map(async (post) => {
			const url = `${site.url}${postUrl(post)}`;
			return `	<entry>
		<title>${escapeXml(post.data.title)}</title>
		<link href="${url}"/>
		<updated>${rfc3339(post.data.date)}</updated>
		<id>${url}</id>
		<content type="html">${escapeContentHtml(await postHtml(post))}</content>
	</entry>`;
		}),
	);

	const body = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
	<title>${escapeXml(site.title)}</title>
	<subtitle>${escapeXml(site.description)}</subtitle>
	<link href="${site.url}/feed/feed.xml" rel="self"/>
	<link href="${site.url}"/>
	<updated>${rfc3339(posts[0].data.date)}</updated>
	<id>${site.url}</id>
	<author>
		<name>${escapeXml(site.author.name)}</name>
		<email>${escapeXml(site.author.email)}</email>
	</author>
${entries.join("\n")}
</feed>
`;

	return new Response(body, {
		headers: { "Content-Type": "application/xml; charset=utf-8" },
	});
};
