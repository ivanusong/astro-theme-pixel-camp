# Pixel Camp

**Live demo** — Open the website link in the GitHub repository’s About section.

An Astro starter for a journal, gallery and portfolio. Drag the Three.js campsite to explore. Open the tent to read, the easel to browse artwork, or the backpack to see projects. The navigation also links directly to each stop.

## Installation

Use a Node.js version supported by Astro 6. Replace `OWNER` with the account or organization that hosts it. Choose one of the following commands and accept the prompt to install dependencies.

### Bun

```sh
bun create astro@latest my-camp --template OWNER/astro-theme-pixel-camp
cd my-camp
bun run dev
```

### npm

```sh
npm create astro@latest my-camp -- --template OWNER/astro-theme-pixel-camp
cd my-camp
npm run dev
```

### From a local checkout

If you already have the source, run these commands from the repository root.

```sh
bun install
bun run dev
```

The optional post creation script below requires Bun. You can also write posts directly in Markdown or MDX.

## Make the camp yours

- Edit `src/site.config.ts` for the site name, description, footer links and the six interactive objects. Keep the hotspot keys unchanged so they still match the scene.
- Set `PUBLIC_REPO_URL` and `PUBLIC_X_URL` for optional footer links. Pages uses the current repository and the optional GitHub Actions variable `DEMO_X_URL`.
- English is the default. The language switch remembers each visitor’s choice. Edit Chinese hotspot translations in `src/content.js` and interface labels in `src/i18n.js`. Posts and artwork captions stay in the language you write them in.
- Replace the sample entries in `src/content/blog/` and `src/content/album/`.

## Write a post

```sh
bun run new "A quiet morning" quiet-morning
bun run new "Sketches from the trail" trail-sketches --bundle
```

The first command creates a dated Markdown file. The second creates a folder with an `index.md` so you can keep images alongside the text. Fill in the description and remove `draft: true` when ready to publish. Drafts appear only in development.

You can also write Markdown or MDX anywhere under `src/content/blog/`.

```md
---
title: A quiet morning
description: Watching the mist lift from the lake.
pubDate: 2026-04-04
slug: quiet-morning
---

The first sound was a paddle dipping into the water.
```

A unique `slug` keeps the URL at `/posts/quiet-morning/` even if the file moves. Without it, Astro uses the relative path. Optional fields include `updatedDate` and a local `heroImage` path.

## Add artwork

Create a folder under `src/content/album/` with a URL-friendly name. Add WebP, PNG, JPEG or AVIF files. The first image in natural filename order is the cover. Multiple images form a series. Use descriptive filenames for alt text.

An optional `index.md` supplies a caption and frontmatter fields `title`, `order` and `date`. Lower order numbers appear first, followed by newer dates.

## Publish

```sh
bun run build
bun run preview
```

Deploy `dist/` to a static host with directory indexes enabled. No server or storage credentials are required. Set `ASSETS_BASE_URL` only if you serve generated assets from a separate CDN.

Barlow Condensed is bundled under the [SIL Open Font License](src/assets/fonts/OFL.txt).

## License

[MIT](LICENSE). The bundled fonts retain their own license.

## GitHub Pages

In **Settings → Pages**, select **GitHub Actions** as the source. Run **Deploy demo to GitHub Pages** manually or push to `main`. The workflow reads the base path from Pages, so forks can use a different repository name. For other subdirectory deployments, set `SITE_BASE` to the mount path when building.

The Astro mark is from the [official Astro brand assets](https://astro.build/press/).
