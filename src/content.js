import options from 'virtual:pixel-camp/site';
import { defaults, defaultTranslations } from './site.defaults';
import { LOCALES, isLocale } from './config';

const {
  locale,
  locales: configuredLocales,
  detectLanguage: detect,
  translations = {},
  ...overrides
} = options ?? {};

export const defaultLocale = isLocale(locale) ? locale : 'en';

function isLocaleMap(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return keys.length > 0 && keys.every(isLocale);
}

function collectInlineLocales(node, out) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectInlineLocales(item, out);
    return;
  }
  if (isLocaleMap(node)) {
    for (const [key, value] of Object.entries(node)) {
      if (value !== undefined) out.add(key);
    }
    return;
  }
  for (const value of Object.values(node)) collectInlineLocales(value, out);
}

const enabledLocales = new Set([defaultLocale]);
if (Array.isArray(configuredLocales)) {
  for (const item of configuredLocales) {
    if (isLocale(item)) enabledLocales.add(item);
  }
}
if (translations && typeof translations === 'object') {
  for (const [key, value] of Object.entries(translations)) {
    if (isLocale(key) && value && typeof value === 'object' && Object.keys(value).length > 0) {
      enabledLocales.add(key);
    }
  }
}
collectInlineLocales(overrides, enabledLocales);

export const activeLocales = LOCALES.filter((item) => enabledLocales.has(item));
export const detectLanguage = detect === true && activeLocales.length > 1;

// Replace arrays as a unit so a shorter list never inherits sample entries.
function merge(base, patch) {
  if (patch === undefined) return base;
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) return patch;
  const result = { ...base };
  for (const [key, value] of Object.entries(patch)) result[key] = merge(base?.[key], value);
  return result;
}

function resolveLocalized(node, targetLocale, fallbackLocale) {
  if (node === null || typeof node !== 'object') return node;
  if (Array.isArray(node)) {
    return node.map((item) => resolveLocalized(item, targetLocale, fallbackLocale));
  }
  if (isLocaleMap(node)) {
    const picked = node[targetLocale]
      ?? node[fallbackLocale]
      ?? Object.values(node).find((value) => value !== undefined);
    return resolveLocalized(picked, targetLocale, fallbackLocale);
  }
  const result = {};
  for (const [key, value] of Object.entries(node)) {
    result[key] = resolveLocalized(value, targetLocale, fallbackLocale);
  }
  return result;
}

// When a user customizes a hotspot's `tip` without setting `title`, mirror it so panel headings stay in sync.
function applyHotspotFallbacks(patch) {
  if (!patch?.hotspots || typeof patch.hotspots !== 'object') return patch;
  const hotspots = { ...patch.hotspots };
  for (const [id, hotspot] of Object.entries(hotspots)) {
    if (hotspot && typeof hotspot === 'object' && hotspot.tip !== undefined && hotspot.title === undefined) {
      hotspots[id] = { ...hotspot, title: hotspot.tip };
    }
  }
  return { ...patch, hotspots };
}

function themeBase(targetLocale) {
  return defaultTranslations?.[targetLocale]
    ? merge(defaults, defaultTranslations[targetLocale])
    : defaults;
}

function buildSite(targetLocale) {
  const resolvedOverrides = resolveLocalized(overrides, targetLocale, defaultLocale);
  const extraTranslation = translations?.[targetLocale]
    ? resolveLocalized(translations[targetLocale], targetLocale, defaultLocale)
    : undefined;
  const userPatch = applyHotspotFallbacks(merge(resolvedOverrides, extraTranslation));
  return merge(themeBase(targetLocale), userPatch);
}

const localized = new Map();
export const site = buildSite(defaultLocale);
localized.set(defaultLocale, site);

export function getSite(targetLocale) {
  const resolved = isLocale(targetLocale) && activeLocales.includes(targetLocale)
    ? targetLocale
    : defaultLocale;
  if (!localized.has(resolved)) localized.set(resolved, buildSite(resolved));
  return localized.get(resolved);
}
