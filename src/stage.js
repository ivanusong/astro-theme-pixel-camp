import * as THREE from 'three';
import { localize } from './i18n-client.js';

function createSkyEnv(renderer, stops) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 32);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 32);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(tex);
  tex.dispose();
  pmrem.dispose();
  return envRT.texture;
}

/** 渲染器、场景和灯光。只负责“舞台”，不碰营地里有什么。 */
export function createStage(app) {
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    alpha: true,
    powerPreference: 'default',
  });
  renderer.setClearAlpha(0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.domElement.className = 'scene-canvas';
  localize(renderer.domElement, 'aria-label', 'scene.label');
  app.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xb8d4e8, 0.0042);

  // 程序化天空环境贴图（IBL）：让水面、马灯金属、小铁壶真实反射天光与夜色
  const dayEnv = createSkyEnv(renderer, [
    [0.0, '#4f8fd4'],
    [0.42, '#b9dcf2'],
    [0.54, '#f3ebd8'],
    [0.65, '#6c7c58'],
    [1.0, '#443a30'],
  ]);
  const nightEnv = createSkyEnv(renderer, [
    [0.0, '#0a1228'],
    [0.45, '#1d2d54'],
    [0.56, '#36324d'],
    [0.72, '#1f1c2b'],
    [1.0, '#12101a'],
  ]);
  scene.environment = dayEnv;
  scene.environmentIntensity = 0.36;

  const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x8a8668, 1.25);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff3d6, 2.25);
  sun.position.set(-10, 15, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -13;
  sun.shadow.camera.right = 13;
  sun.shadow.camera.top = 14;
  sun.shadow.camera.bottom = -13;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 60;
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 2.6;
  sun.shadow.intensity = 0.9;
  scene.add(sun, sun.target);

  const fill = new THREE.DirectionalLight(0xa8ccff, 0.35);
  fill.position.set(12, 9, -14);
  scene.add(fill);

  // 白昼 (0) ↔ 夜晚 (1) 灯光与雾气配色
  const DAY = {
    fog: new THREE.Color(0xb8d4e8),
    fogDensity: 0.0042,
    hemiSky: new THREE.Color(0xcfe8ff),
    hemiGround: new THREE.Color(0x8a8668),
    hemiIntensity: 0.92,
    sunColor: new THREE.Color(0xfff3d6),
    sunIntensity: 2.25,
    shadowIntensity: 0.9,
    fillColor: new THREE.Color(0xa8ccff),
    fillIntensity: 0.35,
    exposure: 1.04,
  };

  const NIGHT = {
    fog: new THREE.Color(0x16213d),
    fogDensity: 0.0052,
    hemiSky: new THREE.Color(0x5d7ec4),
    hemiGround: new THREE.Color(0x252236),
    hemiIntensity: 0.62,
    sunColor: new THREE.Color(0x9ebcff),
    sunIntensity: 0.78,
    shadowIntensity: 0.62,
    fillColor: new THREE.Color(0x5a76b0),
    fillIntensity: 0.28,
    exposure: 1.02,
  };

  function setDayNight(night) {
    const k = THREE.MathUtils.clamp(night, 0, 1);
    scene.fog.color.lerpColors(DAY.fog, NIGHT.fog, k);
    scene.fog.density = THREE.MathUtils.lerp(DAY.fogDensity, NIGHT.fogDensity, k);

    hemi.color.lerpColors(DAY.hemiSky, NIGHT.hemiSky, k);
    hemi.groundColor.lerpColors(DAY.hemiGround, NIGHT.hemiGround, k);
    hemi.intensity = THREE.MathUtils.lerp(DAY.hemiIntensity, NIGHT.hemiIntensity, k);

    sun.color.lerpColors(DAY.sunColor, NIGHT.sunColor, k);
    sun.intensity = THREE.MathUtils.lerp(DAY.sunIntensity, NIGHT.sunIntensity, k);
    sun.shadow.intensity = THREE.MathUtils.lerp(DAY.shadowIntensity, NIGHT.shadowIntensity, k);

    fill.color.lerpColors(DAY.fillColor, NIGHT.fillColor, k);
    fill.intensity = THREE.MathUtils.lerp(DAY.fillIntensity, NIGHT.fillIntensity, k);

    // 在昼夜过渡中点平滑切换环境贴图并柔和衔接反射强度
    scene.environment = k < 0.5 ? dayEnv : nightEnv;
    const midDip = 1 - Math.sin(k * Math.PI) * 0.45;
    scene.environmentIntensity = THREE.MathUtils.lerp(0.36, 0.24, k) * midDip;

    renderer.toneMappingExposure = THREE.MathUtils.lerp(DAY.exposure, NIGHT.exposure, k);
  }

  return { renderer, scene, setDayNight };
}