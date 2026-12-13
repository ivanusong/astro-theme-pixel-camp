import type { SiteOptions } from './config';

// Single-language by default: set `locale` to 'en' or 'zh-CN' and write your copy once.
// Built-in UI labels and default hotspot names follow `locale`, and the language toggle stays hidden.
// To enable bilingual switching, pass inline `{ en: '...', 'zh-CN': '...' }` on any field (or add `translations` / `locales`).
export default {
  name: 'Pixel Camp',
  eyebrow: 'A field journal',
  tagline: 'Trail notes, sketches and small experiments',
  description: 'Explore a tiny woodland campsite, read the journal and browse the sketchbook.',
  locale: 'en',
  footer: {
    copyright: '© Pixel Camp',
    links: [
      { label: 'GitHub', href: import.meta.env.PUBLIC_REPO_URL, icon: 'github' },
      { label: 'X', href: import.meta.env.PUBLIC_X_URL, icon: 'x' },
      { label: 'Astro', href: 'https://astro.build/', icon: 'astro' },
    ],
  },
  hotspots: {
    campfire: {
      body: ['The kettle is on. Drag to look around, or follow a trail below.'],
      links: [
        { label: 'Read the journal', hotspot: 'tent' },
        { label: 'Open the backpack', hotspot: 'cases' },
      ],
    },
    person: {
      body: ['I collect the colors of the trail. The tent holds my notes, and the easel holds the views I wanted to keep.'],
      links: [{ label: 'Browse the album', hotspot: 'easel' }],
    },
    cases: {
      body: ['A few experiments from the trail.'],
      cases: [
        { title: 'Sky studies', meta: 'Pixel art', body: 'Landscapes drawn with a handful of colors.' },
        { title: 'Field journal', meta: 'Writing', body: 'Short notes from a night under the trees.' },
      ],
    },
    dog: {
      body: ['Scout knows every shortcut back to camp, especially when dinner is ready.'],
    },
  },
} satisfies SiteOptions;
