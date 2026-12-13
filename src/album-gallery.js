/**
 * 相册灯箱的浏览器端交互：系列缩略图切换与左右方向键翻作品。
 *
 * 作品翻页仍然走真实链接（/album/<slug>/），交给 Astro 的 ClientRouter，
 * 这样直接访问、浏览器前进后退和分享 URL 都不需要额外状态。
 * 模块脚本在每次切页时可能重新执行，用 window 上的标记保证全局监听只挂一次。
 */

const GALLERY = '[data-album-gallery]';
const GUARD = Symbol.for('pixel-camp:album-gallery');

function selectSlide(gallery, nextIndex) {
  const slides = gallery.querySelectorAll('[data-album-slide]');
  if (!slides[nextIndex]) return;

  slides.forEach((slide, index) => {
    slide.hidden = index !== nextIndex;
  });

  gallery.querySelectorAll('[data-album-thumb]').forEach((thumb, index) => {
    thumb.setAttribute('aria-pressed', String(index === nextIndex));
  });

  gallery.dataset.slide = String(nextIndex);
}

function setupGallery() {
  const gallery = document.querySelector(GALLERY);
  if (!gallery || gallery.dataset.galleryReady) return;
  gallery.dataset.galleryReady = 'true';

  gallery.addEventListener('click', (event) => {
    const thumb = event.target instanceof Element
      ? event.target.closest('[data-album-thumb]')
      : null;
    if (!thumb || !gallery.contains(thumb)) return;

    selectSlide(gallery, Number(thumb.dataset.albumThumb));
  });
}

function onGalleryKeydown(event) {
  if (
    event.defaultPrevented ||
    event.repeat ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.shiftKey ||
    (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')
  ) {
    return;
  }

  const gallery = document.querySelector(GALLERY);
  if (!gallery) return;

  const target = event.target;
  if (target instanceof HTMLElement) {
    if (target.isContentEditable) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
  }

  const direction = event.key === 'ArrowLeft' ? 'prev' : 'next';
  const link = gallery.querySelector(`[data-album-nav="${direction}"]`);
  if (!link) return;

  event.preventDefault();
  link.click();
}

if (!window[GUARD]) {
  window[GUARD] = true;
  document.addEventListener('astro:after-swap', setupGallery);
  document.addEventListener('keydown', onGalleryKeydown);
}

setupGallery();