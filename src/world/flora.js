import * as THREE from 'three';
import {
  FACE_NX,
  FACE_NY,
  FACE_NZ,
  FACE_PX,
  FACE_PY,
  FACE_PZ,
  VoxelBuilder,
} from '../voxel.js';
import { CAMP, TREES } from './layout.js';
import { inFootprint, isNearFde, isPond, surfaceAt } from './terrain.js';
import { warmGlowTexture } from './textures.js';

const BLADE = ['#4f9430', '#5aa338', '#468529', '#63ab42'];
const BARK = ['#7d5838', '#6f4c30', '#8a6544'];
const LEAF = ['#3f8f3a', '#48993f', '#5aa84a', '#337a31', '#66b653'];
const ROCK = ['#8b8781', '#7e7a74', '#96928b', '#74706b'];
const FLOWER = ['#f7ecd8', '#f5d349', '#ec8fb0', '#bda0e6'];
const GRASS_COUNT = 260;

// 保守检查整个底面，避免石块或树根横跨一格高的台阶。
function levelGround(x, z, radius, height = surfaceAt(x, z)) {
  for (const dx of [-radius, radius]) {
    for (const dz of [-radius, radius]) {
      const px = x + dx, pz = z + dz;
      if (!inFootprint(Math.floor(px) + 0.5, Math.floor(pz) + 0.5, 0)
        || isPond(px, pz) || surfaceAt(px, pz) !== height) return false;
    }
  }
  return true;
}

const near = (x, z, p, r) => Math.hypot(x - p.x, z - p.z) < r;
// 拉绳地钉位于帐篷四角，比帆布外沿更远。
const tentPad = (x, z, margin = 0.1) =>
  Math.abs(x - CAMP.tent.x) < 1.7 + margin && Math.abs(z - CAMP.tent.z) < 1.59 + margin;
const nearPond = (x, z) =>
  isPond(x, z) || isPond(x + 0.35, z) || isPond(x - 0.35, z) || isPond(x, z + 0.35) || isPond(x, z - 0.35);
const STUMP = { x: -0.45, z: 3.35 };

