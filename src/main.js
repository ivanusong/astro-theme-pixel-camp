import { createAmbienceAudio } from './audio.js';
import { createCameraRig } from './camera.js';
import { getSite } from './content.js';
import { createDofRenderer } from './dof.js';
import { getLocale, localize } from './i18n-client.js';
import { createInteraction } from './interaction/hotspots.js';
import { createStage } from './stage.js';
import { createWorld } from './world/index.js';

let initialized = false;

export function initCamp({ onProgress } = {}) {
  if (initialized) {
    onProgress?.(100);
    return;
  }
  initialized = true;

  const app = document.getElementById('app');

  const stage = createStage(app);
  const dof = createDofRenderer(stage.renderer);
  const audio = createAmbienceAudio();
  onProgress?.(94);

  const world = createWorld();
  stage.scene.add(world.group);
  onProgress?.(98);

  const rig = createCameraRig(stage.renderer);

const interaction = createInteraction({
  camera: rig.camera,
  rig,
  scene: stage.scene,
  dom: stage.renderer.domElement,
  hotspots: world.hotspots,
  occluders: world.occluders,
  getSite: () => getSite(getLocale()),
  audio,
});



const themeToggle = document.getElementById('theme-toggle');
const themeLabel = themeToggle?.querySelector('.theme-label');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 默认以夜晚模式进入，访客可随时点击右上角按钮切换到白昼
let mode = 'night';
let targetNight = 1;
let nightLevel = 1;

function syncThemeUI() {
  const isNight = mode === 'night';
  document.body.classList.toggle('is-night', isNight);
  themeToggle?.setAttribute('aria-pressed', String(isNight));
  localize(themeToggle, 'title', isNight ? 'theme.toDay' : 'theme.toNight');
  localize(themeLabel, 'text', isNight ? 'theme.night' : 'theme.day');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isNight ? '#0a1124' : '#5f9bd4');
}

function setMode(nextMode, { instant = false } = {}) {
  mode = nextMode;
  targetNight = mode === 'night' ? 1 : 0;
  if (instant || reduceMotion) nightLevel = targetNight;
  syncThemeUI();
  stage.setDayNight(nightLevel);
  audio.setNight(nightLevel);
}

document.addEventListener('astro:after-swap', syncThemeUI);
setMode(mode, { instant: true });

themeToggle?.addEventListener('click', () => {
  setMode(mode === 'night' ? 'day' : 'night');
  boost(1200);
});

const audioToggle = document.getElementById('audio-toggle');
audioToggle?.addEventListener('click', () => {
  const on = audio.toggle();
  audio.setNight(nightLevel);
  audioToggle.setAttribute('aria-pressed', String(on));
  localize(audioToggle, 'title', on ? 'audio.turnOff' : 'audio.turnOn');
});

const journal = world.journal;
let reading = document.body.classList.contains('reading-journal');
const doorCut = 0.5;
let passage = reading ? 1 : 0;
let crossing = false;
const exterior = rig.camera.clone();
function syncJournalView() {
  const next = document.body.classList.contains('reading-journal');
  if (next !== reading) {
    reading = next;
    crossing = !reduceMotion && !document.body.classList.contains('gallery');
    if (crossing) {
      if (reading) exterior.copy(rig.camera, false);
      boost(850);
    } else passage = reading ? 1 : 0;
  }
  exterior.aspect = rig.camera.aspect;
  journal.frame(rig.camera.aspect);
  app.classList.toggle('reading-focus', crossing ? passage >= doorCut : reading);
  document.body.classList.toggle('crossing-tent', crossing);
}
syncJournalView();
document.addEventListener('astro:after-swap', syncJournalView);

const IDLE_FRAME_MS = 1000 / 30 - 2;
const ACTIVE_FRAME_MS = 1000 / 60 - 2;

let rafId = 0;
let lastRender = 0;
let elapsed = 0;
let activeUntil = performance.now() + 2600; // 入场动画期间保持高帧率

