import * as THREE from 'three';
import { VoxelBuilder } from '../voxel.js';
import { TREES } from './layout.js';
import { surfaceAt } from './terrain.js';

const BIRD_COUNT = 5;
const ORBIT_RADIUS = 7.6;
const BASE_HEIGHT = 7.3;
const ORBIT_SPEED = 0.075; // 弧度/秒：约 84 秒绕营地一圈
const START_AZIMUTH = 0.45;

// back 是沿轨道落后的角度；第二队晚约 24 秒经过同一片天空。
const FORMATION = [
  { back: 0.0, side: 0.0, lift: 0.0 },
  { back: 0.105, side: -0.78, lift: 0.1 },
  { back: 0.115, side: 0.82, lift: -0.08 },
  { back: 1.8, side: 0.25, lift: 0.4 },
  { back: 1.92, side: 0.88, lift: 0.24 },
];

/** 身体（带顶冠、眼神光眼睛、双层喙、收起的小脚、分叉尾羽）与分层翼尖，各自合并为 1 个几何体。 */
function makeBirdGeometry() {
  const bodyVox = new VoxelBuilder();
  // 躯干：蓝灰背 + 奶油白腹 + 暖杏胸脯
  bodyVox.box([0, 0, 0], [0.14, 0.12, 0.3], {
    top: '#6786a8',
    side: '#9cb3cb',
    bottom: '#fcf6ea',
  });
  bodyVox.box([0, -0.022, 0.105], [0.125, 0.095, 0.12], '#f5dfc2'); // 暖胸毛
  // 头部 + 深蓝灰头冠
  bodyVox.box([0, 0.048, 0.195], [0.112, 0.104, 0.126], {
    top: '#5f7e9f',
    side: '#f2f5f8',
    bottom: '#fcf6ea',
  });
  bodyVox.box([0, 0.104, 0.185], [0.096, 0.026, 0.11], '#516e8f');
  // 亮橙黄上下喙
  bodyVox.box([0, 0.042, 0.285], [0.042, 0.03, 0.076], '#f2aa3c');
  bodyVox.box([0, 0.022, 0.268], [0.034, 0.018, 0.046], '#d98829');
  // 双眼 + 白色眼神高光
  for (const sx of [-1, 1]) {
    bodyVox.box([sx * 0.058, 0.062, 0.214], [0.016, 0.028, 0.028], '#1d1b24');
    bodyVox.box([sx * 0.062, 0.07, 0.222], [0.01, 0.01, 0.01], '#ffffff');
    // 飞行时收在腹下的小爪子
    bodyVox.box([sx * 0.036, -0.068, -0.065], [0.02, 0.022, 0.052], '#e09a3e');
  }
  // 尾基 + 深灰蓝分叉尾羽
  bodyVox.box([0, 0.012, -0.185], [0.102, 0.034, 0.1], '#6786a8', { rot: [0.2, 0, 0] });
  for (const sx of [-1, 1]) {
    bodyVox.box([sx * 0.036, 0.032, -0.268], [0.052, 0.022, 0.12], '#3a4c63', {
      rot: [0.28, sx * 0.16, 0],
    });
  }

  // 翅膀：内翼浅灰蓝 → 中翼蓝灰 → 阶梯后掠的深色飞羽翼尖（翼根在 x=0）
  const wingVox = new VoxelBuilder();
  wingVox.box([0.085, 0, 0], [0.17, 0.032, 0.18], {
    top: '#6e8dad',
    side: '#8aa3be',
    bottom: '#f2f6fa',
  });
  wingVox.box([0.23, 0.006, -0.024], [0.15, 0.026, 0.14], {
    top: '#597696',
    side: '#6e8dad',
    bottom: '#e2ebf3',
  });
  wingVox.box([0.34, 0.012, -0.048], [0.11, 0.02, 0.095], '#3a4c63');
  wingVox.box([0.41, 0.016, -0.068], [0.06, 0.016, 0.055], '#2c3a4c');

  const body = bodyVox.build(null).geometry;
  const wing = wingVox.build(null).geometry;
  return { body, wing };
}

/**
 * 白天在营地上空结队巡航的像素飞鸟。
 * 身体 + 两翼共用 2 个 InstancedMesh；夜里整体缩小隐藏，不干扰星空。
 */
