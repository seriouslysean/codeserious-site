import assert from "node:assert/strict";
import { test } from "node:test";
import {
	allTags,
	postSlug,
	postsForTag,
	publishProblems,
	tagSlug,
} from "../src/lib/publishable.ts";

function post(id, { body = "Some text.", tags = [], html = "<p>Some text.</p>" } = {}) {
	return {
		id,
		filePath: `src/content/posts/${id}.md`,
		body,
		rendered: { html },
		data: { tags },
	};
}

test("posts that can be published raise no problems", () => {
	const posts = [
		post("2023/hello-world", { tags: ["github"] }),
		post("2023/automatic-version-bumps", { tags: ["github", "Web Dev"] }),
	];
	assert.deepEqual(publishProblems(posts, posts.map((p) => p.filePath)), []);
});

test("a file ending in .MD is named, since the loader never reads it", () => {
	const files = [
		"src/content/posts/2023/notes.MD",
		"src/content/posts/2023/upper/index.md",
	];
	const problems = publishProblems([], files);
	assert.equal(problems.length, 1);
	assert.match(problems[0], /^src\/content\/posts\/2023\/notes\.MD: /);
	assert.match(problems[0], /\.md \(lower case\)/);
});

test("a post with no text after the front matter is named", () => {
	const problems = publishProblems(
		[post("2023/empty", { body: "", html: "" }), post("2023/blank", { body: " \n\t", html: "" })],
		[],
	);
	assert.equal(problems.length, 2);
	assert.match(problems[0], /^src\/content\/posts\/2023\/blank\.md: no text/);
	assert.match(problems[1], /^src\/content\/posts\/2023\/empty\.md: no text/);
});

test("a post whose text renders to no HTML is named", () => {
	const problems = publishProblems(
		[post("2023/ref", { body: "[ref]: /target", html: "" })],
		[],
	);
	assert.equal(problems.length, 1);
	assert.match(problems[0], /^src\/content\/posts\/2023\/ref\.md: .*renders to no HTML/);
});

test("a tag with no address is named with its post", () => {
	const problems = publishProblems([post("2023/signs", { tags: ["+++"] })], []);
	assert.equal(problems.length, 1);
	assert.match(problems[0], /^src\/content\/posts\/2023\/signs\.md: /);
	assert.match(problems[0], /tag "\+\+\+" has no address/);
});

test("tags that would share a page name both tags and both posts", () => {
	const problems = publishProblems(
		[post("2023/csharp", { tags: ["c#"] }), post("2023/cplusplus", { tags: ["c++"] })],
		[],
	);
	assert.equal(problems.length, 1);
	assert.match(problems[0], /"c#" \(src\/content\/posts\/2023\/csharp\.md\)/);
	assert.match(problems[0], /"c\+\+" \(src\/content\/posts\/2023\/cplusplus\.md\)/);
	assert.match(problems[0], /\/tags\/c\//);
});

test("one tag on several posts is not a problem", () => {
	const posts = [
		post("2023/one", { tags: ["c++"] }),
		post("2023/two", { tags: ["c++"] }),
	];
	assert.deepEqual(publishProblems(posts, []), []);
});

test("posts that would share an address are named with both files", () => {
	const problems = publishProblems(
		[post("2023/foo"), post("2023/foo/foo")],
		[],
	);
	assert.equal(problems.length, 1);
	assert.match(problems[0], /src\/content\/posts\/2023\/foo\.md/);
	assert.match(problems[0], /src\/content\/posts\/2023\/foo\/foo\.md/);
	assert.match(problems[0], /\/blog\/2023\/foo\//);
});

test("postSlug drops a repeated folder name", () => {
	assert.equal(postSlug({ id: "2023/hello-world" }), "2023/hello-world");
	assert.equal(
		postSlug({ id: "2023/automatic-version-bumps/automatic-version-bumps" }),
		"2023/automatic-version-bumps",
	);
});

test("tagSlug keeps the addresses the old site had", () => {
	assert.equal(tagSlug("Web Dev"), "web-dev");
	assert.equal(tagSlug("c#"), "c");
	assert.equal(tagSlug("c++"), "c");
	assert.equal(tagSlug("c/c++"), "c-c");
	assert.equal(tagSlug("+++"), "");
});

test("tags are listed once, sorted, and matched by exact name", () => {
	const posts = [
		post("2023/one", { tags: ["github", "Web Dev"] }),
		post("2023/two", { tags: ["github"] }),
	];
	assert.deepEqual(allTags(posts), ["Web Dev", "github"]);
	assert.deepEqual(
		postsForTag(posts, "github").map((p) => p.id),
		["2023/one", "2023/two"],
	);
});
