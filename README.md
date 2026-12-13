# Pixel Camp

English | [简体中文](README.zh-CN.md)

A static Astro 7.5.1 and Three.js starter for a journal, gallery and portfolio. Explore the campsite by day or night, enable ambient sound and switch between English and Chinese. The live demo is linked in the repository’s About section.

| Day | Night |
| :-: | :-: |
| ![The campsite in daylight](docs/day.webp) | ![The campsite at night](docs/night.webp) |

## Install

Use Node.js 24 for the same setup as CI. Replace `OWNER` with the GitHub repository owner, choose one command below and accept the prompt to install dependencies.

```sh
bun create astro@latest my-camp --template OWNER/astro-theme-pixel-camp
cd my-camp
bun run dev
```

Or with npm:

```sh
npm create astro@latest my-camp -- --template OWNER/astro-theme-pixel-camp
cd my-camp
npm run dev
```

From a local checkout, run `bun install && bun run dev` (or the npm equivalent). Posts can be written by hand; the `new` script needs Bun.

## Make it yours

Start with `site` in [src/site.config.ts](src/site.config.ts). Keep the six hotspot keys intact so the scene can open the right panels.

| Area | Setting | What to change |
| --- | --- | --- |
| Identity | `name`, `eyebrow`, `tagline`, `description` | Site name, text above it, subtitle and page description |
| Campfire | `hotspots.campfire` | Write one welcome paragraph per `body` entry and add `links` |
| Journal | `hotspots.tent` | Edit the panel text and replace the posts in [blog](src/content/blog/) |
| About | `hotspots.person` | Add a bio in `body` and contact details in `links` |
| Projects | `hotspots.cases.cases` | Give each card a `title`, `meta` and `body`. Add `href` to make it clickable |
| Album | `hotspots.easel` | Edit the panel text and replace the artwork in [album](src/content/album/) |
| Dog | `hotspots.dog` | Set `title` and `body` for the hidden message |
| Footer | `footer.copyright`, `footer.links` | Set `label` and `href` per link. Optional icons are `github`, `x` and `astro` |

Each hotspot has a hover name (`label`) and hint (`tip`). The four navigation labels also use `tip`. Set `kicker` and `title` for the panel heading. A `links` entry can open a panel with `{ label: 'Read', hotspot: 'tent' }` or a URL with `{ label: 'Email', href: 'mailto:hello@example.com' }`.

Edit the Chinese overrides in `zh` in [src/content.js](src/content.js), or remove individual overrides to reuse the English values. Change the Home label (`nav.home`) and button text in [src/i18n.js](src/i18n.js).

Set `PUBLIC_REPO_URL` and `PUBLIC_X_URL` in a root `.env` file for the default GitHub and X links. Empty URLs hide those links. You can also set URLs directly in `footer.links`.

## Write

```sh
bun run new "A quiet morning" quiet-morning
bun run new "Sketches from the trail" trail-sketches --bundle
```

The first command creates a dated Markdown file; `--bundle` creates a folder with `index.md` for local images. Fill in the frontmatter (`title`, `description`, `pubDate`; optional `updatedDate`, `heroImage`, `draft`) and remove `draft: true` to publish. Drafts appear only in development. A unique `slug` keeps the URL stable. Markdown and MDX both work under `src/content/blog/`.

## Album

Create a folder under `src/content/album/` with WebP, PNG, JPEG or AVIF files. The first filename in natural order is the cover; several files form a series. Filenames become alt text. An optional `index.md` adds a caption plus `title`, `order` and `date`.

## Deploy

```sh
bun run build
bun run preview
```

Upload `dist/` to any static host with directory indexes. `SITE_BASE` sets a subpath; `ASSETS_BASE_URL` serves assets from a CDN. For GitHub Pages, choose **GitHub Actions** in **Settings → Pages** and push to `main`. The workflow sets the repository URL and base path automatically and reads the X link from the `DEMO_X_URL` Actions variable.

## License

[MIT](LICENSE). Barlow Condensed is bundled under the [SIL Open Font License](src/assets/fonts/OFL.txt).
