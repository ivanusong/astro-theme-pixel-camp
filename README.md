# Pixel Camp

English | [简体中文](README.zh-CN.md)

**Live demo** — The deployed site is linked in the repository’s About section. You can also open the [GitHub Pages deployment](../../deployments/github-pages).

Pixel Camp is an Astro theme for a journal, gallery and portfolio, built around a small Three.js campsite you can drag to explore. Open the tent to read, the easel to browse artwork, or the backpack to see projects. The navigation also links directly to each stop.

## Day and night

| Day | Night |
| :-: | :-: |
| ![The pixel art campsite in daylight](docs/day.webp) | ![The same campsite after dark](docs/night.webp) |

## Features

- **A campsite you can explore.** Drag the voxel island to orbit the camera, then open the tent, easel and backpack. Six hotspots — campfire, tent, camper, backpack, easel and Scout the dog — plus direct navigation.
- **Day and night.** One toggle crossfades the sky, lighting, firelight and ambient audio; visitors who prefer reduced motion get the change instantly.
- **Journal and album.** Markdown or MDX posts with drafts, descriptions, local hero images and previous/next links. Album sets hold one or many images, with thumbnails, captions and keyboard browsing.
- **Mixed artwork layouts.** Wide, square, portrait and tall images keep their own aspect ratio in the grid and in the detail view.
- **Bilingual.** English is the default; the interface switches to Simplified Chinese and remembers the choice. Posts and captions stay in the language you write them in.
- **Static and portable.** `bun run build` produces plain files for any static host. No server, database or storage credentials are needed.
- **Accessible.** Keyboard navigation, visible focus styles, ARIA labels and a reduced-motion path.
- **One config file.** The site name, tagline, footer links and hotspot copy live in `src/site.config.ts`; a single command starts a new post.

## What’s in the demo

Ten sample posts, from short field notes to long-form guides:

| Post | What it shows |
| --- | --- |
| A map of the campsite | A tour of the interactive scene and its controls |
| The last band of light | A short note with an inline color table |
| Rain on canvas | Quiet prose and close observation |
| At Scout’s pace | A narrative walk with the camp dog |
| A pine in six colors | A palette table beside drawing notes |
| The night watch | A lookout logbook told in timestamps |
| Building a Tiny Voxel World | A long-form technical article with headings and code |
| Three Days in the Mountains | A long-form travel essay with images and quotations |
| Markdown Style Guide | Tables, lists, code blocks and horizontal rules |
| Getting Started with Pixel Camp | A setup guide that doubles as theme documentation |

Eight album sets, sixteen images, in landscape, square, portrait and tall formats:

| Set | Aspect | Images |
| --- | :-: | :-: |
| Afterglow | 16:9 | 1 |
| Moonrise | 1:1 | 1 |
| High meadow | 3:2 | 1 |
| On the headland | 3:2 | 3 |
| The crossing | 2:3 | 1 |
| Night watch | 9:16 | 1 |
| Four seasons | 1:1 | 4 |
| A day at camp | mixed | 4 |

The last two sets are series; the mixed set combines landscape and portrait so multi-image thumbnails, the lightbox and the responsive grid can all be seen.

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

## GitHub Pages

In **Settings → Pages**, select **GitHub Actions** as the source. Run **Deploy demo to GitHub Pages** manually or push to `main`. The workflow reads the base path from Pages, so forks can use a different repository name. For other subdirectory deployments, set `SITE_BASE` to the mount path when building.

The workflow can inject `PUBLIC_REPO_URL` from the current repository and `PUBLIC_X_URL` from the `DEMO_X_URL` Actions variable, so a copied theme does not carry the demo author’s links.

## License

[MIT](LICENSE). The bundled Barlow Condensed font retains its own [SIL Open Font License](src/assets/fonts/OFL.txt). The Astro mark is from the [official Astro brand assets](https://astro.build/press/).
