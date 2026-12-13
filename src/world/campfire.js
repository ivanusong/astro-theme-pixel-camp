import * as THREE from 'three';
import { VoxelBuilder } from '../voxel.js';
import { CAMP } from './layout.js';
import { smokeTexture, voxelGrainTexture, warmGlowTexture } from './textures.js';

const ROCK = ['#8b8781', '#7e7a74', '#96928b', '#74706b'];
const BARK = ['#7d5838', '#6f4c30', '#8a6544'];
const CHAR = '#3a2920';

/** 篝火、石圈、木柴、火星和烟。所有动画都收在自己的 update 里。 */
export function createCampfire(rnd) {
  const pick = (arr) => arr[(rnd() * arr.length) | 0];
  const group = new THREE.Group();
  group.position.set(CAMP.fire.x, 0, CAMP.fire.z);

  const vox = new VoxelBuilder(rnd);

  // 焦土与灰烬层：不同层错开高度，避免共面穿模闪烁
  vox.box([0, 0.008, 0], [1.72, 0.016, 1.72], '#3b2f2a', { rot: [0, Math.PI / 4, 0] });
  vox.box([0, 0.018, 0], [1.56, 0.018, 1.56], '#342925');
  vox.box([0, 0.036, 0], [0.98, 0.036, 0.98], '#28201e', { rot: [0, 0.35, 0] });

  // 12 块厚实的围火石头圈
  const stoneCount = 12;
  for (let i = 0; i < stoneCount; i++) {
    const a = (i / stoneCount) * Math.PI * 2 + 0.12;
    const r = 0.98 + (i % 2) * 0.06 + rnd() * 0.04;
    const w = 0.28 + rnd() * 0.08;
    const h = 0.21 + rnd() * 0.09;
    const d = 0.24 + rnd() * 0.07;
    vox.box([Math.cos(a) * r, h * 0.48, Math.sin(a) * r], [w, h, d], pick(ROCK), {
      rot: [rnd() * 0.14 - 0.07, -a + rnd() * 0.3, rnd() * 0.14 - 0.07],
      jitter: 0.07,
    });
  }

  // 架在火堆里的 4 根粗木柴：交错微倾、高度错开，无共面穿模，靠近火心处带焦色
  const fireLogs = [
    { a: 0.25, y: 0.12, tilt: 0.16, len: 0.96 },
    { a: 1.85, y: 0.14, tilt: 0.18, len: 0.92 },
    { a: 3.42, y: 0.24, tilt: 0.22, len: 0.88 },
    { a: 5.0, y: 0.26, tilt: 0.2, len: 0.9 },
  ];
  for (const l of fireLogs) {
    const ca = Math.cos(l.a);
    const sa = Math.sin(l.a);
    // 外段木柴
    vox.box([ca * 0.28, l.y, sa * 0.28], [l.len * 0.62, 0.17, 0.17], pick(BARK), {
      rot: [0, -l.a, l.tilt],
      jitter: 0.05,
    });
    // 靠近火心的焦木头
    vox.box([ca * -0.1, l.y + 0.06, sa * -0.1], [l.len * 0.36, 0.155, 0.155], CHAR, {
      rot: [0, -l.a, l.tilt],
      jitter: 0.03,
    });
  }

  // 火堆旁的柴垛：整齐三角码放（下 3 中 2 上 1），每根留出间隙，彻底消除穿模闪烁
  const pile = CAMP.woodpile;
  const pCos = Math.cos(pile.yaw);
  const pSin = Math.sin(pile.yaw);
  const pileRows = [
    { y: 0.0925, zs: [-0.23, 0, 0.23] },
    { y: 0.2775, zs: [-0.115, 0.115] },
    { y: 0.4625, zs: [0] },
  ];
  for (const row of pileRows) {
    for (const lz of row.zs) {
      const lx = (rnd() - 0.5) * 0.06;
      const wx = pile.x + lx * pCos + lz * pSin;
      const wz = pile.z - lx * pSin + lz * pCos;
      vox.box(
        [wx, row.y, wz],
        [0.68 + (rnd() - 0.5) * 0.05, 0.185, 0.185],
        { all: pick(BARK), side: pick(BARK), top: pick(BARK) },
        { rot: [0, pile.yaw + (rnd() - 0.5) * 0.04, 0], jitter: 0.05 },
      );
    }
  }

  // 火圈外平石上的小铁壶：避开石圈，煮着热水增加营地烟火气
  const kx = -1.35;
  const kz = -0.92;
  vox.box([kx, 0.05, kz], [0.44, 0.1, 0.42], pick(ROCK), { rot: [0, 0.3, 0], jitter: 0.05 });
  vox.box([kx, 0.21, kz], [0.24, 0.22, 0.24], '#343238', { rot: [0, 0.35, 0], jitter: 0.02 });
  vox.box([kx, 0.33, kz], [0.18, 0.04, 0.18], '#434048', { rot: [0, 0.35, 0] });
  vox.box([kx, 0.365, kz], [0.05, 0.04, 0.05], '#c9a24a');
  // 壶嘴与提手
  vox.box([kx + 0.14, 0.25, kz + 0.05], [0.12, 0.05, 0.05], '#343238', { rot: [0, 0.35, 0.45] });
  vox.box([kx, 0.42, kz], [0.22, 0.025, 0.025], '#26242a', { rot: [0, 0.35, 0] });
  vox.box([kx - 0.101, 0.35, kz + 0.037], [0.025, 0.14, 0.025], '#26242a');
  vox.box([kx + 0.101, 0.35, kz - 0.037], [0.025, 0.14, 0.025], '#26242a');

  const staticMesh = vox.build(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: voxelGrainTexture(),
      roughness: 0.94,
      metalness: 0,
      flatShading: true,
    }),
  );
  group.add(staticMesh);

  // 火底发红的炭块（自发光，让火心更有温度）
  const coalVox = new VoxelBuilder(rnd);
  for (const [cx, cy, cz, s, col] of [
    [0.08, 0.07, 0.12, 0.14, '#ff5416'],
    [-0.16, 0.065, 0.05, 0.13, '#ff6d1f'],
    [0.14, 0.065, -0.14, 0.12, '#e84312'],
    [-0.08, 0.065, -0.16, 0.13, '#ff7d26'],
    [0.0, 0.085, 0.0, 0.18, '#ff9830'],
  ]) {
    coalVox.box([cx, cy, cz], [s, s * 0.65, s], col, { rot: [0, rnd() * 3, 0] });
  }
  const coalMesh = coalVox.build(
    new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    { castShadow: false, receiveShadow: false },
  );
  group.add(coalMesh);

  /* 体素风分层火苗：7 根火苗合并为 1 个 InstancedMesh（7 draw calls → 1） */
  const flameSpecs = [
    { x: 0, y: 0.18, z: 0, w: 0.3, h: 0.72, color: '#ff5214', spin: 0.2 },
    { x: -0.15, y: 0.16, z: 0.1, w: 0.22, h: 0.56, color: '#ff6e1a', spin: 0.9 },
    { x: 0.16, y: 0.16, z: -0.08, w: 0.21, h: 0.6, color: '#ff7b1e', spin: -0.6 },
    { x: 0.04, y: 0.15, z: 0.16, w: 0.18, h: 0.46, color: '#ff9326', spin: 1.4 },
    { x: -0.1, y: 0.15, z: -0.13, w: 0.17, h: 0.48, color: '#ffa32e', spin: -1.2 },
    { x: 0.0, y: 0.22, z: 0.01, w: 0.16, h: 0.44, color: '#ffc447', spin: 0.5 },
    { x: 0.0, y: 0.2, z: 0.0, w: 0.1, h: 0.28, color: '#fff1b0', spin: 0.0 },
  ];
  const flameGeo = new THREE.BoxGeometry(1, 1, 1);
  flameGeo.translate(0, 0.5, 0); // 底部对齐，伸缩时稳稳贴着炭火
  const flameMesh = new THREE.InstancedMesh(
    flameGeo,
    new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    flameSpecs.length,
  );
  flameMesh.frustumCulled = false;
  const flameColor = new THREE.Color();
  const flameSeed = flameSpecs.map((spec, i) => {
    flameColor.set(spec.color);
    flameMesh.setColorAt(i, flameColor);
    return { ...spec, phase: rnd() * 10 };
  });
  flameMesh.instanceColor.needsUpdate = true;
  group.add(flameMesh);

  const dayFire = new THREE.Color(0xff813c);
  const nightFire = new THREE.Color(0xffac70);
  const fireLight = new THREE.PointLight(0xff813c, 23, 9, 2);
  fireLight.position.set(0, 0.76, 0);
  group.add(fireLight);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: warmGlowTexture(),
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      opacity: 0.3,
    }),
  );
  glow.position.set(0, 0.68, 0);
  glow.scale.setScalar(2.65);
  group.add(glow);

  // 火星
  const emberCount = 20;
  const embers = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.055, 0.055, 0.055),
    new THREE.MeshBasicMaterial({ color: '#ffb457', toneMapped: false }),
    emberCount,
  );
  embers.frustumCulled = false;
  const emberSeed = Array.from({ length: emberCount }, () => ({
    phase: rnd(),
    speed: 0.1 + rnd() * 0.13,
    radius: 0.1 + rnd() * 0.45,
    angle: rnd() * Math.PI * 2,
  }));
  group.add(embers);

  // 烟：软贴片
  const smokeTex = smokeTexture();
  const smokes = [];
  for (let i = 0; i < 8; i++) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: '#7b7280',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    group.add(sprite);
    smokes.push({ sprite, phase: i / 8, spin: (rnd() - 0.5) * 0.4 });
  }

  const dummy = new THREE.Object3D();

  function update(t, night = 0) {
    // 火苗：体素方块各自高低跃动、微幅轻摆
    for (let i = 0; i < flameSeed.length; i++) {
      const u = flameSeed[i];
      const wob = Math.sin(t * 7.8 + u.phase) * 0.55 + Math.sin(t * 16.5 + u.phase * 2) * 0.45;
      const sx = u.w * (1 - wob * 0.08);
      dummy.position.set(
        u.x + Math.sin(t * 5.6 + i * 1.7) * 0.025,
        u.y,
        u.z + Math.cos(t * 4.9 + i * 2.1) * 0.025,
      );
      dummy.rotation.set(0, u.spin + Math.sin(t * 1.8 + i) * 0.18, Math.sin(t * 4.1 + i * 1.3) * 0.07);
      dummy.scale.set(sx, u.h * (1 + wob * 0.22), sx);
      dummy.updateMatrix();
      flameMesh.setMatrixAt(i, dummy.matrix);
    }
    flameMesh.instanceMatrix.needsUpdate = true;

    const flicker = Math.sin(t * 11.3) * 0.65 + Math.sin(t * 4.7) * 0.35;
    const baseIntensity = THREE.MathUtils.lerp(6.5, 23, night);
    fireLight.color.lerpColors(dayFire, nightFire, night);
    fireLight.intensity = baseIntensity + flicker * THREE.MathUtils.lerp(1.2, 1.8, night);
    fireLight.distance = THREE.MathUtils.lerp(7.5, 6.4, night);
    fireLight.position.x = Math.sin(t * 6.1) * 0.055;
    fireLight.position.z = Math.cos(t * 5.3) * 0.055;
    // 光心随火舌轻轻升降，近处鱼腹的明暗变化比远处脸颊更明显。
    fireLight.position.y = THREE.MathUtils.lerp(0.76, 0.48 + flicker * 0.055, night);
    glow.material.opacity = THREE.MathUtils.lerp(0.14, 0.25, night) + flicker * 0.035;

    // 火星
    for (let i = 0; i < emberCount; i++) {
      const e = emberSeed[i];
      const p = (t * e.speed + e.phase) % 1;
      const a = e.angle + t * 0.7 + p * 3.4;
      dummy.position.set(
        Math.cos(a) * e.radius * (1 - p * 0.35),
        0.35 + p * 2.5,
        Math.sin(a) * e.radius * (1 - p * 0.35),
      );
      dummy.rotation.set(t * 2 + i, t * 1.5, 0);
      dummy.scale.setScalar((1 - p) * 1.1 + 0.15);
      dummy.updateMatrix();
      embers.setMatrixAt(i, dummy.matrix);
    }
    embers.instanceMatrix.needsUpdate = true;

    // 烟
    for (const s of smokes) {
      const p = (t * 0.13 + s.phase) % 1;
      s.sprite.position.set(
        Math.sin(t * 0.7 + s.phase * 8) * (0.15 + p * 0.8),
        1.05 + p * 3.4,
        Math.cos(t * 0.55 + s.phase * 7) * (0.15 + p * 0.8),
      );
      s.sprite.scale.setScalar(0.8 + p * 2.8);
      s.sprite.material.opacity = Math.sin(Math.min(1, p) * Math.PI) * 0.15;
      s.sprite.material.rotation = t * s.spin + s.phase * 3;
    }
  }

  return {
    group,
    update,
    hotspot: {
      id: 'campfire',
      object: group,
      anchor: new THREE.Vector3(CAMP.fire.x, 2.05, CAMP.fire.z),
      focus: new THREE.Vector3(CAMP.fire.x, 0.8, CAMP.fire.z),
      hit: new THREE.Vector3(CAMP.fire.x, 0.8, CAMP.fire.z),
      hitRadius: 1.55,
      ground: new THREE.Vector3(CAMP.fire.x, 0, CAMP.fire.z),
      ringRadius: 1.55,
      focusDistance: 15,
      focusView: new THREE.Vector3(0.45, 0.52, 0.72),
    },
  };
}