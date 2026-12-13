---
title: Getting Started with Pixel Camp
description: A practical tour of the theme, from first install to your first published post.
pubDate: 2026-04-05
---

Pixel Camp is a small Astro theme for a journal, a gallery and a portfolio. The home page is a Three.js campsite you can drag; the tent opens the journal, the easel opens the album, and the backpack lists projects. Everything else is static HTML.

It builds to a folder of static files, so hosting is cheap and there is nothing to keep running. Two things are worth knowing up front: the 3D scene only lives on the home page, and the journal is ordinary Markdown.

This guide goes from a fresh checkout to a deployed site, and points out the handful of files you will actually edit.

## What you need

- Node.js, at a version supported by Astro 7.5 (Node.js 24 recommended).
- Bun if you want the optional post script. The site also builds with npm.
- No database, server or storage credentials.

## Install

From the template:

```sh
bun create astro@latest my-camp --template OWNER/astro-theme-pixel-camp
cd my-camp
bun run dev
```

Replace `OWNER` with the account or organization that hosts the template. The npm equivalent is the same command with `npm create astro@latest my-camp -- --template OWNER/astro-theme-pixel-camp`.

If you already have the source, install and start from the repository root:

```sh
bun install
bun run dev
```

The dev server rebuilds as you save. It prints the local URL, usually `http://localhost:4321`. On the first run, accept the prompt to install dependencies if your package manager asks for it.

## A quick tour

```
src/
  site.config.ts    site name, footer links and the six hotspots
  content/blog/     journal entries
  content/album/    artwork folders
  i18n.js           interface strings
  pages/            routes for the camp, journal and album
  world/            the voxel scene
  styles/           journal and album styles
scripts/new.mjs     post generator
astro.config.mjs    base path and integration
integration.mjs     shared routes, fonts and MDX
```

The scene modules in `src/world/` are shared by the layouts. Keep them in place when editing the journal. `src/pages/index.astro` renders the camp, `src/pages/posts/[...id].astro` renders each entry, and the album has an index and a detail route. Styles are split the same way: `posts.css` handles the paper journal, `album.css` the gallery, and `focus.css` the focus rings.

## Make the camp yours

Start with `src/site.config.ts`. It holds the site name, eyebrow, tagline, description, footer links and the six hotspot cards. Keep the hotspot keys — `campfire`, `tent`, `person`, `cases`, `easel`, `dog` — unchanged: the scene looks them up by id.

The `cases` array on the backpack hotspot takes three short fields — `title`, `meta` and `body` — and renders them as project cards. Replace the two samples, or remove the array and the card disappears.

Footer links are optional. Set `PUBLIC_REPO_URL` and `PUBLIC_X_URL` in your environment if you want them; the GitHub Pages workflow fills the repository URL automatically and reads `DEMO_X_URL` from the repository variables.

English is the default. The language switch remembers each visitor's choice. Hotspot translations live in `src/site.config.ts` under `translations`, and interface labels live in `src/i18n.js`. Posts and artwork captions stay in the language you write them in; the switch does not translate content.

### Colors and type

The journal is styled by a small set of CSS variables at the top of `src/styles/posts.css`:

```css
.journal-stage {
  --j-paper: #f3e9d4;
  --j-ink: #322a1f;
  --j-ember: #97431f;
}
```

Night mode overrides the same names under `body.is-night`, so a new palette only needs two blocks. The campsite HUD uses Barlow Condensed, bundled under the SIL Open Font License and configured in `integration.mjs`; the journal body uses the system sans stack, which keeps long posts fast and familiar.

## Write a post

```sh
bun run new "A quiet morning" quiet-morning
bun run new "Sketches from the trail" trail-sketches --bundle
```

The first command creates a dated Markdown file. The second creates a folder with an `index.md`, which is what you want when images should sit next to the text: reference them with a relative path such as `./morning.webp`. The script requires Bun, but you can also write Markdown or MDX directly under `src/content/blog/`; MDX is already wired up if you need a component inside a post.

```md
---
title: A quiet morning
description: Watching the mist lift from the lake.
pubDate: 2026-04-04
slug: quiet-morning
---

The first sound was a paddle dipping into the water.
```

`title`, `description` and `pubDate` are required. A unique `slug` keeps the URL at `/posts/quiet-morning/` even if the file moves; without it Astro uses the relative path. `updatedDate` is optional; it is parsed and available to templates, but not printed by default. `heroImage` takes a local image path. `draft: true` hides the post in production and shows it in development, which is a useful way to write without publishing by accident.

## Add artwork

Create a folder under `src/content/album/` with a URL-friendly name and put WebP, PNG, JPEG or AVIF files inside. Images are ordered by natural filename order, and the first one becomes the cover. Multiple images form a series. The cover also decides the layout: a first image at least 1.5 times wider than it is tall gets the wide treatment in the album panel.

Filenames become alt text, so use descriptive names rather than `img-0042`. An optional `index.md` supplies a title, ordering and caption:

```md
---
title: High meadow
order: 5
---

A path through the last wildflowers of summer.
```

Lower `order` numbers appear first; entries without one fall back to newer dates, then to folder name. The album pages generate responsive image widths from the source, so supply a reasonably large original and let the build do the rest.

## Night, day and sound

The site opens at night. The theme toggle switches between night and day, and the scene, lights, fog and audio mix follow the same value. Motion is reduced automatically when the visitor's system asks for it.

Sound is off until someone turns it on. There are no audio files: wind, fire and crickets are synthesized with the Web Audio API, so the page stays quiet and small until the toggle is pressed.

## Publish

```sh
bun run build
bun run preview
```

The build writes a static site to `dist/`. Deploy that folder to any host that serves directory indexes; no server runtime is required. Open `dist/index.html` through a local server rather than the file system, because the routes assume a server root. For a subdirectory deployment, set `SITE_BASE` to the mount path at build time. Set `ASSETS_BASE_URL` only when generated assets should come from a separate CDN; it changes where CSS, fonts and images are requested, not the routes.

The included GitHub Pages workflow reads the base path from Pages, so a fork works under a different repository name. Select **GitHub Actions** as the Pages source, then push to `main` or run the workflow manually.

## Small habits

- Keep `description` to one sentence. It appears under the title and in link previews.
- Dates are formatted in UTC, so a post does not slip to the previous day in another time zone.
- Use WebP or AVIF for artwork, and check the cover crop at both wide and narrow widths.
- Test the layout at 320 pixels before adding another element to the scene.
- Leave `draft: true` on anything unfinished; drafts never reach a production build.
- Do not rename hotspot keys or remove one from the config. The scene will still render, but the matching object loses its card.
- The language switch only knows English and Chinese. A third locale means extending `LOCALES` in `src/config.ts` and the translations in `src/site.config.ts`, not just adding a flag.

When in doubt, change one file and run `bun run dev`. The site is small enough that the result is visible immediately, and that is the best way to learn what each part does.
