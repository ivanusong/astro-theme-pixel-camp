---
title: Getting Started with Pixel Camp
description: A practical tour of the theme, from first install to your first published post.
pubDate: 2026-04-05
---

The tent opens a journal, the easel opens a gallery, and the backpack holds projects. You can change all three without editing any Three.js code.

## Choose how to install

Use [Node.js 24](https://nodejs.org/) and [Bun](https://bun.sh/). Pick one of the two paths below. Both produce a static site.

### Start from the template

Choose this if you want a working example or plan to change the scene. Accept the prompt to install dependencies.

```sh
bun create astro@latest my-camp --template ivanusong/astro-theme-pixel-camp
cd my-camp
bun run dev
```

Open the address printed in the terminal. You get a copy of the source, including the example posts and album. Future changes to the upstream theme won’t overwrite your edits.

### Install into an existing Astro site

Choose this if you want to keep a small repository and upgrade the theme independently. Use Astro 7.5.1 or a later 7.x version.

```sh
bun add github:ivanusong/astro-theme-pixel-camp#v1.0.1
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

To upgrade later, change the GitHub tag in `package.json`, run `bun install` and `bun run build`, then commit the manifest and lockfile together.

## Make the camp yours

In the template, edit `defaults` and `chinese` in `src/site.config.ts`. Keep the named `defaults` export. If you installed the dependency, your own `src/site.config.ts` needs only a default export. Here is a complete example for that setup.

```ts
import type { SiteOptions } from 'astro-theme-pixel-camp'

export default {
  name: 'Ridge Notes',
  tagline: 'Sketches from the trail',
  locale: 'en',
  footer: { copyright: '© Ridge Notes', links: [] },
  hotspots: {
    person: {
      title: 'About the artist',
      body: ['I draw the places I visit.'],
      links: [{ label: 'See my sketches', hotspot: 'easel' }],
    },
    cases: {
      cases: [{
        title: 'Trail map',
        meta: 'Illustration',
        body: 'A hand-drawn map of the ridge.',
        href: 'https://example.com/map',
      }],
    },
  },
  translations: {
    'zh-CN': {
      hotspots: {
        tent: { tip: '日志', title: '日志' },
        cases: { tip: '项目', title: '项目' },
        easel: { tip: '相册', title: '相册' },
        person: { tip: '关于', title: '关于作者' },
      },
    },
  },
} satisfies SiteOptions
```

Keep the six keys `campfire`, `tent`, `person`, `cases`, `easel` and `dog`. The scene looks up each object by its key. Set `tip` for the hover hint and navigation text, `title` for the panel heading and `body` for the paragraphs. A link can point to another hotspot or use `href` for an external address.

Objects inherit omitted fields. Arrays replace the entire list, so `cases: []` inside the backpack removes the sample cards. Check both languages for any sample text you want to replace.

The `locale` field sets the interface language, and setting `locale: 'zh-CN'` also applies the built-in Chinese hotspot defaults. Set `detectLanguage: true` to follow the browser on the first visit. The language switch remembers the visitor’s choice. Supply your own translated hotspot text under `translations` for bilingual switching. Posts and captions stay in the language you write them in.

### Clear the sample content

If you used the template, replace the examples in `src/content/blog/` before clearing `src/content/album/`. The travel essay and Markdown guide both reference images in the album. Keep `src/content.config.ts` and the files under `src/pages/`.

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

Create a folder under `src/content/album/` with a URL-friendly name and put WebP, PNG, JPEG or AVIF files inside. Images are ordered by natural filename order, and the first one becomes the cover. Multiple images form a series. The cover also decides the layout: a first image at least 1.5 times as wide as it is tall gets the wide treatment in the album panel.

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

Open the preview URL and check the tent, an article and an album detail page. The preview uses the production build, so draft posts should be absent. Upload the contents of `dist/` to a static host with directory indexes enabled.

If you publish under a subdirectory, use the template’s `SITE_BASE` environment variable or set Astro’s `base` in your own project. See the [Astro deployment guides](https://docs.astro.build/en/guides/deploy/) for host-specific steps.
