import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { getCollection, type CollectionEntry } from "astro:content";
import {
	allTags,
	postSlug,
	postsForTag,
	publishProblems,
	tagSlug,
} from "./publishable";

export type Post = CollectionEntry<"posts">;

export { allTags, postSlug, postsForTag, tagSlug };

export function postUrl(entry: Post): string {
	return `/blog/${postSlug(entry)}/`;
}

// View transitions need a unique CSS identifier, so use the whole slug
// under a letter prefix: a slug starting with a digit is not a valid
// identifier, and the last part alone repeats when posts share a name.
export function transitionName(entry: Post): string {
	return `post-${postSlug(entry).replaceAll("/", "-")}`;
}

// Every markdown file in the posts folder, in any letter case: the content
// loader reads only lower-case .md, so this is how a .MD gets found and
// reported instead of being left out without a word.
function postFiles(): string[] {
	const root = "src/content/posts";
	return readdirSync(root, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile() && /\.md$/i.test(entry.name))
		.map((entry) => {
			const path = relative(root, join(entry.parentPath, entry.name));
			return `${root}/${path.split(sep).join("/")}`;
		});
}

// Drafts are left out of a normal build, and shown while writing
// locally (dev server, or BUILD_DRAFTS=true), as the old site did.
export async function getPosts(): Promise<Post[]> {
	const includeDrafts = import.meta.env.DEV || process.env.BUILD_DRAFTS === "true";
	const posts = (await getCollection("posts")).filter(
		(post) => includeDrafts || !post.data.draft,
	);
	const problems = publishProblems(posts, postFiles());
	if (problems.length > 0) {
		throw new Error(
			`Posts cannot be published:\n${problems.map((problem) => `  - ${problem}`).join("\n")}`,
		);
	}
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
	if (post.data.description && post.data.description !== post.data.title) {
		return post.data.description;
	}
	return post.data.title;
}
