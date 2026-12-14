import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const TARGET = new THREE.Vector3(0, 0.7, 0);
const VIEW_DIR = new THREE.Vector3(0.5, 0.38, 0.66).normalize();
const MOBILE = '(max-width: 760px)';

/**
 * 相机、OrbitControls、入场和点击聚焦。
 * 聚焦时保留当前观察方向，只推近并把物件让到浮层之外，用户不会失去方位感。
 */
export function createCameraRig(renderer) {
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 220);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobileQuery = window.matchMedia(MOBILE);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.rotateSpeed = 0.65;
  controls.zoomSpeed = 0.8;
  controls.minDistance = 7.5;
  controls.maxDistance = 96;
  controls.minPolarAngle = 0.55;
  controls.maxPolarAngle = 1.42;
  controls.autoRotateSpeed = 0.14;

  let baseDistance = 30;
  let introActive = !reduceMotion;
  let intro = 0;
  let userInteracted = false;
  let hoverPaused = false;
  let panelOpen = false;
  let saved = null;
  let focusTween = null;

  // 真实光学对焦点：始终锁定在当前聚焦物件的 3D 中心（或全景营地中心），
  // 不受右侧卡片/底部抽屉的构图偏移（controls.target）影响，拖动旋转镜头时主体依然合焦
  const focusTarget = TARGET.clone();
  const desiredFocusTarget = TARGET.clone();

  // 全景鼠标微视差（八音盒手感）：不拖拽、未打开卡片时随鼠标轻移产生极微妙 3D 视差
  const pointerNdc = { x: 0, y: 0 };
  let pointerDragging = false;
  const parallaxOffset = new THREE.Vector3();
  const desiredParallax = new THREE.Vector3();
  const camForward = new THREE.Vector3();
  const camRight = new THREE.Vector3();
  const camUp = new THREE.Vector3();

  if (!reduceMotion) {
    window.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'touch') return;
        pointerDragging = event.buttons > 0;
        pointerNdc.x = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        pointerNdc.y = -(event.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
      },
      { passive: true },
    );
    window.addEventListener('pointerup', () => {
      pointerDragging = false;
    });
    document.addEventListener('mouseleave', () => {
      pointerNdc.x = 0;
      pointerNdc.y = 0;
      pointerDragging = false;
    });
  }

  function computeDistance() {
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const portrait = camera.aspect < 1;
    const vertical = (portrait ? 4.4 : 4.8) / tan; // 岛的投影高度（含树冠），允许裁掉地面边角
    // 手机竖屏尽量拉近，让营地核心（篝火、人物、帐篷、小狗）尽可能铺满画面方便观看与点击
    const horizontal = (portrait ? 3.85 : 4.8) / (tan * camera.aspect);
    return Math.min(80, Math.max(vertical, horizontal) * (portrait ? 0.96 : 1.02));
  }

  function placeCamera(distance) {
    camera.position.copy(TARGET).addScaledVector(VIEW_DIR, distance);
    controls.target.copy(TARGET);
    camera.lookAt(TARGET);
  }

  function updateAutoRotate() {
    controls.autoRotate = !reduceMotion && !userInteracted && !hoverPaused && !panelOpen && !focusTween;
  }

  /** 没有激活物件时，把观察目标强制拉回营地中心，同时保留用户当前的方向和距离。 */
  function recenter() {
    desiredFocusTarget.copy(TARGET);
    focusTarget.copy(TARGET);
    if (controls.target.distanceToSquared(TARGET) < 1e-10) return;
    const offset = camera.position.clone().sub(controls.target);
    const distance = offset.length();
    if (distance < 1e-6) return;
    const dir = offset.normalize();
    controls.target.copy(TARGET);
    camera.position.copy(TARGET).addScaledVector(dir, distance);
    camera.lookAt(TARGET);
  }

  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    baseDistance = computeDistance();
    if (!panelOpen && !focusTween) {
      // 没有激活物件时，屏幕中心永远是营地中心
      saved = null;
      recenter();
      if (!userInteracted) placeCamera(baseDistance * (introActive ? 1.2 : 1));
    }
  }

  function update(dt) {
    // 先撤销上一帧的微视差偏移，避免 OrbitControls 产生累积漂移
    if (parallaxOffset.lengthSq() > 0) {
      camera.position.sub(parallaxOffset);
    }

    if (introActive) {
      intro = Math.min(1, intro + dt / 2.2);
      const eased = 1 - Math.pow(1 - intro, 3);
      if (!userInteracted && !focusTween) placeCamera(baseDistance * (1.2 - 0.2 * eased));
      if (intro >= 1) introActive = false;
    }

    if (focusTween) {
      focusTween.t = Math.min(1, focusTween.t + dt / focusTween.duration);
      const eased = 1 - Math.pow(1 - focusTween.t, 3);
      camera.position.lerpVectors(focusTween.fromPos, focusTween.toPos, eased);
      controls.target.lerpVectors(focusTween.fromTarget, focusTween.toTarget, eased);
      focusTarget.lerpVectors(focusTween.fromFocus, focusTween.toFocus, eased);
      camera.lookAt(controls.target);
      if (focusTween.t >= 1) {
        if (focusTween.kind === 'reset') saved = null;
        focusTween = null;
        updateAutoRotate();
      }
    } else if (focusTarget.distanceToSquared(desiredFocusTarget) > 1e-6) {
      focusTarget.lerp(desiredFocusTarget, 1 - Math.exp(-dt * 10));
    }

    controls.update(dt);

    // 应用柔和阻尼微视差
    if (!reduceMotion && !introActive && !focusTween && !panelOpen && !pointerDragging) {
      camera.getWorldDirection(camForward);
      camRight.crossVectors(camForward, camera.up).normalize();
      camUp.crossVectors(camRight, camForward).normalize();
      desiredParallax
        .set(0, 0, 0)
        .addScaledVector(camRight, pointerNdc.x * 0.55)
        .addScaledVector(camUp, pointerNdc.y * 0.28);
    } else {
      desiredParallax.set(0, 0, 0);
    }

    parallaxOffset.lerp(desiredParallax, 1 - Math.exp(-dt * 4.5));
    if (parallaxOffset.lengthSq() > 1e-6) {
      camera.position.add(parallaxOffset);
      camera.lookAt(controls.target);
    } else {
      parallaxOffset.set(0, 0, 0);
    }
  }

  function focusOn(hotspot) {
    introActive = false;
    if (!saved) {
      // 保存“未激活”时的居中状态；即使之前有偏差，也以 TARGET 为准重新算一次机位
      const distance = camera.position.distanceTo(controls.target);
      const dir = camera.position.clone().sub(controls.target).normalize();
      saved = {
        position: TARGET.clone().addScaledVector(dir, distance),
        target: TARGET.clone(),
      };
    }

    // 优先使用物件自带的无遮挡固定视角，避免从树后或帐篷后方聚焦被挡住
    const toCamera = hotspot.focusView
      ? hotspot.focusView.clone().normalize()
      : camera.position.clone().sub(controls.target).normalize();
    const forward = toCamera.clone().negate();
    const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();

    const mobile = mobileQuery.matches;
    const target = hotspot.focus.clone();
    if (mobile) {
      target.y -= 1.5; // 把物件抬到上半屏，给底部抽屉留位置
    } else {
      target.addScaledVector(right, 1.45); // 把物件让到画面左侧，给右侧卡片留位置
      target.y -= 0.05;
    }

    const distance = hotspot.focusDistance ?? 13;
    const position = target.clone().addScaledVector(toCamera, distance);
    position.y = Math.max(position.y, 3);

    desiredFocusTarget.copy(hotspot.focus);
    focusTween = {
      kind: 'focus',
      fromPos: camera.position.clone(),
      toPos: position,
      fromTarget: controls.target.clone(),
      toTarget: target,
      fromFocus: focusTarget.clone(),
      toFocus: hotspot.focus.clone(),
      t: 0,
      duration: reduceMotion ? 0.001 : 0.72,
    };

    panelOpen = true;
    updateAutoRotate();
  }

  function resetView() {
    panelOpen = false;
    updateAutoRotate();
    if (!saved) {
      recenter();
      return;
    }
    // 关闭后 target 和机位一起缓动回中心：不能先瞬间把 target 跳到中心，
    // 否则摄像机还停在物件旁边，画面会先“跳”一下再拉远。
    // saved 等回程结束再释放，这样回程中点开另一个热点也不会把半路的偏移机位存成新的“中心”。
    desiredFocusTarget.copy(TARGET);
    focusTween = {
      kind: 'reset',
      fromPos: camera.position.clone().sub(parallaxOffset),
      toPos: saved.position.clone(),
      fromTarget: controls.target.clone(),
      toTarget: saved.target.clone(),
      fromFocus: focusTarget.clone(),
      toFocus: TARGET.clone(),
      t: 0,
      duration: reduceMotion ? 0.001 : 0.62,
    };
    updateAutoRotate();
  }

  /** 回到初始默认视角（默认方位与距离），并恢复未交互时的缓慢自转。 */
  function resetToDefault({ instant = false } = {}) {
    introActive = false;
    intro = 1;
    panelOpen = false;
    userInteracted = false;
    saved = null;
    desiredFocusTarget.copy(TARGET);

    const toPos = TARGET.clone().addScaledVector(VIEW_DIR, baseDistance);

    if (instant || reduceMotion) {
      focusTween = null;
      parallaxOffset.set(0, 0, 0);
      desiredParallax.set(0, 0, 0);
      focusTarget.copy(TARGET);
      placeCamera(baseDistance);
      controls.update();
      updateAutoRotate();
      return;
    }

    const currentPos = camera.position.clone().sub(parallaxOffset);
    if (
      currentPos.distanceToSquared(toPos) < 1e-4 &&
      controls.target.distanceToSquared(TARGET) < 1e-4
    ) {
      focusTween = null;
      updateAutoRotate();
      return;
    }

    focusTween = {
      kind: 'reset',
      fromPos: currentPos,
      toPos,
      fromTarget: controls.target.clone(),
      toTarget: TARGET.clone(),
      fromFocus: focusTarget.clone(),
      toFocus: TARGET.clone(),
      t: 0,
      duration: 0.72,
    };
    updateAutoRotate();
  }

  function markInteracted() {
    userInteracted = true;
    introActive = false;
    if (panelOpen) {
      // 面板打开时允许用户拖拽查看，但不把偏移的机位留到关闭之后
      focusTween = null;
    } else {
      // 没有激活物件时被拖拽/缩放：取消任何回程，立刻把目标拉回中心
      focusTween = null;
      recenter();
      saved = null;
    }
    updateAutoRotate();
  }

  function setHoverPaused(value) {
    hoverPaused = value;
    updateAutoRotate();
  }

  function setPanelOpen(value) {
    panelOpen = value;
    updateAutoRotate();
  }

  function skipIntro() {
    introActive = false;
    intro = 1;
    if (!userInteracted && !focusTween) placeCamera(baseDistance);
  }

  resize();
  updateAutoRotate();

  return {
    camera,
    controls,
    focusTarget,
    resize,
    update,
    focusOn,
    resetView,
    resetToDefault,
    markInteracted,
    setHoverPaused,
    setPanelOpen,
    skipIntro,
    isMobile: () => mobileQuery.matches,
  };
}