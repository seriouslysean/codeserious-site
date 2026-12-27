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

// View transitions need a unique CSS identifier, so use the whole slug
// under a letter prefix: a slug starting with a digit is not a valid
// identifier, and the last part alone repeats when posts share a name.
export function transitionName(entry: Post): string {
	return `post-${postSlug(entry).replaceAll("/", "-")}`;
}

// Drafts are left out of a normal build, and shown while writing
// locally (dev server, or BUILD_DRAFTS=true), as the old site did.
export async function getPosts(): Promise<Post[]> {
	const includeDrafts = import.meta.env.DEV || process.env.BUILD_DRAFTS === "true";
	const posts = await getCollection("posts", { content: true });
	return posts
		.filter((post) => includeDrafts || !post.data.draft)
		.toSorted((a, b) => b.data.date.getTime() - a.data.date.getTime());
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
	if (post.data.description && post.data.description !== post.data.title) {
		return post.data.description;
	}
	return post.data.title;
}

// Tag addresses are slugified the way the old site did: lower case,
// anything that is not a letter, digit or hyphen becomes a hyphen.
// "Web Dev" is /tags/web-dev/, "c#" is /tags/c/, "c/c++" is /tags/c-c/.
export function tagSlug(tag: string): string {
	return tag
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");
}

export function allTags(posts: Post[]): string[] {
	return [...new Set(posts.flatMap((post) => post.data.tags))].toSorted();
}

export function postsForTag(posts: Post[], tag: string): Post[] {
	return posts.filter((post) => post.data.tags.includes(tag));
}
