import { localize } from './i18n-client.js';

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/**
 * 首页 3D 场景加载进度条控制器。
 *
 * 弱网时大部分耗时在动态加载 `main.js`（Three.js + 体素场景，约 600KB），
 * 原生 dynamic import 不暴露字节进度，因此下载阶段用平滑渐近曲线推进到 86%，
 * 模块到达后按真实初始化里程碑（建场景 → 首帧渲染）推到 100% 再淡出。
 */
export function bootCampScene() {
  const root = document.getElementById('scene-loader');
  if (!root || root.dataset.booted) return;
  root.dataset.booted = '1';

  const bar = root.querySelector('.scene-loader-bar');
  const fill = root.querySelector('.scene-loader-fill');
  const label = root.querySelector('.scene-loader-label');
  const percentEl = root.querySelector('.scene-loader-percent');
  const retryBtn = root.querySelector('.scene-loader-retry');

  let progress = 0;
  let trickleRaf = 0;
  let startedAt = 0;
  let loading = false;

  function setProgress(next) {
    const clamped = Math.max(progress, Math.min(100, next));
    progress = clamped;
    const rounded = Math.round(clamped);
    if (fill) fill.style.transform = `scaleX(${clamped / 100})`;
    if (percentEl) percentEl.textContent = `${rounded}%`;
    if (bar) bar.setAttribute('aria-valuenow', String(rounded));
  }

  function stopTrickle() {
    if (trickleRaf) {
      cancelAnimationFrame(trickleRaf);
      trickleRaf = 0;
    }
  }

  function startTrickle() {
    stopTrickle();
    startedAt = performance.now();
    const step = (now) => {
      const elapsed = now - startedAt;
      // 1.5s ~ 32%，4s ~ 61%，8s ~ 79%，渐近逼近 86%，不会提前到 100% 也不会完全卡死。
      const target = 86 * (1 - Math.exp(-elapsed / 3200));
      setProgress(target);
      trickleRaf = requestAnimationFrame(step);
    };
    trickleRaf = requestAnimationFrame(step);
  }

  function dismiss() {
    stopTrickle();
    setProgress(100);
    const hide = () => {
      if (root.hidden) return;
      root.hidden = true;
    };
    setTimeout(() => {
      root.classList.add('is-done');
      root.addEventListener('transitionend', hide, { once: true });
      setTimeout(hide, 450);
    }, 160);
  }

  function showError() {
    stopTrickle();
    root.classList.add('is-error');
    localize(label, 'text', 'loader.error');
    if (retryBtn) retryBtn.hidden = false;
  }

  async function load() {
    if (loading) return;
    loading = true;
    root.classList.remove('is-error');
    if (retryBtn) retryBtn.hidden = true;
    localize(label, 'text', 'loader.loading');
    startTrickle();

    try {
      const { initCamp } = await import('./main.js');
      stopTrickle();
      localize(label, 'text', 'loader.building');
      setProgress(90);
      // 让浏览器先把 90% 和文案画出来，再跑同步建场景。
      await nextFrame();
      initCamp({
        onProgress(value) {
          if (value >= 100) dismiss();
          else setProgress(value);
        },
      });
    } catch (error) {
      console.error('Failed to load camp scene:', error);
      loading = false;
      showError();
    }
  }

  retryBtn?.addEventListener('click', () => {
    progress = 0;
    setProgress(0);
    load();
  });

  // 正文先绘制，营地随后初始化。
  requestAnimationFrame(() => requestAnimationFrame(load));
}
