export const LOCALES = ['zh-CN', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** Single-language value, or an inline map of translations keyed by locale. */
export type Localized<T> = T | Partial<Record<Locale, T>>;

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
  hrefKey?: SiteLinkKey;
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

export interface LocalizedSiteLink {
  label: Localized<string>;
  href?: string;
  icon?: FooterIcon;
}

export interface LocalizedFooterIcp {
  text: Localized<string>;
  href: string;
}

export interface LocalizedHotspotLink {
  label: Localized<string>;
  hotspot?: HotspotId;
  href?: string;
  hrefKey?: SiteLinkKey;
}

export interface LocalizedHotspotCase {
  title: Localized<string>;
  href?: string;
  hrefKey?: SiteLinkKey;
  meta: Localized<string>;
  body: Localized<string>;
}

export interface LocalizedHotspot {
  label: Localized<string>;
  tip: Localized<string>;
  kicker: Localized<string>;
  title: Localized<string>;
  body?: Localized<string[]> | Localized<string>[];
  links?: Localized<LocalizedHotspotLink[]>;
  cases?: Localized<LocalizedHotspotCase[]>;
}

export interface LocalizedSiteConfig {
  name: Localized<string>;
  eyebrow: Localized<string>;
  tagline: Localized<string>;
  description: Localized<string>;
  footer: {
    copyright: Localized<string>;
    icp?: LocalizedFooterIcp;
    links: Localized<LocalizedSiteLink[]>;
  };
  links: Record<SiteLinkKey, string>;
  hotspots: Record<HotspotId, LocalizedHotspot>;
}

export type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

export type SiteTranslation = DeepPartial<SiteConfig>;

export type SiteOptions = DeepPartial<LocalizedSiteConfig> & {
  locale?: Locale;
  locales?: Locale[];
  detectLanguage?: boolean;
  translations?: Partial<Record<Locale, SiteTranslation>>;
};
