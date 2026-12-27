import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";

// Headings get an id and tabindex="-1" so a reader can link to them and the
// browser moves focus there. The old site did the same with markdown-it-anchor.
const slugify = (text) =>
	text
		.toLowerCase()
		.trim()
		.replace(/[^\w\s-]/g, "")
		.replace(/\s+/g, "-");

function headingIds() {
	const seen = new Set();
	const collectText = (node) => {
		if (node.type === "text") return node.value;
		return (node.children || []).map(collectText).join("");
	};
	const walk = (node) => {
		if (!node || typeof node !== "object") return;
		if (node.type === "element" && /^h[1-4]$/.test(node.tagName)) {
			const properties = { ...node.properties };
			if (!properties.id) {
				const base = slugify(collectText(node)) || "section";
				let slug = base;
				let n = 1;
				while (seen.has(slug)) slug = `${base}-${++n}`;
				seen.add(slug);
				properties.id = slug;
			}
			properties.tabIndex = -1;
			node.properties = properties;
		}
		for (const child of node.children || []) walk(child);
	};
	return (tree) => walk(tree);
}

// Code blocks follow the design's sample: no stock theme colors, the
// design's own pre/code rules do the coloring in light and dark. Shiki
// only tokenizes; comments become <i>, keys and keywords become <b>,
// everything else is plain text, and the per-line wrappers go.
const wrap = (tagName, value) => ({
	type: "element",
	tagName,
	properties: {},
	children: [{ type: "text", value }],
});

const isKey = (tokens, index) => {
	const next = tokens[index + 1];
	return next && next.content.trimStart().startsWith(":");
};

const KEYWORDS = new Set(
	"const let var function return if else for while do new class import from export default async await try catch throw typeof instanceof in of switch case break continue".split(" "),
);

function designCode() {
	return {
		name: "design-code",
		tokens(tokens) {
			for (const line of tokens) {
				line.forEach((token, index) => {
					if (isKey(line, index) || KEYWORDS.has(token.content.trim())) {
						token.design = "b";
					}
				});
			}
		},
		pre(node) {
			node.properties.tabIndex = 0;
			delete node.properties.style;
			delete node.properties.class;
			delete node.properties.className;
		},
		span(_node, _line, _col, _lineElement, token) {
			const trimmed = token.content.trimStart();
			if (/^(#|\/\/|\/\*)/.test(trimmed)) return wrap("i", token.content);
			if (token.design === "b") return wrap("b", token.content);
			return { type: "text", value: token.content };
		},
		root(hast) {
			const unwrapLines = (node) => {
				if (!node || typeof node !== "object") return;
				if (Array.isArray(node.children)) {
					node.children = node.children.flatMap((child) => {
						const cls = child.properties?.class;
						if (
							child.type === "element" &&
							child.tagName === "span" &&
							(cls === "line" || (Array.isArray(cls) && cls.includes("line")))
						) {
							return child.children;
						}
						unwrapLines(child);
						return [child];
					});
				}
			};
			unwrapLines(hast);
		},
	};
}

export default defineConfig({
	site: "https://www.codeserious.com",
	markdown: {
		processor: unified({ smartypants: false, rehypePlugins: [headingIds] }),
		shikiConfig: { transformers: [designCode()] },
	},
});
