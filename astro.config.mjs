import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";

// Headings get their ids from the markdown processor's built-in heading
// ids (github-slugger), so this plugin only adds tabindex="-1": a reader
// can link to a heading and the browser moves focus there, as the old
// site did with markdown-it-anchor.
function headingTabindex() {
	const walk = (node) => {
		if (!node || typeof node !== "object") return;
		if (node.type === "element" && /^h[1-6]$/.test(node.tagName)) {
			node.properties = { ...node.properties, tabIndex: -1 };
		}
		for (const child of node.children || []) walk(child);
	};
	return (tree) => walk(tree);
}

// Code blocks follow the design's sample: no stock theme colors, the
// design's own pre/code rules do the coloring in light and dark. Shiki
// only tokenizes; comments become <i>, keys and keywords become <b>,
// values become <s>, everything else is plain text, and the per-line
// wrappers go.
const wrap = (tagName, value) => ({
	type: "element",
	tagName,
	properties: {},
	children: [{ type: "text", value }],
});

// A key starts a line and is followed by a ":" token (YAML-style). The
// line-start rule keeps a JS ternary's middle operand, which is also
// followed by ":", from being mistaken for a key.
const isKey = (tokens, index) =>
	index === 0 &&
	!!tokens[index + 1] &&
	tokens[index + 1].content.trimStart().startsWith(":");

const KEYWORDS = new Set(
	"const let var function return if else for while do new class import from export default async await try catch throw typeof instanceof in of switch case break continue".split(" "),
);

function designCode() {
	return {
		name: "design-code",
		tokens(tokens) {
			for (const line of tokens) {
				line.forEach((token, index) => {
					if (isKey(line, index)) {
						token.design = "b";
						if (line[index + 1].content.trimStart().startsWith(":"))
							line[index + 1].design = "b"; // the colon, inside the bold as in the sample
					} else if (
						// A YAML value: key, ":", value, in that order at line start.
						index === 2 &&
						line[1]?.content.trim() === ":" &&
						token.content.trim() !== "" &&
						!/^["'`]/.test(token.content.trim())
					) {
						token.design = "s";
					} else if (/^["'`].*["'`]$/.test(token.content.trim())) {
						token.design = "s";
					} else if (KEYWORDS.has(token.content.trim())) {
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
			delete node.properties.dataLanguage;
		},
		span(_node, _line, _col, _lineElement, token) {
			const trimmed = token.content.trimStart();
			if (/^(#|\/\/|\/\*)/.test(trimmed)) return wrap("i", token.content);
			if (token.design === "b") return wrap("b", token.content);
			if (token.design === "s") return wrap("s", token.content);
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
	image: { layout: "constrained", responsiveStyles: true },
	markdown: {
		processor: unified({ smartypants: false, rehypePlugins: [headingTabindex] }),
		shikiConfig: { transformers: [designCode()] },
	},
});
