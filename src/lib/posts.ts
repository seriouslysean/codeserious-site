import { getCollection, type CollectionEntry } from "astro:content";

export type Post = CollectionEntry<"posts">;

// A post file whose name repeats its folder (automatic-version-bumps/
// automatic-version-bumps.md) keeps the old address, which drops the repeat.
export function postSlug(entry: Post): string {
	const parts = entry.id.split("/");
	if (parts.length > 1 && parts[parts.length - 1] === parts[parts.length - 2]) {
		parts.pop();
	}
	return parts.join("/");
}

export function postUrl(entry: Post): string {
	return `/blog/${postSlug(entry)}/`;
}

// View transitions need a CSS identifier, so use the last slug part.
export function transitionName(entry: Post): string {
	const parts = postSlug(entry).split("/");
	return parts[parts.length - 1];
}

export async function getPosts(): Promise<Post[]> {
	const posts = await getCollection("posts");
	return posts.toSorted((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function formatDate(date: Date): string {
	return date.toLocaleDateString("en-US", {
		month: "long",
		day: "numeric",
		year: "numeric",
		timeZone: "UTC",
	});
}

export function htmlDate(date: Date): string {
	return date.toISOString().slice(0, 10);
}

export function excerpt(post: Post): string {
	if (post.data.excerpt) return post.data.excerpt;
	if (post.data.description !== post.data.title) return post.data.description;
	return post.data.title;
}

export function allTags(posts: Post[]): string[] {
	return [...new Set(posts.flatMap((post) => post.data.tags))].toSorted();
}

export function postsForTag(posts: Post[], tag: string): Post[] {
	return posts.filter((post) => post.data.tags.includes(tag));
}