export function createBirds(rnd) {
  const group = new THREE.Group();
  const { body, wing } = makeBirdGeometry();

  const bodyMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0,
    flatShading: true,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0,
    side: THREE.DoubleSide,
    flatShading: true,
  });

  const bodies = new THREE.InstancedMesh(body, bodyMat, BIRD_COUNT);
  const wings = new THREE.InstancedMesh(wing, wingMat, BIRD_COUNT * 2);
  bodies.frustumCulled = false;
  wings.frustumCulled = false;
  group.add(bodies, wings);

  const birds = FORMATION.map((slot, i) => ({
    ...slot,
    flapSpeed: 4.6 + rnd() * 1.6,
    flapPhase: rnd() * Math.PI * 2,
    bobPhase: rnd() * Math.PI * 2,
    bob: 0.16 + rnd() * 0.2,
    bank: (i === 0 ? 1 : -1) * (0.08 + rnd() * 0.06),
    scale: 0.72 + rnd() * 0.1,
  }));

  const treetops = TREES.map(tree => ({ ...tree, top: surfaceAt(tree.x, tree.z) + tree.h + 2 }));
  const bodyMatrix = new THREE.Matrix4();
  const wingMatrix = new THREE.Matrix4();
  const offsetMatrix = new THREE.Matrix4();
  const scaleMatrix = new THREE.Matrix4();
  const rotation = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  let portrait = window.innerHeight > window.innerWidth;
  window.addEventListener(
    'resize',
    () => {
      portrait = window.innerHeight > window.innerWidth;
    },
    { passive: true },
  );

  function update(t, night = 0) {
    // 入夜后鸟群退场；用缩放而不是透明，省掉每帧的排序开销。
    const daylight = 1 - THREE.MathUtils.smoothstep(night, 0.18, 0.62);
    group.visible = daylight > 0.02;
    if (!group.visible) return;

    // 竖屏默认机位会拉远很多。把鸟群抬高、放大，仍然落在树冠上方的天空里。
    const baseHeight = portrait ? 12 : BASE_HEIGHT;
    const sizeMul = portrait ? 1.45 : 1;

    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const az =
        START_AZIMUTH +
        t * ORBIT_SPEED -
        b.back +
        Math.sin(t * 0.19 + b.bobPhase) * 0.012;

      const radius = ORBIT_RADIUS + b.side;
      const y =
        baseHeight +
        b.lift +
        Math.sin(t * 0.52 + b.bobPhase) * b.bob;

      position.set(Math.cos(az) * radius, y, Math.sin(az) * radius);
      for (const tree of treetops) {
        const distance = Math.hypot(position.x - tree.x, position.z - tree.z);
        const climb = 1 - THREE.MathUtils.smoothstep(distance, 3.6, 5.8);
        position.y = Math.max(position.y, y + climb * Math.max(0, tree.top + 0.55 - y));
      }

      // 本地 +Z 是飞行方向；速度方向为轨道切线 (-sin, 0, cos)。
      euler.set(-0.06, -az, b.bank + Math.sin(t * 0.4 + b.bobPhase) * 0.06);
      quaternion.setFromEuler(euler);
      scale.setScalar(b.scale * sizeMul * daylight);
      bodyMatrix.compose(position, quaternion, scale);
      bodies.setMatrixAt(i, bodyMatrix);

      // 翼根在身体两侧；左翼绕 +Z 抬起，右翼用镜像矩阵得到相反的扇动方向。
      const flap = Math.sin(t * b.flapSpeed + b.flapPhase) * 0.78 - 0.08;
      for (let side = 0; side < 2; side++) {
        const dir = side === 0 ? 1 : -1;
        offsetMatrix.makeTranslation(dir * 0.055, 0.02, 0.015);
        rotation.makeRotationZ(dir * flap);
        scaleMatrix.makeScale(dir, 1, 1);
        offsetMatrix.multiply(rotation).multiply(scaleMatrix);
        wingMatrix.multiplyMatrices(bodyMatrix, offsetMatrix);
        wings.setMatrixAt(i * 2 + side, wingMatrix);
      }
    }

    bodies.instanceMatrix.needsUpdate = true;
    wings.instanceMatrix.needsUpdate = true;
  }

  // 首帧先摆好位置，避免入场第一帧出现在原点
  update(0, 0);

  return { group, update };
}