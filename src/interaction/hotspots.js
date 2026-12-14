import { home } from '../lib/base.js';
import { navigate } from 'astro:transitions/client';
import * as THREE from 'three';
import { createOverlay } from './overlay.js';

const RING_GEO = new THREE.RingGeometry(0.88, 1, 40);
const MARKER_GEO = new THREE.BoxGeometry(0.11, 0.11, 0.11);
const PROXY_MAT = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const WARM = new THREE.Color(0xffe2c4);

/**
 * 3D 拾取、悬停高亮、点击聚焦和 URL 状态。
 *
 * 每个热点有一个不可见的大 hitbox：鼠标容易命中，手指也好点。
 * 场景里的地形和树只作为遮挡物，草/云/雾不参与拾取，避免 hover 抖动。
 */
export function createInteraction({ camera, rig, scene, dom, hotspots, occluders, getSite, audio }) {
  const overlay = createOverlay(getSite);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const entries = [];
  const entriesById = new Map();

  for (const hotspot of hotspots) {
    hotspot.object.userData.hotspotId = hotspot.id;

    // 不可见代理：raycaster 不检查 visible，渲染器跳过它
    const proxy = new THREE.Mesh(
      new THREE.SphereGeometry(hotspot.hitRadius ?? 0.8, 12, 8),
      PROXY_MAT,
    );
    proxy.position.copy(hotspot.hit ?? hotspot.anchor);
    proxy.userData.hotspotId = hotspot.id;
    proxy.visible = false;
    scene.add(proxy);

    // 每个热点独立克隆材质，hover 只暖这一件东西
    const clones = new Map();
    const materials = [];
    hotspot.object.traverse((object) => {
      if (object.isSprite) {
        // 烟、光晕不参与拾取，否则会抢走火的命中
        object.raycast = () => {};
        return;
      }
      if (!object.isMesh || !object.material) return;

      const replace = (material) => {
        if (!material || !('emissive' in material)) return material;
        let clone = clones.get(material);
        if (!clone) {
          clone = material.clone();
          clones.set(material, clone);
          materials.push(clone);
        }
        return clone;
      };

      if (Array.isArray(object.material)) object.material = object.material.map(replace);
      else object.material = replace(object.material);
    });

    const ring = new THREE.Mesh(
      RING_GEO,
      new THREE.MeshBasicMaterial({
        color: 0xffb066,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    ring.position.copy(hotspot.ground);
    ring.position.y += 0.03;
    ring.rotation.x = -Math.PI / 2;
    ring.scale.setScalar(hotspot.ringRadius ?? 1);
    ring.visible = false;
    scene.add(ring);

    const marker = new THREE.Mesh(
      MARKER_GEO,
      new THREE.MeshBasicMaterial({
        color: 0xffd08a,
        transparent: true,
        opacity: 0.3,
        toneMapped: false,
        depthWrite: false,
      }),
    );
    marker.position.copy(hotspot.anchor);
    marker.rotation.set(Math.PI / 4, Math.PI / 4, 0);
    scene.add(marker);

    const entry = {
      hotspot,
      proxy,
      materials,
      ring,
      marker,
      level: 0,
      hoverLevel: 0,
      lastEmissive: 0,
      phase: entries.length * 1.7,
    };
    entries.push(entry);
    entriesById.set(hotspot.id, entry);
  }

  const pickTargets = [
    ...hotspots.map((hotspot) => hotspot.object),
    ...entries.map((entry) => entry.proxy),
    ...occluders,
  ];

  let hovered = null;
  let activeId = null;
  let pushed = false;
  let pendingHomeReset = false;
  let pointerInside = false;
  let pointerDirty = false;
  let pointerPos = { x: 0, y: 0 };
  let pointerType = 'mouse';
  let down = null;
  let dragging = false;
  let pointers = new Set();

  function setHovered(entry) {
    if (hovered === entry) return;
    hovered = entry;
    dom.style.cursor = entry ? 'pointer' : '';
    overlay.setHover(entry ? entry.hotspot : null);
    rig.setHoverPaused(Boolean(entry));
  }

  function setDragging(next) {
    if (dragging === next) return;
    dragging = next;
    dom.classList.toggle('is-dragging', dragging);
  }

  let domRect = null;
  window.addEventListener('resize', () => {
    domRect = null;
  }, { passive: true });

  function pickAt(clientX, clientY) {
    const rect = domRect || (domRect = dom.getBoundingClientRect());
    pointer.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickTargets, true);
    if (!hits.length) return null;

    let object = hits[0].object;
    while (object) {
      if (object.userData.hotspotId) return entriesById.get(object.userData.hotspotId) || null;
      object = object.parent;
    }
    return null;
  }

  function syncNavigation() {
    const nav = document.querySelector('.site-nav');
    const hotspot = activeId && nav?.querySelector(`[data-hotspot="${CSS.escape(activeId)}"]`);
    const next = hotspot || nav?.querySelector(`a[href="${home}"]`);
    const current = nav?.querySelector('[aria-current]');
    if (!next || current === next) return;

    current?.removeAttribute('aria-current');
    next.setAttribute('aria-current', hotspot ? 'location' : 'page');
  }

  function open(id, { fromHistory = false } = {}) {
    const entry = entriesById.get(id);
    if (!entry) return;
    if (activeId === id) {
      requestClose();
      return;
    }

    const switching = activeId !== null;
    activeId = id;
    syncNavigation();
    setHovered(null);
    overlay.show(id);
    rig.focusOn(entry.hotspot);
    audio?.playFocus('in');

    if (!fromHistory) {
      navigate(`#${id}`, { history: switching ? 'replace' : 'push' });
      if (!switching) pushed = true;
    }

    console.info(JSON.stringify({ event: 'hotspot_open', id, ts: new Date().toISOString() }));
  }

  function close({ fromHistory = false, resetCamera = true } = {}) {
    if (!activeId) return;
    const id = activeId;
    activeId = null;
    syncNavigation();
    overlay.hide();
    if (resetCamera) rig.resetView();
    audio?.playFocus('out');
    if (!fromHistory) history.replaceState(history.state, '', location.pathname + location.search);
    pushed = false;
    console.info(JSON.stringify({ event: 'hotspot_close', id, ts: new Date().toISOString() }));
  }

  function requestClose() {
    if (!activeId) return;
    if (pushed) history.back();
    else close();
  }

  overlay.setHandlers({ onClose: requestClose, onNavigate: open });

  // 首页内的目录点击复用热点开窗逻辑；左上角标题与底栏首页按钮统一复位到初始默认视角。
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const homeLink = target.closest('a[data-home-reset]');
    if (homeLink) {
      if (document.body.classList.contains('reading')) {
        // 跨页返回首页：交由 Astro 保留转场动画，落地后把机位重置为默认视角。
        pendingHomeReset = true;
        return;
      }
      event.preventDefault();
      if (activeId) close({ resetCamera: false });
      rig.resetToDefault();
      return;
    }

    if (document.body.classList.contains('reading')) return;
    const link = target.closest('.site-nav a[data-hotspot]');
    const id = link?.dataset.hotspot;
    if (!entriesById.has(id)) return;
    event.preventDefault();
    if (id !== activeId) open(id);
  }, { capture: true });

  dom.addEventListener('pointerenter', (event) => {
    pointerInside = true;
    pointerType = event.pointerType;
    pointerPos = { x: event.clientX, y: event.clientY };
    if (pointerType !== 'touch') pointerDirty = true;
  });

  dom.addEventListener('pointermove', (event) => {
    pointerType = event.pointerType;
    pointerPos = { x: event.clientX, y: event.clientY };
    pointerInside = true;

    if (pointers.size > 1) {
      setDragging(true);
      setHovered(null);
      return;
    }

    if (down && event.pointerId === down.id) {
      const threshold = down.type === 'touch' ? 10 : 6;
      if (!dragging && Math.hypot(event.clientX - down.x, event.clientY - down.y) > threshold) {
        setDragging(true);
        setHovered(null);
        rig.markInteracted();
      }
    }

    if (pointerType !== 'touch' && !dragging) pointerDirty = true;
  });

  dom.addEventListener('pointerleave', () => {
    if (pointers.size > 0) return;
    pointerInside = false;
    pointerDirty = false;
    setHovered(null);
  });

  dom.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointers.add(event.pointerId);
    pointerType = event.pointerType;

    if (pointers.size > 1) {
      setDragging(true);
      setHovered(null);
      rig.markInteracted();
      return;
    }

    down = { id: event.pointerId, x: event.clientX, y: event.clientY, type: event.pointerType };
    setDragging(false);
  });

  dom.addEventListener('pointerup', (event) => {
    const isDown = down && event.pointerId === down.id;
    pointers.delete(event.pointerId);
    if (!isDown) {
      if (pointers.size === 0) setDragging(false);
      return;
    }

    const wasDragging = dragging;
    down = null;
    setDragging(false);
    if (wasDragging) {
      if (pointerType !== 'touch' && pointerInside) pointerDirty = true;
      return;
    }
    if (pointers.size > 0) return;

    const entry = pickAt(event.clientX, event.clientY);
    if (entry) open(entry.hotspot.id);
    else if (activeId) requestClose();
  });

  dom.addEventListener('pointercancel', (event) => {
    pointers.delete(event.pointerId);
    if (down && event.pointerId === down.id) down = null;
    setDragging(false);
    setHovered(null);
  });

  window.addEventListener('blur', () => {
    pointers.clear();
    down = null;
    setDragging(false);
    setHovered(null);
  });

  dom.addEventListener(
    'wheel',
    () => {
      rig.markInteracted();
      setHovered(null);
    },
    { passive: true },
  );

  function update(dt, t) {
    if (pointerInside && pointerDirty && !dragging && pointerType !== 'touch') {
      pointerDirty = false;
      setHovered(pickAt(pointerPos.x, pointerPos.y));
    }

    for (const entry of entries) {
      const isHovered = entry === hovered;
      const isActive = entry.hotspot.id === activeId;
      const target = isHovered || isActive ? 1 : 0;
      const hoverTarget = isHovered && !isActive ? 1 : 0;

      const damp = 1 - Math.exp(-dt * 13);
      entry.level += (target - entry.level) * damp;
      if (entry.level < 0.002 && target === 0) entry.level = 0;

      entry.hoverLevel += (hoverTarget - entry.hoverLevel) * damp;
      if (entry.hoverLevel < 0.002 && hoverTarget === 0) entry.hoverLevel = 0;

      // 悬停时只给极轻的暖意提示；点击聚焦后彻底关闭自发光，保留物件原本色彩与明暗
      if (entry.materials.length) {
        const intensity = entry.hoverLevel * 0.06;
        if (intensity !== entry.lastEmissive) {
          entry.lastEmissive = intensity;
          for (const material of entry.materials) {
            material.emissive.copy(WARM);
            material.emissiveIntensity = intensity;
          }
        }
      }

      const pulse = Math.sin(t * 3.4 + entry.phase) * 0.5 + 0.5;
      entry.ring.visible = entry.marker.visible && entry.level > 0.01;
      if (entry.ring.visible) {
        entry.ring.material.opacity = entry.level * (0.28 + pulse * 0.12);
        const scale = (entry.hotspot.ringRadius ?? 1) * (1 + entry.level * 0.02 + pulse * 0.006);
        entry.ring.scale.setScalar(scale);
      }

      const bob = Math.sin(t * 1.7 + entry.phase) * 0.055;
      entry.marker.position.y = entry.hotspot.anchor.y + bob;
      entry.marker.material.opacity = Math.min(0.95, 0.28 + entry.level * 0.62 + pulse * 0.04);
      entry.marker.scale.setScalar(1 + entry.level * 0.42);
      entry.marker.rotation.y = Math.PI / 4 + t * 0.4;
    }

    overlay.update(camera);
  }

  function syncRoute() {
    const shouldResetHome = pendingHomeReset;
    pendingHomeReset = false;

    const showMarkers = !document.body.classList.contains('reading-journal');
    for (const entry of entries) {
      entry.marker.visible = showMarkers;
      entry.ring.visible = false;
    }
    if (document.body.classList.contains('reading')) {
      overlay.hide({ restoreFocus: false });
      setHovered(null);
      rig.setPanelOpen(true);
      return;
    }

    const id = location.hash.slice(1);
    if (entriesById.has(id)) {
      if (id !== activeId) open(id, { fromHistory: true });
      else {
        syncNavigation();
        if (!overlay.isOpen()) overlay.show(id, { resume: true });
      }
    } else if (shouldResetHome) {
      close({ fromHistory: true, resetCamera: false });
      rig.resetToDefault({ instant: true });
    } else {
      close({ fromHistory: true });
      rig.setPanelOpen(false);
    }
  }

  function init() {
    if (location.hash || document.body.classList.contains('reading')) rig.skipIntro();
    syncRoute();
    window.addEventListener('popstate', () => {
      pushed = false;
      // 跨页面返回交给 Astro 完成 swap 后同步。
      if ((location.pathname === home) === !document.body.classList.contains('reading')) syncRoute();
    });
    document.addEventListener('astro:after-swap', () => {
      pushed = false;
      syncRoute();
    });
  }

  init();

  return { update, open, close, toggle: (id) => (activeId === id ? requestClose() : open(id)) };
}
