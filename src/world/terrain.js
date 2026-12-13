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
import { CAMP, PATH_STONES, TREES, faceYaw } from './layout.js';
import { smokeTexture, voxelGrainTexture, waterRippleTexture } from './textures.js';

const HALF = 8; // 采样范围留出余量，让自然凸出的岬角不被外框裁直
const BASE_RADIUS = 7.35; // 圆润岛屿基准半径
const BOTTOM = -6;
// depth=1（表层草块）保持 inset=0，确保所有表层边缘方块真实存在、藤蔓不会悬空
const INSET = [0, 0, 0.4, 1.0, 1.8, 2.75, 3.8];
const PAD_R = 2.35; // 帐篷前的平整营地

// 画面左下角石头字母 FDE 占地范围（对齐世界坐标轴，无旋转）
export const FDE_POS = { x: -2.65, z: 5.15 };
export function isNearFde(x, z) {
  return Math.abs(x - FDE_POS.x) < 1.48 && Math.abs(z - FDE_POS.z) < 0.58;
}

// 前景迷你小池塘（格坐标 gx,gz），给大片草地增加一抹清透冷色
const POND_CELLS = new Set(['0,3', '1,3', '2,3', '0,4', '1,4', '2,4', '1,5']);

// 四个小土丘（格中心坐标），树站在上面画面才有起伏
const MOUNDS = [
  { x: -5.2, z: 2.4, r: 1.6, h: 1 },
  { x: 4.2, z: -4.2, r: 1.85, h: 1 },
  { x: -4.2, z: -4.2, r: 1.8, h: 1 },
  { x: 5.6, z: 3.6, r: 1.5, h: 1 },
];

const GRASS = ['#6cb043', '#63a63c', '#75b94a', '#5c9c37', '#69ab40'];
const DIRT = ['#8b6743', '#805c3b', '#95704a'];
const ROCK = ['#8b8781', '#7e7a74', '#96928b', '#74706b'];
const BARK = ['#7d5838', '#6f4c30', '#8a6544'];
const VINE = ['#3f8f3a', '#4f9430', '#5aa84a', '#337a31'];
const POND_BED = ['#6c756b', '#7b7465', '#646e66'];

export function inFootprint(x, z, inset = 0) {
  const r = Math.hypot(x, z);
  const a = Math.atan2(z, x);
  // 三组低频谐波构造圆润但略带岬角与海湾的自然岛屿轮廓
  const wave =
    Math.sin(a * 2 + 0.4) * 0.42 +
    Math.cos(a * 3 - 0.85) * 0.54 +
    Math.sin(a * 5 + 1.1) * 0.24;
  // 越往岛底收窄时轮廓略有错位，形成自然的悬浮岩底而非方盒子
  const depthShift = inset > 0 ? Math.sin(a * 3 + inset * 0.55) * 0.25 : 0;
  const maxR = Math.max(1.2, BASE_RADIUS + wave + depthShift - inset);
  return r <= maxR;
}

/** 帐篷前的平地：这里不长草、不堆土丘，帐篷和道具才有地方站。 */
export function isPad(x, z) {
  return Math.hypot(x - CAMP.tent.x, z - CAMP.tent.z) < PAD_R;
}

/** 前景小池塘范围，供植被避让 */
export function isPond(x, z) {
  return POND_CELLS.has(`${Math.floor(x)},${Math.floor(z)}`);
}

export function surfaceAt(x, z) {
  // 地面按整格生成，道具也要采样脚下那一格的顶面。
  x = Math.floor(x) + 0.5;
  z = Math.floor(z) + 0.5;
  if (isPad(x, z) || isPond(x, z)) return 0;
  let h = 0;
  for (const m of MOUNDS) {
    if ((x - m.x) ** 2 + (z - m.z) ** 2 < m.r * m.r) h = Math.max(h, m.h);
  }
  return h;
}

