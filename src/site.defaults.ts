import { home } from './lib/base.js';
import type { DeepPartial, Locale, SiteConfig } from './config';

/** Theme built-in English defaults. User overrides live in src/site.config.ts. */
export const defaults: SiteConfig = {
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
  links: {
    blog: `${home}#tent`,
    album: `${home}#easel`,
    github: import.meta.env.PUBLIC_REPO_URL || 'https://github.com/',
  },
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

const chinese: DeepPartial<SiteConfig> = {
  eyebrow: '林间笔记',
  tagline: '旅途随笔、像素草图与小实验',
  description: '逛一逛林间的小营地，翻阅日志，看看画架上的作品。',
  hotspots: {
    campfire: {
      label: '篝火', tip: '火边坐坐', title: '火边坐坐',
      body: ['水壶已经架好了。拖动场景四处看看，或者选一条小路出发。'],
      links: [{ label: '翻阅日志', hotspot: 'tent' }, { label: '打开背包', hotspot: 'cases' }],
    },
    tent: { label: '帐篷', tip: '日志', title: '日志' },
    person: {
      label: '露营者', tip: '关于', title: '关于',
      body: ['我喜欢收集沿途的色彩。帐篷里是随手记下的文字，画架上是舍不得忘记的风景。'],
      links: [{ label: '浏览相册', hotspot: 'easel' }],
    },
    cases: {
      label: '背包', tip: '项目', title: '背包里的小作品', body: ['旅途中的几次尝试。'],
      cases: [
        { title: '天空习作', meta: '像素画', body: '用几种颜色画下沿途的风景。' },
        { title: '林间日志', meta: '随笔', body: '树下过夜的几则短记。' },
      ],
    },
    easel: { label: '画架', tip: '相册', title: '相册' },
    dog: { label: '小狗', tip: '认识侦察兵', title: '侦察兵', body: ['它知道所有回营地的捷径，尤其是开饭的时候。'] },
  },
};

export const defaultTranslations: Partial<Record<Locale, DeepPartial<SiteConfig>>> = {
  'zh-CN': chinese,
};
