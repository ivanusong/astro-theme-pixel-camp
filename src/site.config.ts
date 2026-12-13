import { home } from './lib/base.js';
export type SiteLinkKey = 'album' | 'blog';

export type HotspotId = 'campfire' | 'tent' | 'person' | 'cases' | 'easel' | 'dog';

export type FooterIcon = 'github' | 'x' | 'astro';

export interface HotspotLink {
  label: string;
  hotspot?: HotspotId;
  href?: string;
  hrefKey?: SiteLinkKey;
}

export interface HotspotCase {
  title: string;
  href?: string;
  meta: string;
  body: string;
}

export interface Hotspot {
  label: string;
  tip: string;
  kicker: string;
  title: string;
  body?: string[];
  links?: HotspotLink[];
  cases?: HotspotCase[];
}

export interface SiteConfig {
  name: string;
  eyebrow: string;
  tagline: string;
  description: string;
  footer: {
    copyright: string;
    links: { label: string; href: string; icon?: FooterIcon }[];
  };
  links: Record<SiteLinkKey, string>;
  hotspots: Record<HotspotId, Hotspot>;
}

export const site: SiteConfig = {
  name: 'Pixel Camp',
  eyebrow: 'A field journal',
  tagline: 'Trail notes, sketches and small experiments',
  description: 'Explore a tiny woodland campsite, read the journal and browse the sketchbook.',
  footer: {
    copyright: '© Pixel Camp',
    links: [
      { label: 'GitHub', href: import.meta.env.PUBLIC_REPO_URL, icon: 'github' },
      { label: 'X', href: import.meta.env.PUBLIC_X_URL, icon: 'x' },
      { label: 'Astro', href: 'https://astro.build/', icon: 'astro' },
    ],
  },
  links: { blog: `${home}#tent`, album: `${home}#easel` },
  // Keep these keys in sync with the interactive objects in the scene.
  hotspots: {
    campfire: {
      label: 'Campfire', tip: 'Gather around', kicker: 'FIRESIDE', title: 'Pull up a log',
      body: ['The kettle is on. Drag to look around, or follow a trail below.'],
      links: [{ label: 'Read the journal', hotspot: 'tent' }, { label: 'Open the backpack', hotspot: 'cases' }],
    },
    tent: { label: 'Tent', tip: 'Journal', kicker: 'JOURNAL', title: 'Journal' },
    person: {
      label: 'Camper', tip: 'About', kicker: 'ABOUT', title: 'About',
      body: ['I collect the colors of the trail. The tent holds my notes, and the easel holds the views I wanted to keep.'],
      links: [{ label: 'Browse the album', hotspot: 'easel' }],
    },
    cases: {
      label: 'Backpack', tip: 'Projects', kicker: 'PROJECTS', title: 'From the backpack',
      body: ['A few experiments from the trail.'],
      cases: [
        { title: 'Sky studies', meta: 'Pixel art', body: 'Landscapes drawn with a handful of colors.' },
        { title: 'Field journal', meta: 'Writing', body: 'Short notes from a night under the trees.' },
      ],
    },
    easel: { label: 'Easel', tip: 'Album', kicker: 'ALBUM', title: 'Album' },
    dog: {
      label: 'Dog', tip: 'Meet Scout', kicker: 'CAMP DOG', title: 'Scout',
      body: ['Scout knows every shortcut back to camp, especially when dinner is ready.'],
    },
  },
};
