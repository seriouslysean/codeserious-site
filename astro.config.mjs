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

export default defineConfig({
	site: "https://www.codeserious.com",
	markdown: {
		processor: unified({ rehypePlugins: [headingIds] }),
	},
});
