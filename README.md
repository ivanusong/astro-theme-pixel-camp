# Pixel Camp

English | [简体中文](README.zh-CN.md)

An interactive Three.js campsite for your Astro journal, gallery and portfolio.

| Day | Night |
| :-: | :-: |
| ![Day](docs/day.webp) | ![Night](docs/night.webp) |

## Install

Use Node.js 24 and replace `OWNER` with the GitHub repository owner.

```sh
bun create astro@latest my-camp --template OWNER/astro-theme-pixel-camp
cd my-camp
bun run dev
```

<details>
<summary>Already using Astro 7.5.1 or later in the 7.x series?</summary>

Run `bun add github:OWNER/astro-theme-pixel-camp#v1.0.0` instead. The theme provides the home, journal and album routes and MDX. Remove conflicting routes and duplicate MDX integrations.

| File | Minimal setup |
| --- | --- |
| `astro.config.mjs` | `import camp from 'astro-theme-pixel-camp'; export default { integrations: [camp()] };` |
| `src/content.config.ts` | `export { collections } from 'astro-theme-pixel-camp/content';` |
| `src/site.config.ts` | `export default { name: 'My Camp', locale: 'en' };` |
| `package.json` → `scripts` | `"new": "pixel-camp-new"` |

</details>

## Configure

Edit [src/site.config.ts](src/site.config.ts). Keep the hotspot keys unchanged. Use `tip` for the hover hint and navigation label, and `title` for the panel heading.

| Area | Setting | What to change |
| --- | --- | --- |
| Site | `name`, `eyebrow`, `tagline`, `description` | Name, text above and below it, page description |
| Campfire | `hotspots.campfire` | Welcome paragraphs in `body` and shortcuts in `links` |
| Journal | `hotspots.tent` | Journal labels |
| About | `hotspots.person` | Bio in `body` and contact links in `links` |
| Projects | `hotspots.cases.cases` | Cards with `title`, `meta`, `body` and optional `href` |
| Album | `hotspots.easel` | Gallery labels |
| Dog | `hotspots.dog` | Hidden message in `body` |
| Footer | `footer.copyright`, `footer.links` | Copyright and links with `label` and `href` |
| Language | `locale`, `translations` | Default to `en` or `zh-CN` and override translated fields |

## Use

- **Write** Markdown or MDX in [src/content/blog/](src/content/blog/). Run `bun run new "First post" first-post` for a draft. Add `--bundle` to keep images beside `index.md`. Fill in the description and remove `draft: true` to publish.
- **Add artwork** in [src/content/album/](src/content/album/). Use one folder per work. The first image by filename is the cover. Add more for a series and an optional `index.md` for the title and caption.
- **Build** with `bun run build`, preview with `bun run preview`, then publish `dist/`.
