import * as THREE from 'three';
import { VoxelBuilder } from '../voxel.js';
import { CAMP } from './layout.js';
import { surfaceAt } from './terrain.js';
import { voxelGrainTexture } from './textures.js';

const WOOD = ['#8a6544', '#7d5838', '#95704a', '#a07a52'];
const DARK_WOOD = '#5f4129';

/** 画架上那张没画完的像素营地：黄昏、山脊、帐篷和火。 */
function paintingTexture() {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 72;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const bands = [
    [0, 12, '#1b2848'],
    [12, 24, '#263a5e'],
    [24, 34, '#4b5a8a'],
    [34, 44, '#8a6f92'],
    [44, 51, '#c98d80'],
    [51, 56, '#e8ac8a'],
  ];
  for (const [y0, y1, color] of bands) {
    ctx.fillStyle = color;
    ctx.fillRect(0, y0, 96, y1 - y0);
  }

  // 落日
  ctx.fillStyle = '#ffd08a';
  ctx.fillRect(64, 18, 7, 7);
  ctx.fillStyle = '#ffb066';
  ctx.fillRect(62, 24, 11, 2);
  ctx.fillRect(66, 16, 3, 2);
  ctx.fillStyle = '#f6c89b';
  ctx.fillRect(60, 21, 2, 2);
  ctx.fillRect(73, 21, 2, 2);

  // 远山
  ctx.fillStyle = '#2b3a44';
  ctx.fillRect(0, 42, 96, 10);
  for (const [x, w, h] of [
    [0, 14, 6],
    [16, 10, 9],
    [30, 16, 5],
    [48, 12, 8],
    [62, 10, 4],
    [74, 22, 7],
  ]) {
    ctx.fillRect(x, 42 - h, w, h + 2);
    ctx.fillRect(x + 2, 42 - h - 3, Math.max(2, w - 6), 3);
  }

  // 地面和草
  ctx.fillStyle = '#3e5a3a';
  ctx.fillRect(0, 52, 96, 20);
  ctx.fillStyle = '#4f6b44';
  for (let i = 0; i < 18; i++) {
    const x = (i * 17 + 5) % 96;
    const y = 55 + ((i * 7) % 12);
    ctx.fillRect(x, y, 2, 2);
  }

  // 树影
  ctx.fillStyle = '#23402c';
  ctx.fillRect(12, 34, 4, 18);
  ctx.fillRect(8, 30, 12, 6);
  ctx.fillRect(10, 27, 8, 4);
  ctx.fillRect(80, 36, 3, 16);
  ctx.fillRect(77, 32, 10, 5);

  // 帐篷
  ctx.fillStyle = '#e8d3ae';
  for (let i = 0; i < 7; i++) {
    ctx.fillRect(30 + i, 52 - i * 3, 14 - i, 3);
  }
  ctx.fillStyle = '#4a352b';
  ctx.fillRect(35, 46, 4, 6);

  // 篝火
  ctx.fillStyle = '#ff7a3d';
  ctx.fillRect(50, 50, 4, 4);
  ctx.fillStyle = '#ffd08a';
  ctx.fillRect(51, 48, 2, 3);
  ctx.fillStyle = '#6b4a34';
  ctx.fillRect(48, 54, 8, 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

/** 木画架 + 一张像素画，点击打开相册。 */
export function createEasel(rnd) {
  const pick = (arr) => arr[(rnd() * arr.length) | 0];
  const group = new THREE.Group();
  const baseY = surfaceAt(CAMP.easel.x, CAMP.easel.z);
  group.position.set(CAMP.easel.x, baseY, CAMP.easel.z);
  group.rotation.y = CAMP.easel.yaw;

  const vox = new VoxelBuilder(rnd);

  // 两条前腿 + 一条后腿
  for (const sx of [-1, 1]) {
    vox.box([sx * 0.42, 0.72, 0.12], [0.07, 1.45, 0.07], pick(WOOD), {
      rot: [0, 0, sx * 0.06],
      jitter: 0.03,
    });
  }
  vox.box([0, 0.705, -0.17], [0.07, 1.49, 0.07], pick(WOOD), {
    rot: [0.38, 0, 0],
    jitter: 0.03,
  });

  // 横撑和后面的斜撑
  vox.box([0, 1.38, 0.1], [1.02, 0.07, 0.07], pick(WOOD), { jitter: 0.03 });

  // 放画的小托盘
  vox.box([0, 0.78, 0.25], [1.0, 0.06, 0.32], pick(WOOD), { jitter: 0.03 });
  vox.box([0, 0.82, 0.415], [1.0, 0.08, 0.04], pick(WOOD), { jitter: 0.03 });

  // 托盘上的迷你木质调色板（带彩色颜料点）和笔筒
  vox.box([-0.22, 0.822, 0.31], [0.32, 0.022, 0.17], '#c7a274', { rot: [0, 0.14, 0], jitter: 0.02 });
  const paints = ['#d1503f', '#f5d349', '#5f8fd1', '#5aa84a'];
  paints.forEach((color, i) => {
    vox.box([-0.33 + i * 0.075, 0.838, 0.32 - (i % 2) * 0.035], [0.048, 0.016, 0.048], color, { jitter: 0.02 });
  });
  vox.box([0.36, 0.87, 0.35], [0.09, 0.12, 0.09], '#3b3530');
  vox.box([0.34, 1.0, 0.35], [0.025, 0.24, 0.025], '#a07a52', { rot: [0, 0, 0.18] });
  vox.box([0.318, 1.125, 0.35], [0.028, 0.042, 0.028], '#d1503f', { rot: [0, 0, 0.18] }); // 蘸红颜料的笔尖
  vox.box([0.38, 1.0, 0.35], [0.025, 0.22, 0.025], '#6b4a34', { rot: [0, 0, -0.15] });
  vox.box([0.398, 1.115, 0.35], [0.028, 0.038, 0.028], '#5f8fd1', { rot: [0, 0, -0.15] }); // 蘸蓝颜料的笔尖

  const frameMesh = vox.build(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: voxelGrainTexture(),
      roughness: 0.92,
      metalness: 0,
      flatShading: true,
    }),
  );
  group.add(frameMesh);

  /* --------------------------------- 画板 --------------------------------- */
  const board = new THREE.Group();
  board.position.set(0, 1.269, 0.194);
  board.rotation.x = -0.12;
  group.add(board);

  const boardVox = new VoxelBuilder(rnd);
  boardVox.box([0, 0, 0], [1.0, 0.78, 0.06], '#5b4432');
  boardVox.box([0, 0.42, 0.02], [1.08, 0.08, 0.08], pick(WOOD), { jitter: 0.02 });
  boardVox.box([0, -0.42, 0.02], [1.08, 0.08, 0.08], pick(WOOD), { jitter: 0.02 });
  boardVox.box([-0.5, 0, 0.02], [0.08, 0.78, 0.08], pick(WOOD), { jitter: 0.02 });
  boardVox.box([0.5, 0, 0.02], [0.08, 0.78, 0.08], pick(WOOD), { jitter: 0.02 });

  const boardMesh = boardVox.build(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: voxelGrainTexture(),
      roughness: 0.92,
      metalness: 0,
      flatShading: true,
    }),
  );
  board.add(boardMesh);

  const painting = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.62),
    new THREE.MeshBasicMaterial({ map: paintingTexture(), toneMapped: false }),
  );
  painting.position.set(0, 0, 0.045);
  board.add(painting);

  return {
    group,
    hotspot: {
      id: 'easel',
      object: group,
      anchor: new THREE.Vector3(CAMP.easel.x, baseY + 2.0, CAMP.easel.z),
      focus: new THREE.Vector3(CAMP.easel.x, baseY + 1.15, CAMP.easel.z),
      hit: new THREE.Vector3(CAMP.easel.x, baseY + 1.15, CAMP.easel.z),
      hitRadius: 0.85,
      ground: new THREE.Vector3(CAMP.easel.x, baseY, CAMP.easel.z),
      ringRadius: 0.82,
      focusDistance: 10.5,
      focusView: new THREE.Vector3(-0.46, 0.34, 0.82),
    },
  };
}