export function createFlora(rnd) {
  const pick = (arr) => arr[(rnd() * arr.length) | 0];
  const group = new THREE.Group();
  const occluders = [];
  const crowns = [];

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0,
    flatShading: true,
  });

  /* ---------------------------------- 树 ---------------------------------- */
  // 所有静止树干与树根合并成单个 Mesh（1 次 draw call），仅树冠独立以做微风摆动
  const trunksVox = new VoxelBuilder(rnd);
  for (const tree of TREES) {
    const baseY = surfaceAt(tree.x, tree.z);

    // 树根：几块矮木头压住画面，树才不像浮在草上
    for (const [dx, dz] of [[0.52, 0.05], [-0.46, 0.12], [0.04, -0.5]]) {
      if (rnd() < 0.25 || !levelGround(tree.x + dx, tree.z + dz, 0.28, baseY)) continue;
      trunksVox.box([tree.x + dx, baseY + 0.08, tree.z + dz], [0.42, 0.16, 0.34], pick(BARK), {
        rot: [0, rnd() * 3, 0],
        jitter: 0.05,
      });
    }

    for (let i = 0; i < tree.h; i++) {
      let trunkFaces = FACE_PX | FACE_NX | FACE_PZ | FACE_NZ;
      if (i === tree.h - 1) trunkFaces |= FACE_PY;
      trunksVox.box([tree.x, baseY + i + 0.5, tree.z], [1, 1, 1], pick(BARK), {
        jitter: 0.05,
        sideBottomAo: i === 0 ? 0.82 : 0.94,
        faces: trunkFaces,
      });
    }

    const leaves = new VoxelBuilder(rnd);
    const pivotHeight = tree.h - 2;
    const canopy = [
      { y: tree.h - 2, r: 2.05 },
      { y: tree.h - 1, r: 2.55 },
      { y: tree.h, r: 2.2 },
      { y: tree.h + 1, r: 1.15 },
    ];
    const leafCells = [];
    const leafSet = new Set();
    for (let li = 0; li < canopy.length; li++) {
      const layer = canopy[li];
      const layerAo = 0.86 + (li / (canopy.length - 1)) * 0.14; // 树冠下层略深、顶层受光更亮
      for (let lx = -3; lx <= 3; lx++) {
        for (let lz = -3; lz <= 3; lz++) {
          const d = Math.hypot(lx, lz);
          if (d > layer.r) continue;
          if (d > layer.r - 0.8 && rnd() < 0.35) continue; // 毛边
          if (lx === 0 && lz === 0 && layer.y <= tree.h - 1) continue; // 让开树干
          // 给相邻树冠各留半边生长空间，连同方块边角和风摆余量一起计算。
          const crowded = TREES.some((other) => {
            if (other === tree) return false;
            const dx = other.x - tree.x, dz = other.z - tree.z;
            return lx * dx + lz * dz + 0.57 * (Math.abs(dx) + Math.abs(dz)) > (dx * dx + dz * dz) / 2;
          });
          if (crowded) continue;
          leafSet.add(`${lx},${layer.y},${lz}`);
          leafCells.push({ lx, y: layer.y, lz, color: pick(LEAF), layerAo });
        }
      }
    }
    for (const c of leafCells) {
      let faces = 0;
      if (!leafSet.has(`${c.lx + 1},${c.y},${c.lz}`)) faces |= FACE_PX;
      if (!leafSet.has(`${c.lx - 1},${c.y},${c.lz}`)) faces |= FACE_NX;
      if (!leafSet.has(`${c.lx},${c.y + 1},${c.lz}`)) faces |= FACE_PY;
      if (!leafSet.has(`${c.lx},${c.y - 1},${c.lz}`)) faces |= FACE_NY;
      if (!leafSet.has(`${c.lx},${c.y},${c.lz + 1}`)) faces |= FACE_PZ;
      if (!leafSet.has(`${c.lx},${c.y},${c.lz - 1}`)) faces |= FACE_NZ;
      leaves.box([c.lx, c.y + 0.5 - pivotHeight, c.lz], [1, 1, 1], c.color, {
        jitter: 0.075,
        sideBottomAo: c.layerAo * 0.92,
        faces,
      });
    }

    const crown = leaves.build(material);
    crown.position.set(tree.x, baseY + pivotHeight, tree.z);
    crowns.push(crown);
    group.add(crown);
    occluders.push(crown);
  }
  const trunksMesh = trunksVox.build(material);
  if (trunksMesh) {
    group.add(trunksMesh);
    occluders.push(trunksMesh);
  }

  /* -------------------------------- 石头 / 花 / 蘑菇 -------------------------------- */
  const props = new VoxelBuilder(rnd);
  const footprints = [];
  const nearProp = (x, z, margin) => footprints.some(p => near(x, z, p, p.radius + margin));
  let gearRock = null;

  for (let i = 0; i < 6; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 3.8 + rnd() * 2.5;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (!inFootprint(x, z, 0.6)) continue;
    if (nearPond(x, z) || near(x, z, STUMP, 0.75) || isNearFde(x, z)) continue;
    if (near(x, z, CAMP.dog, 1.15) || near(x, z, CAMP.seat, 1.1)) continue;
    if (near(x, z, CAMP.easel, 1.2) || near(x, z, CAMP.gear, 1.0)) continue;
    if (tentPad(x, z)) continue;
    const s = 0.3 + rnd() * 0.3;
    if (!levelGround(x, z, s) || TREES.some(tree => near(x, z, tree, s + 0.8))
      || tentPad(x, z, s) || nearProp(x, z, s)) continue;
    footprints.push({ x, z, radius: s });
    const rockY = surfaceAt(x, z);
    const rockH = s * 0.75;
    props.box([x, rockY + rockH * 0.5, z], [s * 1.5, rockH, s * 1.2], pick(ROCK), {
      rot: [0, rnd() * 3, 0],
      jitter: 0.06,
    });
    const dGear = Math.hypot(x - CAMP.gear.x, z - CAMP.gear.z);
    if (!gearRock || dGear < gearRock.dist) {
      gearRock = { x, z, topY: rockY + rockH, dist: dGear };
    }
  }

  for (let i = 0; i < 10; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 2.3 + rnd() * 4.2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (!inFootprint(x, z, 0.8)) continue;
    if (nearPond(x, z) || near(x, z, STUMP, 0.65) || isNearFde(x, z)) continue;
    if (near(x, z, CAMP.dog, 1.15) || near(x, z, CAMP.seat, 1.0)) continue;
    if (near(x, z, CAMP.easel, 1.0) || near(x, z, CAMP.gear, 0.9)) continue;
    if (tentPad(x, z)) continue;
    if (Math.hypot(x, z) < 1.9 || TREES.some(tree => near(x, z, tree, 0.85)) || !levelGround(x, z, 0.08)) continue;
    if (nearProp(x, z, 0.12)) continue;
    footprints.push({ x, z, radius: 0.12 });
    const y = surfaceAt(x, z);
    const petalCol = pick(FLOWER);
    const centerCol = petalCol === '#f5d349' ? '#e88b35' : '#ffd85c';
    const fRot = rnd() * Math.PI;
    const cf = Math.cos(fRot);
    const sf = Math.sin(fRot);
    // 茎 + 根部两片小绿叶
    props.box([x, y + 0.125, z], [0.044, 0.25, 0.044], '#4e8f3a');
    props.box([x + cf * 0.05, y + 0.07, z + sf * 0.05], [0.07, 0.025, 0.04], '#468529', {
      rot: [0, -fRot, 0.35],
    });
    props.box([x - cf * 0.05, y + 0.1, z - sf * 0.05], [0.065, 0.025, 0.038], '#5aa338', {
      rot: [0, -fRot, -0.35],
    });
    // 十字展开的 4 片花瓣 + 明亮花蕊
    props.box([x, y + 0.265, z], [0.17, 0.05, 0.068], petalCol, { rot: [0, fRot, 0], jitter: 0.03 });
    props.box([x, y + 0.265, z], [0.068, 0.05, 0.17], petalCol, { rot: [0, fRot, 0], jitter: 0.03 });
    props.box([x, y + 0.285, z], [0.064, 0.052, 0.064], centerCol, { rot: [0, fRot, 0] });
  }

  for (const [x, z] of [
    [-3.3, -2.4],
    [4.4, -3.1],
  ]) {
    if (!levelGround(x, z, 0.05) || nearProp(x, z, 0.19)) continue;
    footprints.push({ x, z, radius: 0.19 });
    const y = surfaceAt(x, z);
    // 主红蘑菇：菌柄 + 阶梯红伞盖 + 经典小白斑点
    props.box([x, y + 0.095, z], [0.09, 0.19, 0.09], '#efe6d0');
    props.box([x, y + 0.22, z], [0.26, 0.085, 0.26], '#d1503f', { jitter: 0.02 });
    props.box([x, y + 0.275, z], [0.18, 0.045, 0.18], '#d85947', { jitter: 0.02 });
    for (const [dx, dy, dz] of [
      [-0.065, 0.266, -0.055],
      [0.068, 0.266, 0.048],
      [-0.045, 0.302, 0.04],
      [0.04, 0.302, -0.042],
    ]) {
      props.box([x + dx, y + dy, z + dz], [0.045, 0.02, 0.045], '#faf3e3');
    }
    // 旁边一朵小小的伴生幼菇
    props.box([x + 0.14, y + 0.045, z + 0.11], [0.05, 0.09, 0.05], '#ebe0c6');
    props.box([x + 0.14, y + 0.105, z + 0.11], [0.125, 0.05, 0.125], '#c9493a');
    props.box([x + 0.155, y + 0.132, z + 0.1], [0.032, 0.015, 0.032], '#faf3e3');
  }

  // 池塘边的小树桩：给像素小鸟当栖息点
  const stumpY = surfaceAt(STUMP.x, STUMP.z);
  props.box([STUMP.x, stumpY + 0.2, STUMP.z], [0.46, 0.4, 0.44], { all: pick(BARK), top: '#c4a478' }, {
    rot: [0, 0.3, 0],
    jitter: 0.04,
  });
  props.box([STUMP.x + 0.22, stumpY + 0.06, STUMP.z + 0.16], [0.16, 0.12, 0.14], '#4f9430', { jitter: 0.04 });

  const propsMesh = props.build(material);
  group.add(propsMesh);

  /* ------------------------- 书包旁石头上的小露营灯 ------------------------- */
  let campLanternLight = null;
  let campLanternGlow = null;
  if (gearRock) {
    const lanternGroup = new THREE.Group();
    // 偏向石头边缘随手放置，带自然角度
    lanternGroup.position.set(gearRock.x + 0.19, gearRock.topY, gearRock.z + 0.14);
    lanternGroup.rotation.set(0.02, 1.08, -0.03);
    group.add(lanternGroup);

    const lv = new VoxelBuilder(rnd);
    const bodyCol = '#3b4a3e'; // 复古军绿灯身
    const brassCol = '#c49b4a'; // 黄铜顶盖与提环
    // 底座 + 顶帽 + 四根灯笼护柱 + 顶部提环
    lv.box([0, 0.03, 0], [0.22, 0.06, 0.22], bodyCol);
    lv.box([0, 0.22, 0], [0.2, 0.04, 0.2], bodyCol);
    lv.box([0, 0.255, 0], [0.13, 0.035, 0.13], brassCol);
    lv.box([0, 0.31, 0], [0.12, 0.02, 0.02], brassCol);
    for (const sx of [-1, 1]) {
      lv.box([sx * 0.06, 0.28, 0], [0.02, 0.06, 0.02], brassCol);
      for (const sz of [-1, 1]) {
        lv.box([sx * 0.08, 0.13, sz * 0.08], [0.024, 0.15, 0.024], '#2e2c2a');
      }
    }
    const lanternFrame = lv.build(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.42,
        metalness: 0.48,
        flatShading: true,
      }),
    );
    lanternGroup.add(lanternFrame);

    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.115, 0.135, 0.115),
      new THREE.MeshBasicMaterial({ color: '#e8ad5e', toneMapped: false }),
    );
    core.position.set(0, 0.13, 0);
    lanternGroup.add(core);

    campLanternGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: warmGlowTexture(),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        opacity: 0.18,
      }),
    );
    campLanternGlow.position.set(0, 0.13, 0);
    campLanternGlow.scale.setScalar(0.54);
    lanternGroup.add(campLanternGlow);

    campLanternLight = new THREE.PointLight(0xff9c4a, 0.04, 3.4, 2);
    campLanternLight.position.set(0, 0.2, 0);
    lanternGroup.add(campLanternLight);
  }

  /* ----------------------------- 树桩上的像素小鸟 ----------------------------- */
  const bird = new THREE.Group();
  bird.position.set(STUMP.x, stumpY + 0.4, STUMP.z);
  bird.rotation.y = 0.65;
  group.add(bird);

  const birdVox = new VoxelBuilder(rnd);
  birdVox.box([0, 0.105, 0], [0.16, 0.135, 0.22], '#527396'); // 蓝灰背
  birdVox.box([0, 0.088, 0.045], [0.142, 0.095, 0.145], '#df7e49'); // 暖橙胸
  birdVox.box([0, 0.045, 0.01], [0.12, 0.042, 0.16], '#f3e7d3'); // 奶油白腹过渡
  birdVox.box([0, 0.14, -0.14], [0.09, 0.038, 0.14], '#3d5875', { rot: [0.32, 0, 0] }); // 尾羽
  for (const sx of [-1, 1]) {
    birdVox.box([sx * 0.09, 0.11, -0.01], [0.03, 0.088, 0.16], '#446282'); // 翅膀
    birdVox.box([sx * 0.104, 0.115, 0.005], [0.012, 0.024, 0.1], '#8aa6c4'); // 浅色翅纹
    birdVox.box([sx * 0.04, 0.02, 0.01], [0.02, 0.045, 0.02], '#d99a42'); // 小腿
    birdVox.box([sx * 0.04, 0.008, 0.028], [0.034, 0.014, 0.045], '#d99a42'); // 小脚爪
  }
  const birdBody = birdVox.build(material, { castShadow: true, receiveShadow: true });
  bird.add(birdBody);

  const birdHead = new THREE.Group();
  birdHead.position.set(0, 0.19, 0.08);
  bird.add(birdHead);
  const headVox = new VoxelBuilder(rnd);
  headVox.box([0, 0.04, 0], [0.12, 0.11, 0.12], '#527396');
  headVox.box([0, 0.102, -0.01], [0.085, 0.024, 0.09], '#446282'); // 头顶羽冠
  headVox.box([0, 0.034, 0.08], [0.04, 0.026, 0.06], '#f2b844'); // 上嘴
  headVox.box([0, 0.018, 0.066], [0.032, 0.016, 0.038], '#d9932e'); // 下嘴
  for (const sx of [-1, 1]) {
    headVox.box([sx * 0.062, 0.05, 0.025], [0.016, 0.026, 0.026], '#1e1c24'); // 眼
    headVox.box([sx * 0.068, 0.058, 0.032], [0.008, 0.01, 0.01], '#ffffff'); // 眼神高光
  }
  birdHead.add(headVox.build(material, { castShadow: true, receiveShadow: true }));

  /* --------------------------------- 草（实例化 + 微风轻摆） -------------------------------- */
  const grassWind = { uTime: { value: 0 } };
  const grassMat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, flatShading: true });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassWind.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 instOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
         float gust = sin(uTime * 1.65 + instOrigin.x * 0.65 + instOrigin.z * 0.45) * 0.6
                    + sin(uTime * 3.1 + instOrigin.x * 1.35 - instOrigin.z * 0.85) * 0.3;
         float bend = position.y * position.y;
         transformed.x += gust * 0.095 * bend;
         transformed.z += gust * 0.05 * bend;`,
      );
  };

  const bladeGeo = new THREE.BoxGeometry(0.09, 1, 0.09);
  bladeGeo.translate(0, 0.5, 0);
  const grass = new THREE.InstancedMesh(bladeGeo, grassMat, GRASS_COUNT);
  grass.receiveShadow = true;
  grass.castShadow = false;

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  let n = 0;
  let guard = 0;

  while (n < GRASS_COUNT && guard++ < 8000) {
    const cx = (rnd() * 2 - 1) * 7.6;
    const cz = (rnd() * 2 - 1) * 7.6;
    if (!inFootprint(cx, cz, 0.35)) continue;
    if (tentPad(cx, cz) || nearPond(cx, cz) || near(cx, cz, STUMP, 0.65) || isNearFde(cx, cz)) continue;
    if (Math.hypot(cx, cz) < 2.0 || near(cx, cz, CAMP.woodpile, 0.75)) continue;
    if (near(cx, cz, CAMP.seat, 1.05) || near(cx, cz, CAMP.dog, 1.15)) continue;
    if (near(cx, cz, CAMP.easel, 1.15) || near(cx, cz, CAMP.gear, 0.95)) continue;
    if (TREES.some((tree) => Math.hypot(cx - tree.x, cz - tree.z) < 0.7)) continue;

    for (let blade = 0; blade < 2 && n < GRASS_COUNT; blade++) {
      const x = cx + (rnd() - 0.5) * 0.3;
      const z = cz + (rnd() - 0.5) * 0.3;
      if (!inFootprint(Math.floor(x) + 0.5, Math.floor(z) + 0.5, 0)) continue;
      if (tentPad(x, z) || nearProp(x, z, 0.1) || !levelGround(x, z, 0.07) || isNearFde(x, z)) continue;
      if (TREES.some(tree => near(x, z, tree, 0.85))) continue;
      dummy.position.set(x, surfaceAt(x, z), z);
      dummy.rotation.set(0, rnd() * Math.PI, 0);
      dummy.scale.set(1, 0.26 + rnd() * 0.36, 1);
      dummy.updateMatrix();
      grass.setMatrixAt(n, dummy.matrix);
      tmpColor.set(pick(BLADE)).multiplyScalar(0.9 + rnd() * 0.2);
      grass.setColorAt(n, tmpColor);
      n++;
    }
  }
  grass.count = n;
  group.add(grass);

  function update(t, night = 0) {
    grassWind.uTime.value = t;

    // 书包旁石头上的小露营灯：柔和克制的暖光，不抢眼
    if (campLanternLight && campLanternGlow) {
      const flicker = Math.sin(t * 4.8 + 0.7) * 0.12 + Math.sin(t * 11.3) * 0.05;
      campLanternLight.intensity = THREE.MathUtils.lerp(0.04, 1.35, night) + flicker * night;
      campLanternGlow.material.opacity = THREE.MathUtils.lerp(0.03, 0.19, night) + flicker * 0.02 * night;
    }
    for (const crown of crowns) {
      const phase = crown.position.x * 0.65 + crown.position.z * 0.45;
      const breeze = Math.sin(t * 1.65 + phase) + 0.28 * Math.sin(t * 2.4 - phase);
      crown.rotation.z = -0.015 * breeze;
      crown.rotation.x = 0.009 * breeze;
    }

    // 白天偶尔歪头轻跳，夜晚缩低身子安心打盹
    const awake = 1 - night;
    const hopCycle = (t * 0.35) % 1;
    const hop = hopCycle < 0.14 ? Math.sin((hopCycle / 0.14) * Math.PI) * 0.075 * awake : 0;
    bird.position.y = stumpY + 0.4 + hop;
    birdHead.rotation.y = Math.sin(t * 1.15) * 0.35 * awake;
    birdHead.rotation.z = Math.sin(t * 0.7 + 1.2) * 0.16 * awake;
    birdHead.rotation.x = night * 0.24;
  }

  return { group, update, occluders };
}