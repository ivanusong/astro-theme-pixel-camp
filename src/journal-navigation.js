import { home } from './lib/base.js';
document.addEventListener('astro:before-preparation', (event) => {
  delete document.body.dataset.journalReturn;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const gallery = document.querySelector('[data-album-gallery]');
  const leavingAlbum =
    gallery &&
    (!event.to.pathname.startsWith(`${home}album/`) || event.to.pathname === `${home}album/`);
  if (leavingAlbum) {
    const piece = gallery.querySelector('.album-piece');
    if (document.startViewTransition) {
      gallery.style.viewTransitionName = 'album-gallery';
      if (piece) piece.style.viewTransitionName = 'album-piece';
      event.signal.addEventListener(
        'abort',
        () => {
          gallery.style.removeProperty('view-transition-name');
          piece?.style.removeProperty('view-transition-name');
        },
        { once: true },
      );
      return;
    }

    const load = event.loader;
    event.loader = async () => {
      const anims = [
        gallery.animate(
          [{ opacity: 1 }, { opacity: 0 }],
          { duration: 220, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' },
        ),
      ];
      if (piece) {
        anims.push(
          piece.animate(
            [
              { opacity: 1, transform: 'translateY(0) scale(1)' },
              { opacity: 0, transform: 'translateY(8px) scale(0.96)' },
            ],
            { duration: 220, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' },
          ),
        );
      }
      event.signal.addEventListener('abort', () => anims.forEach((a) => a.cancel()), { once: true });
      await Promise.all([load(), ...anims.map((a) => a.finished.catch(() => {}))]);
    };
    return;
  }

  const book = document.querySelector('.journal');
  if (!book || event.to.pathname !== home) return;

  if (document.startViewTransition) {
    const stage = book.closest('.journal-stage');
    stage.style.viewTransitionName = 'journal-sheet';
    event.signal.addEventListener('abort', () => stage.style.removeProperty('view-transition-name'), { once: true });
    return;
  }

  const load = event.loader;
  event.loader = async () => {
    const exit = book.animate(
      [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 28px' }],
      { duration: 240, easing: 'ease-in', fill: 'forwards' },
    );
    event.signal.addEventListener('abort', () => exit.cancel(), { once: true });
    await Promise.all([load(), exit.finished.catch(() => {})]);
  };
});

document.addEventListener('astro:before-swap', (event) => {
  const fromJournal = Boolean(document.querySelector('.journal'));
  const fromGallery = Boolean(document.querySelector('[data-album-gallery]'));
  const next = event.newDocument;
  if (fromJournal && event.to.pathname === home && event.to.hash === '#tent') {
    // 给恢复的目录单独做入场，避免它在整页快照里已经是完全展开的状态。
    next.body.dataset.journalReturn = document.startViewTransition ? 'snapshot' : 'panel';
  }
  // 只有日志纸面才需要翻页动画；相册灯箱不继承纸张的入场与翻转。
  if (next.body.classList.contains('reading') && next.querySelector('.journal')) {
    next.documentElement.dataset.journalDirection =
      event.sourceElement?.closest('[data-journal-turn]')?.dataset.journalTurn ??
      (event.direction === 'back' ? 'prev' : 'next');
    next.documentElement.dataset.journalMotion = fromJournal ? 'turn' : 'open';
  }
  if (next.querySelector('[data-album-gallery]')) {
    next.documentElement.dataset.albumMotion = fromGallery ? 'switch' : 'open';
  } else {
    delete next.documentElement.dataset.albumMotion;
  }
  next.body.classList.toggle('is-night', document.body.classList.contains('is-night'));
});

document.addEventListener('astro:after-swap', () => {
  // 相册是整页观看状态：焦点交给灯箱，别落到被隐藏的营地图层页头上。
  const gallery = document.querySelector('[data-album-gallery]');
  if (gallery) {
    gallery.focus({ preventScroll: true });
    return;
  }

  const heading = document.getElementById('journal-title') ?? document.querySelector('.hud h1');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('.panel.is-open')) {
    const backLink = document.querySelector('[data-album-gallery] [data-album-close]') ??
      document.querySelector('[data-journal-back]');
    if (backLink) backLink.click();
    else if (document.body.classList.contains('reading')) document.querySelector(`.site-nav a[href="${home}"]`)?.click();
  }
});

document.addEventListener('astro:page-load', () => {
  const stage = document.querySelector('.journal-stage');
  const paper = stage?.querySelector('.post-paper');
  if (!paper) return;

  // 按纸面实际越过视口的距离淡出，开头和末尾的完整纸边仍然清楚。
  function updateEdges() {
    const viewport = stage.getBoundingClientRect();
    const page = paper.getBoundingClientRect();
    const fade = distance => Math.min(80, viewport.height * 0.12, Math.max(0, distance)) + 'px';
    stage.style.setProperty('--fade-top', fade(viewport.top - page.top));
    stage.style.setProperty('--fade-bottom', fade(page.bottom - viewport.bottom));
  }

  const size = new ResizeObserver(updateEdges);
  size.observe(stage);
  size.observe(paper);
  stage.addEventListener('scroll', updateEdges, { passive: true });
  updateEdges();
  document.addEventListener('astro:before-swap', () => {
    size.disconnect();
    stage.removeEventListener('scroll', updateEdges);
  }, { once: true });
});
