import { localize, onLocaleChange } from '../i18n-client.js';

const MOBILE = '(max-width: 760px)';

/**
 * 2D 层：tooltip、右侧卡片/底部抽屉、焦点管理和 Esc。
 * 只做 DOM，不知道 3D 里的对象；交互层通过 hotspot.id 把两边接起来。
 * getSite() 返回当前语言的站点文案，切换语言时已打开的卡片和 tooltip 原地重绘。
 */
export function createOverlay(getSite) {
  const panel = document.getElementById('panel');
  const scrim = document.getElementById('panel-scrim');
  const kicker = panel.querySelector('.panel-kicker');
  const title = panel.querySelector('.panel-title');
  const previews = document.getElementById('easel-previews');
  const tentPosts = document.getElementById('tent-posts');
  const panelContent = panel.querySelector('.panel-content');
  const body = panel.querySelector('.panel-body');
  const casesHost = panel.querySelector('.panel-cases');
  const links = panel.querySelector('.panel-links');
  const closeButton = panel.querySelector('.panel-close');
  const foot = panel.querySelector('.panel-foot');
  const tooltip = document.getElementById('tooltip');
  const tipLabel = tooltip.querySelector('.tooltip-label');
  const tipTip = tooltip.querySelector('.tooltip-tip');

  let handlers = { onClose: () => {}, onNavigate: () => {} };
  let openId = null;
  let hovered = null;
  let lastFocus = null;
  let tipSize = { w: 0, h: 0 };

  const isMobile = () => window.matchMedia(MOBILE).matches;

  function setHandlers(next) {
    handlers = { ...handlers, ...next };
  }

  function resolveHref(link) {
    if (link.href) return link.href;
    if (link.hrefKey) return getSite().links[link.hrefKey] || '';
    return '';
  }

  function renderLinks(content) {
    links.replaceChildren();
    const items = (content.links || []).filter((link) => link.hotspot || resolveHref(link));
    links.hidden = items.length === 0;

    for (const item of items) {
      let el;
      if (item.hotspot) {
        el = document.createElement('button');
        el.type = 'button';
        el.className = 'panel-link';
        el.textContent = item.label;
        el.addEventListener('click', () => handlers.onNavigate(item.hotspot));
      } else {
        el = document.createElement('a');
        el.className = 'panel-link';
        el.href = resolveHref(item);
        el.textContent = item.label;
        if (el.origin !== location.origin && /^https?:$/.test(el.protocol)) {
          el.classList.add('is-external');
          el.target = '_blank';
          el.rel = 'noreferrer noopener';
        }
      }
      links.appendChild(el);
    }
  }

  function renderCases(content) {
    casesHost.replaceChildren();
    const items = content.cases || [];
    casesHost.hidden = items.length === 0;

    for (const item of items) {
      const href = item.href || (item.hrefKey ? getSite().links[item.hrefKey] : '');
      const el = document.createElement(href ? 'a' : 'article');
      el.className = 'case-card';
      if (href) {
        el.href = href;
        el.classList.add('is-external');
        el.target = '_blank';
        el.rel = 'noreferrer noopener';
      }

      const meta = document.createElement('p');
      meta.className = 'case-meta';
      meta.textContent = item.meta || '';

      const caseTitle = document.createElement('h3');
      caseTitle.className = 'case-title';
      caseTitle.textContent = item.title || '';

      const caseBody = document.createElement('p');
      caseBody.className = 'case-body';
      caseBody.textContent = item.body || '';

      el.append(meta, caseTitle, caseBody);
      casesHost.appendChild(el);
    }
  }

  function render(id) {
    const content = getSite().hotspots[id];
    if (!content) return false;

    kicker.textContent = content.kicker || '';
    title.textContent = content.title || content.label || '';
    body.replaceChildren();
    for (const paragraph of content.body || []) {
      const p = document.createElement('p');
      p.textContent = paragraph;
      body.appendChild(p);
    }
    panel.classList.toggle('is-directory', id === 'easel' || id === 'tent');
    previews.hidden = id !== 'easel';
    tentPosts.hidden = id !== 'tent';
    renderLinks(content);
    renderCases(content);
    localize(foot, 'text', isMobile() ? 'panel.footTouch' : 'panel.foot');
    return true;
  }

  function show(id, { resume = false } = {}) {
    if (!getSite().hotspots[id]) return;

    if (!openId) lastFocus = document.activeElement;
    openId = id;
    render(id);

    hideTooltip();
    if (!resume) panelContent.scrollTop = 0;
    panel.inert = false;
    panel.setAttribute('aria-hidden', 'false');
    panel.classList.add('is-open');
    scrim.classList.add('is-visible');
    document.body.classList.add('panel-open');

    requestAnimationFrame(() => {
      title.focus({ preventScroll: true });
    });
  }

  function hide({ restoreFocus = true } = {}) {
    if (!openId) return;
    openId = null;
    hovered = null;
    hideTooltip();
    panel.classList.remove('is-open');
    panel.setAttribute('aria-hidden', 'true');
    panel.inert = true;
    scrim.classList.remove('is-visible');
    document.body.classList.remove('panel-open');

    if (!restoreFocus) {
      lastFocus = null;
      return;
    }
    const target = lastFocus?.isConnected && lastFocus !== document.body
      ? lastFocus
      : document.querySelector('.site-nav a[aria-current]');
    target?.focus({ preventScroll: true });
    lastFocus = null;
  }

  function hideTooltip() {
    tooltip.classList.remove('is-visible');
    tooltip.setAttribute('aria-hidden', 'true');
  }

  function setHover(hotspot) {
    hovered = hotspot;
    if (!hotspot) {
      hideTooltip();
      return;
    }
    const content = getSite().hotspots[hotspot.id];
    if (!content || openId === hotspot.id) {
      hideTooltip();
      return;
    }

    tipLabel.textContent = content.label || '';
    tipTip.textContent = content.tip || '';
    tipTip.hidden = !content.tip;
    tooltip.classList.add('is-visible');
    tooltip.setAttribute('aria-hidden', 'false');
    // 尺寸只在内容变化时读一次，之后每帧只改坐标
    tipSize = { w: tooltip.offsetWidth || 0, h: tooltip.offsetHeight || 0 };
  }

  function update(camera) {
    if (!hovered || openId === hovered.id) return;

    const p = hovered.anchor.clone().project(camera);
    if (p.z < -1 || p.z > 1) {
      hideTooltip();
      return;
    }

    const x = (p.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-p.y * 0.5 + 0.5) * window.innerHeight;
    const half = Math.min(tipSize.w / 2, window.innerWidth / 2 - 12);
    const left = Math.min(Math.max(x, half + 12), window.innerWidth - half - 12);
    const top = Math.max(y - 14, tipSize.h + 16);

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }

  closeButton.addEventListener('click', () => handlers.onClose());
  scrim.addEventListener('click', () => handlers.onClose());

  document.addEventListener('keydown', (event) => {
    if (!openId) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      handlers.onClose();
    }
  });

  panel.inert = true;

  // 切换语言：只重绘文字，不动焦点和滚动位置。
  onLocaleChange(() => {
    if (openId) render(openId);
    if (hovered) setHover(hovered);
  });

  return {
    show,
    hide,
    setHover,
    update,
    setHandlers,
    isOpen: () => openId !== null,
  };
}