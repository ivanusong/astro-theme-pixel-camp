---
title: Getting Started with Pixel Camp
description: A practical tour of the theme, from first install to your first published post.
pubDate: 2026-04-05
---

The tent opens a journal, the easel opens a gallery, and the backpack holds projects. You can change all three without editing any Three.js code.

## Choose how to install

Use [Node.js 24](https://nodejs.org/) (`npm`, `pnpm`, or [Bun](https://bun.sh/) all work). Pick one of the two paths below. Both produce a static site.

### Start from the template

Choose this if you want a working example or plan to change the scene. Accept the prompt to install dependencies.

```sh
npm create astro@latest my-camp -- --template ivanusong/astro-theme-pixel-camp
cd my-camp
npm run dev
```

Open the address printed in the terminal. You get a copy of the source, including the example posts and album. Future changes to the upstream theme won’t overwrite your edits.

### Install into an existing Astro site

Choose this if you want to keep a small repository and upgrade the theme independently. Use Astro 7.5.1 or a later 7.x version.

```sh
npm install github:ivanusong/astro-theme-pixel-camp#v1.0.2
```

Merge the following into `astro.config.mjs`, keeping your other settings. The integration registers the home page, the journal and album routes, and MDX. Resolve any overlapping routes under `src/pages/` and remove duplicate MDX registrations.

```js
import { defineConfig } from 'astro/config'
import camp from 'astro-theme-pixel-camp'

export default defineConfig({
  integrations: [camp()],
})
```

In `src/content.config.ts`, expose the theme’s blog collection. If you have other collections, merge them into the same export.

```ts
export { collections } from 'astro-theme-pixel-camp/content'
```

Add `"new": "pixel-camp-new"` to the `scripts` object in `package.json`. Create `src/site.config.ts` with the example below, then add your first post before starting the dev server. An empty blog may produce a collection warning.

To upgrade later, change the GitHub tag in `package.json`, run `npm install` and `npm run build`, then commit the manifest and lockfile together.

## Make the camp yours

Edit the default export in `src/site.config.ts`. Both the template and dependency setups use the same shape—only write the fields you want to customize. Here is a complete example for a single-language site.

```ts
import type { SiteOptions } from 'astro-theme-pixel-camp'

export default {
  name: 'Ridge Notes',
  tagline: 'Sketches from the trail',
  locale: 'en',
  footer: { copyright: '© Ridge Notes', links: [] },
  projects: [
    { title: 'Trail map', href: 'https://example.com/map' },
    { title: 'Sketchbook', description: 'Drawings from the ridge.' },
  ],
  hotspots: {
    person: {
      title: 'About the artist',
      body: ['I draw the places I visit.'],
      links: [{ label: 'See my sketches', hotspot: 'easel' }],
    },
  },
} satisfies SiteOptions
```

Keep the six keys `campfire`, `tent`, `person`, `cases`, `easel` and `dog`. The scene looks up each object by its key. Set `tip` to rename a hotspot across navigation, tooltips and its panel heading (or set `title` separately), and `body` for the paragraphs. A link can point to another hotspot or use `href` for an external address.

Objects inherit omitted fields from the theme’s built-in defaults for your `locale`. Each backpack project needs only a `title`. Add `href` to make the row clickable or `description` to show a note below the title. Set `projects: []` to clear the list.

Sites are single-language by default: set `locale: 'en'` or `locale: 'zh-CN'`, write your copy once, and the language switch stays hidden. When you want a bilingual site, write inline `{ en: '...', 'zh-CN': '...' }` objects on any text or list you want translated (or set `locales`)—the language switch appears automatically and remembers the visitor’s choice. Set `detectLanguage: true` to follow the browser on the first visit. Posts and captions stay in the language you write them in.

```ts
export default {
  name: 'Ridge Notes',
  tagline: { en: 'Sketches from the trail', 'zh-CN': '山脊上的速写' },
  locale: 'en',
  hotspots: {
    person: {
      title: { en: 'About the artist', 'zh-CN': '关于作者' },
      body: {
        en: ['I draw the places I visit.'],
        'zh-CN': ['我把走过的地方画下来。'],
      },
    },
  },
} satisfies SiteOptions
```

### Clear the sample content

If you used the template, replace the examples in `src/content/blog/` before clearing `src/content/album/`. The travel essay and Markdown guide both reference images in the album. Keep `src/content.config.ts` and the files under `src/pages/`.

## Write a post

```sh
npm run new -- "A quiet morning" quiet-morning
npm run new -- "Sketches from the trail" trail-sketches --bundle
```

The first command creates a dated Markdown file. The second creates a folder with an `index.md`, which is what you want when images should sit next to the text: reference them with a relative path such as `./morning.webp`. You can also write Markdown or MDX directly under `src/content/blog/`; MDX is already wired up if you need a component inside a post.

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

Create a folder under `src/content/album/` with a URL-friendly name and put WebP, PNG, JPEG or AVIF files inside. Images are ordered by natural filename order, and the first one becomes the cover. Multiple images form a series. The cover also decides the layout: a first image at least 1.5 times as wide as it is tall gets the wide treatment in the album panel.

Filenames become alt text, so use descriptive names rather than `img-0042`. An optional `index.md` supplies a title, ordering and caption:

```md
---
title: High meadow
order: 5
---

A path through the last wildflowers of summer.
```

Lower `order` numbers appear first; entries without one fall back to newer dates, then to folder name. Like posts, setting `draft: true` in `index.md` hides a work from the production build while showing it with a draft badge in development. The album pages generate responsive image widths from the source, so supply a reasonably large original and let the build do the rest.

## Night, day and sound

The site opens at night. The theme toggle switches between night and day, and the scene, lights, fog and audio mix follow the same value. Motion is reduced automatically when the visitor's system asks for it.

Sound is off until someone turns it on. There are no audio files: wind, fire and crickets are synthesized with the Web Audio API, so the page stays quiet and small until the toggle is pressed.

## Publish

```sh
npm run build
npm run preview
```

Open the preview URL and check the tent, an article and an album detail page. The preview uses the production build, so draft posts and album works should be absent. Upload the contents of `dist/` to a static host with directory indexes enabled.

If you publish under a subdirectory, use the template’s `SITE_BASE` environment variable or set Astro’s `base` in your own project. See the [Astro deployment guides](https://docs.astro.build/en/guides/deploy/) for host-specific steps.
