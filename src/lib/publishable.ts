// Which posts can be published, and the addresses they get. Nothing here
// imports Astro, so these rules can be tested with plain Node.

export interface PublishablePost {
	id: string;
	filePath: string;
	body?: string;
	rendered?: { html?: string } | null;
	data: { tags: string[] };
}

// A post file whose name repeats its folder (automatic-version-bumps/
// automatic-version-bumps.md) keeps the old address, which drops the repeat.
export function postSlug(entry: { id: string }): string {
	const parts = entry.id.split("/");
	if (parts.length > 1 && parts[parts.length - 1] === parts[parts.length - 2]) {
		parts.pop();
	}
	return parts.join("/");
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

export function allTags<T extends { data: { tags: string[] } }>(posts: T[]): string[] {
	return [...new Set(posts.flatMap((post) => post.data.tags))].toSorted();
}

export function postsForTag<T extends { data: { tags: string[] } }>(posts: T[], tag: string): T[] {
	return posts.filter((post) => post.data.tags.includes(tag));
}

// Every reason the posts cannot be published, one line each. `files` holds
// every markdown file in the posts folder: the content loader only reads
// lower-case .md, so a file it never saw (such as a .MD) is found here.
export function publishProblems(posts: PublishablePost[], files: string[] = []): string[] {
	const problems: string[] = [];
	const ordered = posts.toSorted((a, b) => a.filePath.localeCompare(b.filePath));

	// The loader would leave a .MD out without a word, so name it here.
	for (const file of [...new Set(files)].toSorted()) {
		if (/\.md$/i.test(file) && !file.endsWith(".md")) {
			problems.push(`${file}: the file name must end in .md (lower case), or the post is not read`);
		}
	}

	const byAddress = new Map<string, string[]>();
	const byTagSlug = new Map<string, Map<string, Set<string>>>();

	for (const post of ordered) {
		if (!post.body?.trim()) {
			problems.push(`${post.filePath}: no text after the front matter`);
		} else if (post.rendered && !post.rendered.html?.trim()) {
			// A body can be there and still render to nothing, as with a
			// lone reference definition; the feed would fail on it later.
			problems.push(
				`${post.filePath}: the text after the front matter renders to no HTML`,
			);
		}

		const address = postSlug(post);
		byAddress.set(address, [...(byAddress.get(address) ?? []), post.filePath]);

		for (const tag of post.data.tags) {
			const slug = tagSlug(tag);
			if (!slug) {
				problems.push(
					`${post.filePath}: tag "${tag}" has no address; a tag page only keeps a–z letters and 0–9 digits`,
				);
				continue;
			}
			const tags = byTagSlug.get(slug) ?? new Map<string, Set<string>>();
			byTagSlug.set(slug, tags);
			const tagged = tags.get(tag) ?? new Set<string>();
			tags.set(tag, tagged);
			tagged.add(post.filePath);
		}
	}

	for (const [address, sharing] of byAddress) {
		if (sharing.length > 1) {
			problems.push(`${listed(sharing)} would share the address /blog/${address}/`);
		}
	}

	for (const [slug, tags] of byTagSlug) {
		if (tags.size > 1) {
			const parts = [...tags].map(([tag, tagged]) => `"${tag}" (${listed([...tagged])})`);
			problems.push(`tags ${listed(parts)} would share the page /tags/${slug}/`);
		}
	}

	return problems;
}

function listed(items: string[]): string {
	if (items.length <= 1) return items.join("");
	return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
