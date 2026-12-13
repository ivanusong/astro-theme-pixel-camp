import { ACTIVE_LOCALES, DEFAULT_LOCALE, IS_MULTILINGUAL, LOCALE_STORAGE_KEY, t } from './i18n.js';

/**
 * 浏览器端语言状态。
 *
 * - 当前语言就是 <html lang>：<head> 里的内联脚本在首帧前就设好，静态文案靠 CSS 显示对应语言（见 T.astro）。
 * - 属性和由脚本写入的文案用 data-i18n-* 标记，切换语言时整页重写，不重载页面，营地状态不丢。
 */
const BINDINGS = {
  text: 'i18nText', // data-i18n-text  → textContent
  'aria-label': 'i18nLabel', // data-i18n-label → aria-label
  title: 'i18nTitle', // data-i18n-title → title
};
const SELECTOR = '[data-i18n-text], [data-i18n-label], [data-i18n-title]';
const listeners = new Set();

function isActiveLocale(value) {
  return typeof value === 'string' && ACTIVE_LOCALES.includes(value);
}

export function getLocale() {
  if (!IS_MULTILINGUAL) return DEFAULT_LOCALE;
  const { lang } = document.documentElement;
  return isActiveLocale(lang) ? lang : DEFAULT_LOCALE;
}

export function translate(key, vars) {
  return t(getLocale(), key, vars);
}

/** 写入并记住 key，之后切换语言会自动跟着换。attr 为 'text' 时写 textContent。 */
export function localize(el, attr, key) {
  if (!el) return;
  el.dataset[BINDINGS[attr]] = key;
  apply(el, attr, translate(key));
}

function apply(el, attr, value) {
  if (attr === 'text') {
    if (el.textContent !== value) el.textContent = value;
  } else {
    el.setAttribute(attr, value);
  }
}

export function onLocaleChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function localizeDocument(doc, locale) {
  const root = doc.documentElement;
  root.lang = locale;
  for (const el of doc.querySelectorAll(SELECTOR)) {
    for (const [attr, key] of Object.entries(BINDINGS)) {
      if (el.dataset[key]) apply(el, attr, t(locale, el.dataset[key]));
    }
  }
  const title = root.getAttribute(`data-title-${locale.toLowerCase()}`);
  if (title) doc.title = title;
}

export function setLocale(locale) {
  if (!IS_MULTILINGUAL || !isActiveLocale(locale) || locale === getLocale()) return;
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // 隐私模式下存不了，本次访问内仍然生效。
  }
  localizeDocument(document, locale);
  for (const listener of listeners) listener(locale);
}

if (IS_MULTILINGUAL) {
  localizeDocument(document, getLocale());

  // Apply the visitor’s selection before the new page becomes visible.
  document.addEventListener('astro:before-swap', (event) => {
    localizeDocument(event.newDocument, getLocale());
  });

  document.getElementById('lang-toggle')?.addEventListener('click', () => {
    const currentIndex = ACTIVE_LOCALES.indexOf(getLocale());
    const next = ACTIVE_LOCALES[(currentIndex + 1) % ACTIVE_LOCALES.length];
    setLocale(next);
  });
}
