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

## Use the theme as a dependency

For an existing Astro 7.5 site, skip the starter and install a pinned release. Replace `OWNER` with the repository owner.

```sh
bun add github:OWNER/astro-theme-pixel-camp#v1.0.0
```

| File | Contents |
| --- | --- |
| `astro.config.mjs` | `import pixelCamp from 'astro-theme-pixel-camp'; export default { integrations: [pixelCamp()] };` |
| `src/content.config.ts` | `export { collections } from 'astro-theme-pixel-camp/content';` |
| `src/site.config.ts` | `export default { name: 'My Camp', locale: 'en' };` |

The integration provides the home, post and album routes and MDX. Remove conflicting local routes and duplicate MDX integrations. Override only the fields you need. Arrays replace defaults. Add `"new": "pixel-camp-new"` to the scripts in `package.json` for the post commands below. To upgrade, install a newer tag and commit your lockfile.

## Make it yours

Start with the default export in [src/site.config.ts](src/site.config.ts). Keep the six hotspot keys intact so the scene can open the right panels.

| Area | Setting | What to change |
| --- | --- | --- |
| Identity | `name`, `eyebrow`, `tagline`, `description` | Site name, text above it, subtitle and page description |
| Campfire | `hotspots.campfire` | Write one welcome paragraph per `body` entry and add `links` |
| Journal | `hotspots.tent` | Edit the panel text and replace the posts in [blog](src/content/blog/) |
| About | `hotspots.person` | Add a bio in `body` and contact details in `links` |
| Projects | `hotspots.cases.cases` | Give each card a `title`, `meta` and `body`. Add `href` to make it clickable |
| Album | `hotspots.easel` | Edit the panel text and replace the artwork in [album](src/content/album/) |
| Dog | `hotspots.dog` | Set `title` and `body` for the hidden message |
| Footer | `footer.copyright`, `footer.links` | Set `label` and `href` per link. Optional icons are `github`, `x`, `astro` and `sspai` |

Each hotspot has a hover name (`label`) and hint (`tip`). The four navigation labels also use `tip`. Set `kicker` and `title` for the panel heading. A `links` entry can open a panel with `{ label: 'Read', hotspot: 'tent' }` or a URL with `{ label: 'Email', href: 'mailto:hello@example.com' }`.

Set `locale` to `en` or `zh-CN`. Set `detectLanguage: true` to follow the browser on first visit. Add translated fields under `translations` in the same file, e.g. `translations: { en: { hotspots: { tent: { tip: 'Journal' } } } }`. Change the Home label (`nav.home`) and button text in [src/i18n.js](src/i18n.js).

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