const fpsCounter = document.getElementById('fps-counter');
let fpsFrames = 0;
let fpsSampleStart = 0;
let lastFpsText = '';

function boost(ms = 1200) {
  activeUntil = Math.max(activeUntil, performance.now() + ms);
}

window.addEventListener('resize', () => {
  rig.resize();
  syncJournalView();
  dof.resize(window.innerWidth, window.innerHeight);
  boost(400);
});

const dom = stage.renderer.domElement;
dom.addEventListener('pointerdown', () => boost(1200), { passive: true });
dom.addEventListener(
  'pointermove',
  (event) => {
    if (event.buttons > 0) boost(600);
  },
  { passive: true },
);
dom.addEventListener('wheel', () => boost(1200), { passive: true });
window.addEventListener('click', () => boost(1200), { passive: true });
window.addEventListener('keydown', () => boost(1000), { passive: true });

let firstFrameRendered = false;

function schedule() {
  if (!rafId && !document.hidden) {
    rafId = requestAnimationFrame(tick);
  }
}

function tick(now) {
  rafId = 0;
  if (document.hidden) return;

  const minInterval = now < activeUntil ? ACTIVE_FRAME_MS : IDLE_FRAME_MS;
  if (lastRender && now - lastRender < minInterval) {
    schedule();
    return;
  }

  const dt = lastRender ? Math.min((now - lastRender) / 1000, 0.06) : 0;
  lastRender = now;
  elapsed += dt;

  if (nightLevel !== targetNight) {
    const step = dt / 0.85;
    if (Math.abs(targetNight - nightLevel) <= step) {
      nightLevel = targetNight;
    } else {
      nightLevel += Math.sign(targetNight - nightLevel) * step;
    }
    stage.setDayNight(nightLevel);
    audio.setNight(nightLevel);
  }

  rig.update(dt);
  let camera = reading ? journal.camera : rig.camera;
  let focus = reading ? journal.focus : rig.focusTarget;
  if (crossing) {
    // 在遮光最深的一小段内切换朝向，随后帐内机位减速落座。
    passage = Math.max(0, Math.min(1, passage + (reading ? dt : -dt) / 0.76));
    const shade = Math.max(0, Math.min(1, (0.25 - Math.abs(passage - doorCut)) / 0.20));
    app.style.setProperty('--tent-shade', String(shade * shade * (3 - 2 * shade)));
    if (passage < doorCut) {
      const t = passage / doorCut;
      camera = journal.crossDoor(reading ? exterior : rig.camera, t * t * (3 - 2 * t));
      focus = rig.focusTarget;
    } else {
      camera = journal.settleInside((passage - doorCut) / (1 - doorCut));
      focus = journal.focus;
    }
    app.classList.toggle('reading-focus', passage >= doorCut);
    if (passage === (reading ? 1 : 0)) {
      crossing = false;
      app.style.removeProperty('--tent-shade');
      document.body.classList.remove('crossing-tent');
    }
  }
  world.update(elapsed, nightLevel, camera);
  interaction.update(dt, elapsed);
  dof.render(stage.scene, camera, focus, nightLevel, elapsed);

  if (!firstFrameRendered) {
    firstFrameRendered = true;
    onProgress?.(100);
  }

  if (fpsCounter) {
    if (!fpsSampleStart) {
      fpsSampleStart = now;
    } else {
      fpsFrames += 1;
      const sampleElapsed = now - fpsSampleStart;
      if (sampleElapsed >= 500) {
        const fps = Math.round((fpsFrames * 1000) / sampleElapsed);
        const text = `${fps} FPS`;
        if (text !== lastFpsText) {
          fpsCounter.textContent = text;
          lastFpsText = text;
        }
        fpsFrames = 0;
        fpsSampleStart = now;
      }
    }
  }

  schedule();
}

document.addEventListener('visibilitychange', () => {
  audio.setSuspended(document.hidden);
  if (document.hidden) {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  } else {
    lastRender = 0;
    fpsFrames = 0;
    fpsSampleStart = 0;
    boost(600);
    schedule();
  }
});

schedule();
}