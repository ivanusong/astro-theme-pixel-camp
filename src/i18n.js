// 界面文案字典（不含文章正文）。构建期（Astro）和浏览器端共用，不能碰 DOM。
import { activeLocales, defaultLocale, detectLanguage } from './content.js';
import { LOCALES, isLocale } from './config.js';

export { LOCALES, isLocale };
export const ACTIVE_LOCALES = activeLocales;
export const IS_MULTILINGUAL = activeLocales.length > 1;
export const DEFAULT_LOCALE = defaultLocale;
export const DETECT_LANGUAGE = detectLanguage;
export const LOCALE_STORAGE_KEY = 'pixel-camp:locale';

export const messages = {
  'zh-CN': {
    'nav.label': '目录',
    'nav.home': '首页',

    'lang.switch': 'Switch to English',
    'actions.menu': '控制选项',

    'theme.aria': '切换白天与夜晚',
    'theme.night': '夜晚',
    'theme.day': '白昼',
    'theme.toDay': '切换到白昼',
    'theme.toNight': '切换到夜晚',

    'audio.label': '声音',
    'audio.aria': '开启或关闭环境音',
    'audio.turnOff': '关闭环境音',
    'audio.turnOn': '开启环境音',

    'footer.label': '站点信息',
    'footer.fps': '当前帧率',
    'footer.links': '扩展链接',

    'scene.label': '可以拖动旋转的体素营地',
    'loader.aria': '正在加载营地场景',
    'loader.loading': '正在加载营地…',
    'loader.building': '正在点燃篝火…',
    'loader.error': '场景加载失败',
    'loader.retry': '重试',

    'panel.close': '关闭',
    'panel.foot': 'Esc 关闭',
    'panel.footTouch': '轻点空白处或按 Esc 关闭',
    'tent.empty': '还没有文章。',
    'draft.label': '草稿',

    'journal.count': '{n} 篇 · 由新到旧',
    'journal.empty': '还没有日志。',
    'journal.backHome': '返回首页',
    'journal.backList': '回到日志目录',
    'journal.backIndex': '回到目录',
    'journal.listRegion': '文章列表',
    'journal.articleRegion': '文章内容',
    'post.adjacent': '相邻文章',
    'post.prev': '上一篇 · {date}',
    'post.next': '下一篇 · {date}',

    'album.backAlbum': '返回相册',
    'album.close': '关闭作品',
    'album.keyboardHint': '← → 翻阅 · Esc 返回',
    'album.thumbs': '系列缩略图',
    'album.single': '单幅',
    'album.series': ({ n }) => `系列 · ${n} 张`,
    'album.viewerPrev': '上一件',
    'album.viewerNext': '下一件',
  },
  en: {
    'nav.label': 'Contents',
    'nav.home': 'Home',

    'lang.switch': '切换到中文',
    'actions.menu': 'Controls',

    'theme.aria': 'Toggle day and night',
    'theme.night': 'Night',
    'theme.day': 'Day',
    'theme.toDay': 'Switch to day',
    'theme.toNight': 'Switch to night',

    'audio.label': 'Sound',
    'audio.aria': 'Toggle ambient sound',
    'audio.turnOff': 'Mute ambient sound',
    'audio.turnOn': 'Play ambient sound',

    'footer.label': 'Site info',
    'footer.fps': 'Frame rate',
    'footer.links': 'Elsewhere',

    'scene.label': 'A voxel campsite you can drag to rotate',
    'loader.aria': 'Loading campsite scene',
    'loader.loading': 'Loading camp…',
    'loader.building': 'Lighting the campfire…',
    'loader.error': 'Failed to load scene',
    'loader.retry': 'Retry',

    'panel.close': 'Close',
    'panel.foot': 'Esc to close',
    'panel.footTouch': 'Tap outside or press Esc to close',
    'tent.empty': 'No posts yet.',
    'draft.label': 'Draft',

    'journal.count': ({ n }) => `${n} ${n === 1 ? 'post' : 'posts'} · newest first`,
    'journal.empty': 'No entries yet.',
    'journal.backHome': 'Back home',
    'journal.backList': 'Back to journal index',
    'journal.backIndex': 'Back to index',
    'journal.listRegion': 'Post list',
    'journal.articleRegion': 'Article',
    'post.adjacent': 'More posts',
    'post.prev': 'Previous · {date}',
    'post.next': 'Next · {date}',

    'album.backAlbum': 'Back to album',
    'album.close': 'Close artwork',
    'album.keyboardHint': '← → browse · Esc to close',
    'album.thumbs': 'Series thumbnails',
    'album.single': 'Single piece',
    'album.series': ({ n }) => `Series · ${n} images`,
    'album.viewerPrev': 'Previous work',
    'album.viewerNext': 'Next work',
  },
};

/** 取文案：缺译时回退到默认语言，再回退到 key 本身，方便一眼看出漏了哪条。 */
export function t(locale, key, vars = {}) {
  const message = messages[locale]?.[key] ?? messages[DEFAULT_LOCALE][key] ?? key;
  if (typeof message === 'function') return message(vars);
  return message.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''));
}

/**
 * 给 Astro 模板展开用的可翻译属性：服务端先写默认语言，浏览器端按 data-i18n-* 重写。
 * 用法：<nav {...i18nAttrs({ label: 'nav.label' })}>
 */
export function i18nAttrs({ label, title } = {}) {
  const attrs = {};
  if (label) Object.assign(attrs, { 'aria-label': t(DEFAULT_LOCALE, label), 'data-i18n-label': label });
  if (title) Object.assign(attrs, { title: t(DEFAULT_LOCALE, title), 'data-i18n-title': title });
  return attrs;
}
