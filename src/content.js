import options from 'virtual:pixel-camp/site';
import { defaults, defaultTranslations } from './site.config';
import { isLocale } from './config';

const { locale, detectLanguage: detect, translations = {}, ...overrides } = options;
export const defaultLocale = isLocale(locale) ? locale : 'en';
export const detectLanguage = detect === true;

// Replace arrays as a unit so a shorter list never inherits sample entries.
function merge(base, patch) {
  if (patch === undefined) return base;
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) return patch;
  const result = { ...base };
  for (const [key, value] of Object.entries(patch)) result[key] = merge(base?.[key], value);
  return result;
}

const base = defaultTranslations?.[defaultLocale]
  ? merge(defaults, defaultTranslations[defaultLocale])
  : defaults;

export const site = merge(base, overrides);
const localized = new Map();

export function getSite(locale) {
  if (!isLocale(locale) || !translations[locale]) return site;
  if (!localized.has(locale)) localized.set(locale, merge(site, translations[locale]));
  return localized.get(locale);
}
