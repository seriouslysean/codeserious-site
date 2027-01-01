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

// Code blocks: Shiki does all of the tokenizing. The "css-variables"
// theme colours every token with an --astro-code-* variable, which
// design.css defines for light and dark (light-dark()); no <b>/<i>/<s>
// tags, so feed readers see plain, correct code. Astro already emits
// tabindex="0" and overflow-x on the <pre>.
//
// Two posts whose addresses collide (twin.md and twin/index.md, or names
// the slugger maps to the same slug) stop the build and both files are
// named, instead of one quietly replacing the other with a warning.
export default defineConfig({
	site: "https://www.codeserious.com",
	prerenderConflictBehavior: "error",
	markdown: {
		processor: unified({ smartypants: false, rehypePlugins: [headingTabindex] }),
		shikiConfig: { theme: "css-variables" },
	},
});
