# Pixel Camp

[Live demo](https://ivanusong.github.io/astro-theme-pixel-camp/) · [Setup guide](https://ivanusong.github.io/astro-theme-pixel-camp/posts/getting-started/) · [简体中文](README.zh-CN.md)

A Three.js campsite for your Astro blog and portfolio. Open the tent to read, the easel to browse artwork, or the backpack to explore projects.

https://github.com/user-attachments/assets/353b7b7f-4b41-41c6-87d3-847c79871d31

| Day | Night |
| :-: | :-: |
| ![Camp by daylight](docs/day.png) | ![Camp by firelight](docs/night.png) |

## Quick start

Use [Node.js 24](https://nodejs.org/) (works with `npm`, `pnpm`, or [Bun](https://bun.sh/)). **Start from the template** to get the scene source and sample content. Accept the prompt to install dependencies.

```sh
npm create astro@latest my-camp -- --template ivanusong/astro-theme-pixel-camp
cd my-camp
npm run dev
```

<details>
<summary>Already have an Astro 7 site? Install the theme as a dependency.</summary>

Use Astro 7.5.1 or later in the 7.x series. This keeps your content in your repo and lets you upgrade the theme by changing the tag.

```sh
npm install github:ivanusong/astro-theme-pixel-camp#v1.0.2
```

Merge these settings into your project. The theme provides `/`, `/posts/`, `/album/`, their detail routes and MDX. Remove conflicting pages and duplicate MDX registrations.

| File | Minimal setup |
| --- | --- |
| `astro.config.mjs` | `import camp from 'astro-theme-pixel-camp'; export default { integrations: [camp()] };` |
| `src/content.config.ts` | `export { collections } from 'astro-theme-pixel-camp/content';` |
| `src/site.config.ts` | `export default { name: 'My Camp', locale: 'en' };` |
| `package.json` → `scripts` | `"new": "pixel-camp-new"` |

</details>

## Make it yours

Open [src/site.config.ts](src/site.config.ts) and edit the default export. Omitted fields fall back to the theme’s built-in defaults for your `locale`, and arrays replace the entire list.

| Change | Field |
| --- | --- |
| Site name, text above and below it, page description | `name`, `eyebrow`, `tagline`, `description` |
| Campfire welcome and shortcuts | `hotspots.campfire.body` and `links` |
| Tent and easel | `hotspots.tent` and `hotspots.easel` |
| About and contact links | `hotspots.person.body` and `links` |
| Backpack projects | Top-level `projects` list. Only `title` is required. Add `href` and `description` as needed. |
| Dog’s hidden message | `hotspots.dog.body` |
| Copyright and links | `footer.copyright` and `footer.links` |
| Interface language and optional bilingual mode | `locale` (`en` or `zh-CN`), inline `{ en: '...', 'zh-CN': '...' }` values, or `locales` |

Keep the hotspot keys. Change `tip` to rename a hotspot in navigation, tooltips and its panel heading (or set `title` separately). Sites are single-language by default and hide the language switch; add inline `{ en, 'zh-CN' }` values or `locales` when you want bilingual switching, as shown in the [setup guide](https://ivanusong.github.io/astro-theme-pixel-camp/posts/getting-started/#make-the-camp-yours). Posts and captions stay in their original language.

## Write, add artwork and publish

```sh
npm run new -- "First post" first-post
```

1. **Write** in [src/content/blog/](src/content/blog/). By default this creates a folder with `index.md` so local images and attachments can sit beside the post (pass `--file` for a single `.md` file instead). Omit the slug to auto-generate one (set `PIXEL_CAMP_LLM_API_KEY` or `OPENAI_API_KEY`, plus optional `*_BASE_URL` and `*_MODEL`, to translate non-English titles with an OpenAI-compatible LLM). Fill in the description and remove `draft: true` to publish.
2. **Add artwork** in [src/content/album/](src/content/album/). Each folder is one work. The first image in filename order is the cover. Add more for a series and an optional `index.md` for the title, caption, or `draft: true`.
3. **Preview** with `npm run build && npm run preview`. Deploy `dist/` to a static host.

Some sample posts use album images. Replace those posts before removing the sample artwork.

[MIT](LICENSE) · [Barlow Condensed license](src/assets/fonts/OFL.txt)
