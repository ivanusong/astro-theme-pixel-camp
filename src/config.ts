export const LOCALES = ['zh-CN', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

export type SiteLinkKey = 'album' | 'blog' | 'github';

export type HotspotId = 'campfire' | 'tent' | 'person' | 'cases' | 'easel' | 'dog';

export type FooterIcon = 'github' | 'x' | 'astro' | 'sspai';

export interface SiteLink {
  label: string;
  href?: string;
  icon?: FooterIcon;
}

export interface FooterIcp {
  text: string;
  href: string;
}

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
    icp?: FooterIcp;
    links: SiteLink[];
  };
  links: Record<SiteLinkKey, string>;
  hotspots: Record<HotspotId, Hotspot>;
}

export type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

export type SiteTranslation = DeepPartial<SiteConfig>;

export type SiteOptions = DeepPartial<SiteConfig> & {
  locale?: Locale;
  detectLanguage?: boolean;
  translations?: Partial<Record<Locale, SiteTranslation>>;
};
