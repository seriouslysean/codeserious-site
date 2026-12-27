# codeserious.com

A static blog built with [Astro](https://astro.build/). Posts live in
`src/content/posts/` as Markdown; pages, the Atom feed, the JSON feed and the
sitemap are generated from them. The site has no JavaScript: the design is
`public/design.css` and the system font stack.

## Checks

Run `scripts/check` before every push: the same checks as CI. It installs the
packages first when they are missing or old.

## Deploy

Pushing to `main` builds with `npm run build` (output: `dist/`) and deploys
to GitHub Pages via `.github/workflows/deploy.yml`.

## License

The code is MIT licensed; see [LICENSE](LICENSE). The text, images and other site content are © Sean Kennedy, all rights reserved.