/** 地形、池塘、边缘藤蔓、漂浮碎石和座位咖啡杯。 */
export function createTerrain(rnd) {
  const pick = (arr) => arr[(rnd() * arr.length) | 0];
  const group = new THREE.Group();
  const vox = new VoxelBuilder(rnd);
  const waterVox = new VoxelBuilder(rnd);

  // 预计算实心体素占用表，用于烘焙零开销的体素角落环境光遮蔽（Baked Voxel AO）
  const AO_CURVE = [1.0, 0.89, 0.8, 0.72];
  const solid = new Set();
  for (let gx = -HALF; gx < HALF; gx++) {
    for (let gz = -HALF; gz < HALF; gz++) {
      const x = gx + 0.5;
      const z = gz + 0.5;
      if (!inFootprint(x, z, 0)) continue;
      if (isPond(x, z)) continue;
      const top = surfaceAt(x, z);
      for (let gy = top - 1; gy >= BOTTOM; gy--) {
        const depth = -gy;
        if (!inFootprint(x, z, INSET[Math.min(depth, INSET.length - 1)])) break;
        solid.add(`${gx},${gy},${gz}`);
      }
    }
  }
  // 把树干底部也计入遮挡，让树脚自然压出接触暗角
  for (const tree of TREES) {
    const tgx = Math.floor(tree.x);
    const tgz = Math.floor(tree.z);
    const ty = surfaceAt(tree.x, tree.z);
    solid.add(`${tgx},${ty},${tgz}`);
  }
  const hasBlock = (gx, gy, gz) => solid.has(`${gx},${gy},${gz}`);
  const cornerAo = (gx, gy, gz) => {
    const corners = [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ];
    return corners.map(([dx, dz]) => {
      const s1 = hasBlock(gx + dx, gy + 1, gz) ? 1 : 0;
      const s2 = hasBlock(gx, gy + 1, gz + dz) ? 1 : 0;
      const c = hasBlock(gx + dx, gy + 1, gz + dz) ? 1 : 0;
      const occ = s1 && s2 ? 3 : s1 + s2 + c;
      return AO_CURVE[occ];
    });
  };

  // 收集实际生成的 1x1x1 地形方块用于精确隐藏面剔除（排除随机镂空的深层块与较矮的池底块）
  const terrainBlocks = [];
  const terrainSolid = new Set();

  for (let gx = -HALF; gx < HALF; gx++) {
    for (let gz = -HALF; gz < HALF; gz++) {
      const x = gx + 0.5;
      const z = gz + 0.5;
      if (!inFootprint(x, z, 0)) continue;
      const pond = isPond(x, z);
      const top = surfaceAt(x, z);
      const pad = isPad(x, z);
      const padEdge = pad && Math.hypot(x - CAMP.tent.x, z - CAMP.tent.z) > PAD_R - 0.75;

      for (let gy = top - 1; gy >= BOTTOM; gy--) {
        const depth = -gy;
        if (!inFootprint(x, z, INSET[Math.min(depth, INSET.length - 1)])) break;
        if (depth >= 4 && rnd() < 0.07) continue;
        const isTop = gy === top - 1;
        const isDirt = depth <= 4;
        const pebble = !isTop && depth >= 2 && depth <= 4 && rnd() < 0.035;

        if (isTop && pond) {
          // 池底比草地低 0.38，留出真实水深，并烘焙池壁暗角 AO
          vox.box(
            [x, -0.69, z],
            [1, 0.62, 1],
            { top: pick(POND_BED), side: pick(DIRT), bottom: pick(DIRT) },
            { jitter: 0.04, topAo: cornerAo(gx, gy - 1, gz), sideBottomAo: 0.88 },
          );
          let waterFaces = FACE_PY | FACE_NY;
          if (!POND_CELLS.has(`${gx + 1},${gz}`)) waterFaces |= FACE_PX;
          if (!POND_CELLS.has(`${gx - 1},${gz}`)) waterFaces |= FACE_NX;
          if (!POND_CELLS.has(`${gx},${gz + 1}`)) waterFaces |= FACE_PZ;
          if (!POND_CELLS.has(`${gx},${gz - 1}`)) waterFaces |= FACE_NZ;
          waterVox.box([x, -0.24, z], [1, 0.28, 1], '#ffffff', { faces: waterFaces });
          continue;
        }

        let colors;
        if (isTop) {
          // 营地范围是踩实的土，边缘留一点草，别让平地太生硬。
          const earthy = pad && !(padEdge && rnd() < 0.38);
          colors = earthy
            ? { top: pick(DIRT), side: pick(DIRT), bottom: pick(DIRT) }
            : { top: pick(GRASS), side: pick(DIRT), bottom: pick(DIRT) };
        } else {
          colors = pebble ? pick(ROCK) : isDirt ? pick(DIRT) : pick(ROCK);
        }

        terrainSolid.add(`${gx},${gy},${gz}`);
        terrainBlocks.push({
          gx,
          gy,
          gz,
          center: [x, gy + 0.5, z],
          colors,
          opts: {
            jitter: isTop ? 0.055 : 0.045,
            topAo: isTop ? cornerAo(gx, gy, gz) : undefined,
            sideBottomAo: isTop ? 0.91 : 0.94,
          },
        });
      }

      // 岛屿外缘垂挂藤蔓：严格检查当前表层方块真实存在且外侧为空，紧贴崖壁不悬空
      if (!pond && hasBlock(gx, top - 1, gz)) {
        const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
        for (const [dx, dz] of dirs) {
          if (hasBlock(gx + dx, top - 1, gz + dz)) continue;
          if (rnd() > 0.27) continue;
          const segs = 3 + ((rnd() * 5) | 0);
          const jitterAlong = (rnd() - 0.5) * 0.46;
          const vx = x + dx * 0.52 + (dz !== 0 ? jitterAlong : 0);
          const vz = z + dz * 0.52 + (dx !== 0 ? jitterAlong : 0);
          for (let s = 0; s < segs; s++) {
            const w = s === segs - 1 ? 0.1 : 0.14;
            vox.box(
              [vx + (rnd() - 0.5) * 0.03, top - 0.14 - s * 0.24, vz + (rnd() - 0.5) * 0.03],
              [w, 0.25, w],
              pick(VINE),
              { jitter: 0.06 },
            );
          }
        }
      }
    }
  }

  for (const b of terrainBlocks) {
    let faces = 0;
    if (!terrainSolid.has(`${b.gx + 1},${b.gy},${b.gz}`)) faces |= FACE_PX;
    if (!terrainSolid.has(`${b.gx - 1},${b.gy},${b.gz}`)) faces |= FACE_NX;
    if (!terrainSolid.has(`${b.gx},${b.gy + 1},${b.gz}`)) faces |= FACE_PY;
    if (!terrainSolid.has(`${b.gx},${b.gy - 1},${b.gz}`)) faces |= FACE_NY;
    if (!terrainSolid.has(`${b.gx},${b.gy},${b.gz + 1}`)) faces |= FACE_PZ;
    if (!terrainSolid.has(`${b.gx},${b.gy},${b.gz - 1}`)) faces |= FACE_NZ;
    b.opts.faces = faces;
    vox.box(b.center, [1, 1, 1], b.colors, b.opts);
  }

  // 岛底垂落的几根细树根
  for (const [rx, rz, len] of [
    [-1.8, 1.4, 0.95],
    [1.2, -1.5, 1.15],
    [0.4, 2.2, 0.75],
    [-2.4, -0.8, 0.85],
    [2.1, 0.6, 0.9],
  ]) {
    vox.box([rx, BOTTOM + 0.45 - len / 2, rz], [0.1, len, 0.1], '#66472d', {
      rot: [(rnd() - 0.5) * 0.14, 0, (rnd() - 0.5) * 0.14],
      jitter: 0.05,
    });
  }

  // 池塘边小景：睡莲、芦苇、青苔石
  vox.box([0.68, -0.085, 3.62], [0.36, 0.03, 0.34], '#4f9430', { rot: [0, 0.25, 0], jitter: 0.04 });
  vox.box([0.66, -0.03, 3.6], [0.11, 0.09, 0.11], '#f3aec4');
  vox.box([0.66, 0.015, 3.6], [0.05, 0.04, 0.05], '#ffd97d');
  vox.box([2.28, -0.085, 4.24], [0.28, 0.03, 0.26], '#5aa84a', { rot: [0, -0.4, 0], jitter: 0.04 });

  for (const [rx, rz, h, head] of [
    [0.06, 4.86, 0.62, true],
    [0.24, 4.94, 0.46, false],
    [2.86, 3.32, 0.58, true],
    [2.72, 3.48, 0.44, false],
    [2.05, 5.14, 0.52, true],
  ]) {
    const bed = isPond(rx, rz) ? -0.38 : surfaceAt(rx, rz);
    vox.box([rx, (h + bed) / 2, rz], [0.045, h - bed, 0.045], '#4b8636', { rot: [0.06, rnd() * 3, 0.05] });
    if (head) vox.box([rx, h - 0.09, rz], [0.075, 0.15, 0.075], '#6b4a34');
  }
  vox.box([2.76, -0.15, 4.32], [0.32, 0.46, 0.26], pick(ROCK), { rot: [0, 0.5, 0], jitter: 0.05 });
  vox.box([0.2, -0.17, 3.16], [0.24, 0.42, 0.2], pick(ROCK), { rot: [0, -0.3, 0], jitter: 0.05 });

  // 座位：露营者 坐在上面，local +z 朝着火堆。
  const seatY = surfaceAt(CAMP.seat.x, CAMP.seat.z);
  vox.box(
    [CAMP.seat.x, seatY + 0.23, CAMP.seat.z],
    [1.52, 0.46, 0.48],
    { all: pick(BARK), top: '#a07a52' },
    { rot: [0, faceYaw, 0], jitter: 0.03 },
  );

  // 座位旁的搪瓷咖啡杯（生活气小点缀）
  const cosY = Math.cos(faceYaw);
  const sinY = Math.sin(faceYaw);
  const mugX = CAMP.seat.x + cosY * 0.56;
  const mugZ = CAMP.seat.z - sinY * 0.56;
  const mugY = seatY + 0.46;
  vox.box([mugX, mugY + 0.065, mugZ], [0.115, 0.13, 0.115], '#f3ead8', { rot: [0, faceYaw + 0.2, 0] });
  vox.box([mugX, mugY + 0.132, mugZ], [0.125, 0.018, 0.125], '#d96b38', { rot: [0, faceYaw + 0.2, 0] });
  vox.box([mugX, mugY + 0.128, mugZ], [0.088, 0.012, 0.088], '#3b251a', { rot: [0, faceYaw + 0.2, 0] });
  vox.box(
    [mugX + cosY * 0.07, mugY + 0.068, mugZ - sinY * 0.07],
    [0.04, 0.065, 0.024],
    '#d96b38',
    { rot: [0, faceYaw + 0.2, 0] },
  );

  // 帐篷门口到火堆的踏石（layout 里给了单块高度，底面始终贴地）
  for (const s of PATH_STONES) {
    const y = surfaceAt(s.x, s.z);
    vox.box(
      [s.x, y + s.h / 2, s.z],
      [s.size, s.h, s.size * 0.82],
      pick(ROCK),
      { rot: [0, s.rot, 0], jitter: 0.04 },
    );
  }

  // 画面左下角：敦实胖乎乎的叠石 FDE 字母（粗壮石块堆叠 + 紧凑小缝隙，对齐世界坐标轴无旋转）
  const fdeBaseY = surfaceAt(FDE_POS.x, FDE_POS.z);
  const fz = FDE_POS.z;

  // 辅助：放置一块带轻微厚度/色调起伏的敦实石块（坐标相对于字母左下角 lx, ly）
  const stoneBlock = (ox, lx, ly, w, h, d, bottom = false) => {
    const shade = bottom ? '#736f69' : pick(ROCK);
    vox.box(
      [ox + lx + w / 2, fdeBaseY + ly + h / 2, fz + (rnd() - 0.5) * 0.025],
      [w, h, d],
      { top: '#a49f97', side: shade, bottom: '#605c57' },
      { jitter: 0.055, sideBottomAo: bottom ? 0.8 : 0.93 },
    );
  };

  // --- 胖石 F（宽 0.72，高 0.96，厚 ~0.44，内部只留紧凑小缝隙） ---
  const fx = FDE_POS.x - 1.24;
  // 左侧粗壮石柱（三块叠石）
  stoneBlock(fx, 0.0, 0.0, 0.34, 0.34, 0.46, true);
  stoneBlock(fx, 0.01, 0.34, 0.32, 0.32, 0.44);
  stoneBlock(fx, 0.0, 0.66, 0.33, 0.3, 0.45);
  // 顶部厚实横石
  stoneBlock(fx, 0.33, 0.68, 0.21, 0.28, 0.44);
  stoneBlock(fx, 0.54, 0.69, 0.18, 0.26, 0.42);
  // 中部短胖横石（与顶横之间仅留 0.12 小缝）
  stoneBlock(fx, 0.32, 0.34, 0.28, 0.22, 0.43);

  // --- 胖石 D（宽 0.74，高 0.96，厚 ~0.44，中间仅留一个小竖孔） ---
  const dx = FDE_POS.x - 0.35;
  // 左侧粗石柱
  stoneBlock(dx, 0.0, 0.0, 0.3, 0.33, 0.46, true);
  stoneBlock(dx, 0.01, 0.33, 0.29, 0.33, 0.44);
  stoneBlock(dx, 0.0, 0.66, 0.3, 0.3, 0.45);
  // 底部与顶部宽石檐（右角微收做出圆胖 D 轮廓）
  stoneBlock(dx, 0.3, 0.0, 0.34, 0.28, 0.45, true);
  stoneBlock(dx, 0.3, 0.68, 0.34, 0.28, 0.44);
  // 右侧圆鼓厚石腹（中间留 0.18×0.40 小缝）
  stoneBlock(dx, 0.48, 0.14, 0.26, 0.34, 0.44);
  stoneBlock(dx, 0.48, 0.48, 0.26, 0.34, 0.43);

  // --- 胖石 E（宽 0.72，高 0.96，厚 ~0.44，三条厚石横梁间仅留两条 0.11 小缝） ---
  const ex = FDE_POS.x + 0.56;
  // 左侧粗石柱
  stoneBlock(ex, 0.0, 0.0, 0.31, 0.33, 0.46, true);
  stoneBlock(ex, 0.01, 0.33, 0.3, 0.33, 0.44);
  stoneBlock(ex, 0.0, 0.66, 0.31, 0.3, 0.45);
  // 底、中、顶三条敦实横石
  stoneBlock(ex, 0.31, 0.0, 0.41, 0.26, 0.45, true);
  stoneBlock(ex, 0.31, 0.37, 0.34, 0.22, 0.43);
  stoneBlock(ex, 0.31, 0.7, 0.41, 0.26, 0.44);

  // 克制点缀几处青苔与脚边小碎石，自然融入草地又不繁杂
  const moss = (x, y, z, w, h, d, col = '#589e36') => {
    vox.box([x, fdeBaseY + y, z], [w, h, d], { top: col, side: '#4a8a2e', bottom: '#3c7325' }, { jitter: 0.05 });
  };
  moss(fx + 0.16, 0.978, fz + 0.02, 0.22, 0.038, 0.24, '#5ca338'); // F 顶角一点青苔
  moss(dx + 0.56, 0.035, fz + 0.22, 0.18, 0.065, 0.05, '#4c8d30'); // D 脚边一点青苔
  moss(ex + 0.56, 0.975, fz - 0.03, 0.2, 0.038, 0.22, '#63a63c'); // E 顶角一点青苔
  moss(ex + 0.44, 0.03, fz + 0.23, 0.22, 0.055, 0.045, '#4a8a2e'); // E 脚边一点青苔

  vox.box([fx - 0.1, fdeBaseY + 0.04, fz + 0.2], [0.15, 0.08, 0.13], { top: '#589e36', side: '#7c7872' }, {
    rot: [0, 0.4, 0],
    jitter: 0.05,
  });
  vox.box([dx + 0.36, fdeBaseY + 0.03, fz + 0.25], [0.12, 0.06, 0.1], '#86827b', {
    rot: [0, -0.3, 0],
    jitter: 0.05,
  });

  const terrainMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: voxelGrainTexture(),
    roughness: 0.95,
    metalness: 0,
    flatShading: true,
  });

  const mesh = vox.build(terrainMaterial);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // 挂在 FDE 正面上沿的克制细灯串：两段自然垂弧 + 8 颗小暖灯泡，白天淡雅、夜晚轻柔微闪不抢眼
  const wireZ = fz + 0.245;
  const fdeCurve1 = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(fx + 0.06, fdeBaseY + 0.93, wireZ),
    new THREE.Vector3((fx + 0.68 + dx + 0.1) * 0.5, fdeBaseY + 0.72, wireZ + 0.04),
    new THREE.Vector3(dx + 0.36, fdeBaseY + 0.94, wireZ),
  );
  const fdeCurve2 = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(dx + 0.36, fdeBaseY + 0.94, wireZ),
    new THREE.Vector3((dx + 0.68 + ex + 0.12) * 0.5, fdeBaseY + 0.74, wireZ + 0.04),
    new THREE.Vector3(ex + 0.68, fdeBaseY + 0.93, wireZ),
  );
  const fdeWirePts = [...fdeCurve1.getPoints(12), ...fdeCurve2.getPoints(12).slice(1)];
  const fdeWire = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(fdeWirePts),
    new THREE.LineBasicMaterial({ color: '#4d4237', transparent: true, opacity: 0.62 }),
  );
  group.add(fdeWire);

  const fdeBulbPts = [
    fdeCurve1.getPointAt(0.18),
    fdeCurve1.getPointAt(0.45),
    fdeCurve1.getPointAt(0.72),
    fdeCurve1.getPointAt(0.96),
    fdeCurve2.getPointAt(0.24),
    fdeCurve2.getPointAt(0.5),
    fdeCurve2.getPointAt(0.76),
    fdeCurve2.getPointAt(0.95),
  ];
  const fdeBulbs = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.048, 0.048, 0.048),
    new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    fdeBulbPts.length,
  );
  const bulbDummy = new THREE.Object3D();
  fdeBulbPts.forEach((p, i) => {
    bulbDummy.position.set(p.x, p.y - 0.025, p.z);
    bulbDummy.updateMatrix();
    fdeBulbs.setMatrixAt(i, bulbDummy.matrix);
  });
  fdeBulbs.instanceMatrix.needsUpdate = true;
  group.add(fdeBulbs);
  const fdeBulbColor = new THREE.Color();

  // 给 FDE 灯串配一盏极柔和的近距暖光，夜晚轻轻打亮石雕正面与脚边草地
  const fdeLight = new THREE.PointLight(0xffa852, 0.05, 3.6, 2);
  fdeLight.position.set(FDE_POS.x, fdeBaseY + 0.8, fz + 0.55);
  group.add(fdeLight);

  // 池塘水面：叠加缓慢流动的像素水波纹凹凸贴图，增强清透水光质感
  const rippleTex = waterRippleTexture();
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#4ea8c8',
    emissive: '#17384d',
    emissiveIntensity: 0.22,
    bumpMap: rippleTex,
    bumpScale: 0.035,
    roughness: 0.16,
    metalness: 0.14,
    transparent: true,
    opacity: 0.78,
    flatShading: true,
  });
  const waterMesh = waterVox.build(waterMat, { castShadow: false, receiveShadow: true });
  group.add(waterMesh);

  // 池底缓慢游动的两条迷你体素小锦鲤（红白锦鲤 & 金黑锦鲤，带眼睛、背鳍、胸鳍和叉形尾）
  const koiMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.58,
    metalness: 0.05,
    flatShading: true,
  });

  function makeKoi(palette) {
    const bodyVox = new VoxelBuilder(rnd);
    // 鱼身主干 + 圆润头部 + 尾柄收窄
    bodyVox.box([0, 0, 0], [0.088, 0.062, 0.16], palette.base);
    bodyVox.box([0, -0.004, 0.095], [0.072, 0.05, 0.055], palette.head);
    bodyVox.box([0, 0, -0.095], [0.054, 0.044, 0.045], palette.base);
    // 锦鲤背部花纹斑块
    bodyVox.box([0.008, 0.032, 0.035], [0.072, 0.012, 0.065], palette.spot);
    bodyVox.box([-0.01, 0.032, -0.055], [0.056, 0.012, 0.052], palette.spot2);
    // 背鳍
    bodyVox.box([0, 0.048, -0.01], [0.014, 0.032, 0.075], palette.fin);
    // 双眼 + 一对微微展开的小胸鳍
    for (const sx of [-1, 1]) {
      bodyVox.box([sx * 0.037, 0.008, 0.098], [0.01, 0.018, 0.018], '#1f1c24');
      bodyVox.box([sx * 0.065, -0.015, 0.025], [0.048, 0.012, 0.042], palette.fin, {
        rot: [0, -sx * 0.45, -sx * 0.2],
      });
    }

    const tailVox = new VoxelBuilder(rnd);
    tailVox.box([0, 0, -0.028], [0.02, 0.036, 0.045], palette.fin);
    for (const sy of [-1, 1]) {
      tailVox.box([0, sy * 0.022, -0.062], [0.016, 0.028, 0.052], palette.tailTip, {
        rot: [sy * 0.35, 0, 0],
      });
    }

    const fish = new THREE.Group();
    const body = bodyVox.build(koiMat, { castShadow: false, receiveShadow: true });
    const tail = tailVox.build(koiMat, { castShadow: false, receiveShadow: true });
    tail.position.z = -0.11;
    fish.add(body, tail);
    group.add(fish);
    return { fish, tail };
  }

  const fishes = [
    {
      cx: 1.48,
      cz: 3.92,
      rx: 0.62,
      rz: 0.36,
      y: -0.25,
      speed: 0.42,
      phase: 0.5,
      dir: 1,
      palette: {
        base: '#f7f2e8',
        head: '#e86234',
        spot: '#e86234',
        spot2: '#dc542a',
        fin: '#f0e6d2',
        tailTip: '#f0864b',
      },
    },
    {
      cx: 1.25,
      cz: 4.18,
      rx: 0.42,
      rz: 0.28,
      y: -0.29,
      speed: 0.34,
      phase: 3.4,
      dir: -1,
      palette: {
        base: '#f5c654',
        head: '#f2b840',
        spot: '#2f2a32',
        spot2: '#e28f2e',
        fin: '#fae09a',
        tailTip: '#f2b840',
      },
    },
  ].map((spec) => ({ ...spec, ...makeKoi(spec.palette) }));

  // 咖啡杯上极淡的热气
  const steamTex = smokeTexture();
  const steams = [];
  for (let i = 0; i < 2; i++) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: steamTex,
        color: '#f5efe6',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    group.add(sprite);
    steams.push({ sprite, phase: i * 0.5 });
  }

  // 主岛外侧 3 块微微漂浮的碎石小岛
  const islets = [];
  const isletSpecs = [
    {
      pos: [-7.9, -2.2, 4.3],
      phase: 0.4,
      amp: 0.16,
      blocks: [
        [[0, 0, 0], [0.85, 0.55, 0.8], { top: pick(GRASS), side: pick(DIRT), bottom: pick(ROCK) }],
        [[0.42, -0.35, -0.2], [0.6, 0.5, 0.55], pick(ROCK)],
        [[-0.2, -0.58, 0.15], [0.48, 0.42, 0.48], pick(ROCK)],
        [[0.35, -0.1, 0.42], [0.12, 0.48, 0.12], pick(VINE)],
      ],
    },
    {
      pos: [8.1, -1.5, -4.6],
      phase: 2.3,
      amp: 0.14,
      blocks: [
        [[0, 0, 0], [0.78, 0.5, 0.75], { top: pick(GRASS), side: pick(DIRT), bottom: pick(ROCK) }],
        [[-0.25, -0.42, 0.1], [0.55, 0.48, 0.52], pick(ROCK)],
        [[0.1, -0.72, -0.1], [0.34, 0.34, 0.34], pick(ROCK)],
      ],
    },
    {
      pos: [7.3, -3.3, 4.8],
      phase: 4.1,
      amp: 0.12,
      blocks: [
        [[0, 0, 0], [0.52, 0.42, 0.48], pick(ROCK)],
        [[0.18, -0.3, -0.1], [0.32, 0.3, 0.32], pick(ROCK)],
      ],
    },
  ];
  for (const spec of isletSpecs) {
    const iv = new VoxelBuilder(rnd);
    for (const [c, s, col] of spec.blocks) iv.box(c, s, col, { jitter: 0.05 });
    const im = iv.build(terrainMaterial, { castShadow: false, receiveShadow: true });
    im.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    group.add(im);
    islets.push({ mesh: im, baseY: spec.pos[1], phase: spec.phase, amp: spec.amp });
  }

  const waterDayColor = new THREE.Color('#4ea8c8');
  const waterNightColor = new THREE.Color('#25587a');

  function update(t, night = 0) {
    // 漂浮碎石呼吸感上下轻浮
    for (const isl of islets) {
      isl.mesh.position.y = isl.baseY + Math.sin(t * 0.65 + isl.phase) * isl.amp;
    }

    // 水面随昼夜与微风轻轻泛光、水波纹缓动
    waterMat.color.lerpColors(waterDayColor, waterNightColor, night);
    waterMat.emissiveIntensity = THREE.MathUtils.lerp(0.18, 0.36, night) + Math.sin(t * 1.6) * 0.04;
    rippleTex.offset.set(t * 0.035, t * 0.02);

    // 池底小鱼绕椭圆缓慢巡游 + 轻摆小尾巴
    for (const f of fishes) {
      const a = t * f.speed * f.dir + f.phase;
      const x = f.cx + Math.cos(a) * f.rx;
      const z = f.cz + Math.sin(a) * f.rz;
      const vx = -Math.sin(a) * f.rx * f.dir;
      const vz = Math.cos(a) * f.rz * f.dir;
      f.fish.position.set(x, f.y + Math.sin(t * 1.4 + f.phase) * 0.012, z);
      f.fish.rotation.y = Math.atan2(vx, vz);
      f.tail.rotation.y = Math.sin(t * 8.5 + f.phase) * 0.36;
    }

    // FDE 细灯串：白天低调暖玻璃色，夜晚柔和暖黄微闪并轻柔打亮字母石面
    const fdeDim = THREE.MathUtils.lerp(0.42, 0.88, night);
    for (let i = 0; i < fdeBulbPts.length; i++) {
      const tw = 0.68 + 0.2 * Math.sin(t * 1.9 + i * 1.6) + 0.07 * Math.sin(t * 5.3 + i);
      fdeBulbColor.setRGB(
        fdeDim,
        (0.76 + tw * 0.1) * fdeDim,
        (0.44 + tw * 0.16) * fdeDim,
      );
      fdeBulbs.setColorAt(i, fdeBulbColor);
    }
    fdeBulbs.instanceColor.needsUpdate = true;
    const fdeFlicker = Math.sin(t * 2.4) * 0.12 + Math.sin(t * 5.1) * 0.06;
    fdeLight.intensity = THREE.MathUtils.lerp(0.05, 2.4, night) + fdeFlicker * night;

    // 咖啡杯热气
    for (const s of steams) {
      const p = (t * 0.28 + s.phase) % 1;
      s.sprite.position.set(
        mugX + Math.sin(t * 1.4 + s.phase * 6) * 0.035,
        mugY + 0.17 + p * 0.32,
        mugZ + Math.cos(t * 1.1 + s.phase * 5) * 0.035,
      );
      s.sprite.scale.setScalar(0.14 + p * 0.22);
      s.sprite.material.opacity = Math.sin(p * Math.PI) * 0.12;
    }
  }

  return { group, mesh, update, occluders: [mesh] };
}