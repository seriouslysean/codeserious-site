import type { APIRoute } from "astro";
import { getPosts, postUrl } from "../../lib/posts";
import { site } from "../../lib/site";
import { postHtml, rfc3339 } from "../../lib/feed";

export const prerender = true;

export const GET: APIRoute = async () => {
	const posts = await getPosts();
	const items = await Promise.all(
		posts.map(async (post) => {
			const url = `${site.url}${postUrl(post)}`;
			return {
				id: url,
				url,
				title: post.data.title,
				content_html: await postHtml(post),
				date_published: rfc3339(post.data.date),
			};
		}),
	);

	const body = JSON.stringify(
		{
			version: "https://jsonfeed.org/version/1.1",
			title: site.title,
			language: site.language,
			home_page_url: site.url,
			feed_url: `${site.url}/feed/feed.json`,
			description: site.description,
			author: { name: site.author.name, url: site.author.url },
			items,
		},
		null,
		"\t",
	);

	return new Response(body, {
		headers: { "Content-Type": "application/json; charset=utf-8" },
	});
};
