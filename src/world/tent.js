import * as THREE from 'three';
import { VoxelBuilder } from '../voxel.js';
import { CAMP } from './layout.js';
import { surfaceAt } from './terrain.js';
import { canvasWeaveTexture, warmGlowTexture } from './textures.js';

const CANVAS = ['#e8d3ae', '#e2caa2', '#ecd9b8', '#dcc49a'];
const CANVAS_DARK = '#b08a5f';
const TRIM = '#6b4a34';
const WOOD = ['#7d5838', '#6f4c30', '#8a6544'];
const METAL = '#3b3530';
const BRASS = '#9a7545';

const S = 0.26;
const W = 2.86;
const D = 2.34;
const H = 1.82;
const NX = 11;
const NZ = 9;
const NY = 7;

function eulerFor(from, to) {
  const dir = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return { e, len: dir.length(), mid: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2] };
}

/** 体素 A 字帐篷：阶梯状帆布壳 + 掏空的内部 + 门口马灯。 */
export function createTent(rnd) {
  const pick = (arr) => arr[(rnd() * arr.length) | 0];
  const group = new THREE.Group();
  const baseY = surfaceAt(CAMP.tent.x, CAMP.tent.z);
  group.position.set(CAMP.tent.x, baseY, CAMP.tent.z);
  group.rotation.y = CAMP.tent.yaw;

  const vox = new VoxelBuilder(rnd);

  for (let iz = 0; iz < NZ; iz++) {
    for (let ix = 0; ix < NX; ix++) {
      for (let iy = 0; iy < NY; iy++) {
        const x = -W / 2 + (ix + 0.5) * S;
        const y = (iy + 0.5) * S;
        const z = -D / 2 + (iz + 0.5) * S;

        const half = (W / 2) * (1 - y / H);
        if (Math.abs(x) > half + S * 0.15) continue;

        // 内部掏空，只留 1~2 格厚的帆布壳
        const innerHalf = Math.max(0, half - S * 1.6);
        const inside = Math.abs(x) <= innerHalf && y > S * 1.3 && y < H - S * 1.5;
        const hollow = inside && iz >= 2 && iz <= NZ - 3;
        if (hollow) continue;

        // 门洞只开在前墙的两层，保留门槛和门楣
        if (iz >= NZ - 2 && y > S * 1.15 && y < 1.2 && Math.abs(x) < 0.4) continue;

        let color;
        if (iy === 0) color = CANVAS_DARK;
        else if (iz >= NZ - 2 || iz <= 1) color = pick(['#ddc59d', '#d6bd94', '#e2caa2']);
        else color = pick(CANVAS);

        if (iy > 2 && Math.abs(x) < S * 1.2) color = '#f2e2c2'; // 屋脊附近亮一点
        if (rnd() < 0.04) color = '#d9c39a';

        vox.box([x, y, z], [S * 0.98, S * 0.98, S * 0.98], color, { jitter: 0.045 });
      }
    }
  }

  // 门框 / 门楣 / 门槛
  const doorZ = D / 2 + 0.03;
  for (const sx of [-1, 1]) {
    vox.box([sx * 0.46, 0.62, doorZ], [0.1, 1.24, 0.1], TRIM, { jitter: 0.03 });
  }
  vox.box([0, 1.24, doorZ], [1.0, 0.1, 0.1], TRIM, { jitter: 0.03 });
  vox.box([0, 0.04, doorZ + 0.02], [1.12, 0.08, 0.26], TRIM, { jitter: 0.03 });

  // 卷起的门帘和两根系带
  vox.box([0, 1.31, doorZ + 0.05], [0.92, 0.14, 0.14], '#c9ab7e', { jitter: 0.03 });
  for (const sx of [-1, 1]) {
    vox.box([sx * 0.37, 1.22, doorZ + 0.08], [0.04, 0.16, 0.04], TRIM);
  }

  // 前后山墙的绳边：把 A 字轮廓勾出来，侧看时不会像一排木板
  for (const sideZ of [doorZ + 0.04, -D / 2 - 0.04]) {
    for (const sideX of [-1, 1]) {
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        vox.box([sideX * (W / 2) * (1 - t), H * t, sideZ], [0.075, 0.075, 0.075], TRIM, {
          jitter: 0.02,
        });
      }
    }
    vox.box([0, 0.05, sideZ], [W + 0.02, 0.08, 0.08], TRIM);
  }

  // 屋脊杆
  vox.box([0, H + 0.04, 0], [0.09, 0.09, D + 0.26], pick(WOOD), { jitter: 0.03 });

  // 屋脊前端的挂灯横担：马灯要挂在门帘之外，否则灯笼下半截会埋进门楣与卷帘
  {
    const from = [0, H + 0.02, D / 2 + 0.08];
    const to = [0, 1.8, 1.54];
    const { e, len, mid } = eulerFor(from, to);
    vox.box(mid, [0.055, 0.055, len + 0.06], pick(WOOD), { rot: [e.x, e.y, e.z], jitter: 0.02 });
  }

  // 四根拉绳和地钉
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const from = [sx * 0.03, H - 0.02, sz * (D / 2 + 0.03)];
      const to = [sx * 1.7, 0.02, sz * (D / 2 + 0.42)];
      const { e, len, mid } = eulerFor(from, to);
      vox.box(mid, [0.028, 0.028, len], '#6b5a4a', { rot: [e.x, e.y, e.z] });
      vox.box([to[0], 0.07, to[2]], [0.08, 0.16, 0.08], pick(WOOD), { jitter: 0.03 });
    }
  }

  // 地席贴着最底层帆布，伸到门内。灯脚沿一侧放，中央留给穿门镜头。
  const floorY = S * 0.99;
  const matTop = floorY + 0.035;
  vox.box([0, floorY + 0.0175, 0.26], [0.76, 0.035, 1.76], '#796346');
  for (const z of [-0.55, 1.07]) {
    vox.box([0, matTop + 0.002, z], [0.75, 0.004, 0.025], '#b59a73');
  }
  vox.box([-0.07, matTop + 0.04, 0.20], [0.46, 0.08, 0.43], '#596358');

  const standX = 0.25;
  const standZ = 1.00;
  const standTop = matTop + 0.45;
  vox.box([standX, matTop + 0.018, standZ], [0.18, 0.036, 0.18], WOOD[1]);
  vox.box([standX, matTop + 0.23, standZ], [0.04, 0.40, 0.04], WOOD[2]);
  vox.box([standX, standTop - 0.012, standZ], [0.12, 0.024, 0.12], BRASS);
  vox.box([0.20, matTop + 0.016, 0.48], [0.15, 0.032, 0.17], '#dfcfaa');
  vox.box([0.20, matTop + 0.035, 0.48], [0.16, 0.006, 0.18], '#536459');

  const canvasMesh = vox.build(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: canvasWeaveTexture(),
      roughness: 0.96,
      metalness: 0,
      flatShading: true,
    }),
  );
  group.add(canvasMesh);

  /* --------------------------------- 门口马灯 -------------------------------- */
  const lanternRnd = new VoxelBuilder(rnd);
  lanternRnd.box([0, -0.08, 0], [0.03, 0.16, 0.03], METAL);
  lanternRnd.box([0, -0.18, 0], [0.3, 0.05, 0.3], METAL);
  lanternRnd.box([0, -0.53, 0], [0.34, 0.06, 0.34], METAL);
  lanternRnd.box([0, -0.15, 0], [0.12, 0.04, 0.12], BRASS);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      lanternRnd.box([sx * 0.135, -0.36, sz * 0.135], [0.04, 0.3, 0.04], METAL);
    }
  }
  const lanternMesh = lanternRnd.build(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.36,
      metalness: 0.58,
      flatShading: true,
    }),
  );

  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(0, 1.8, 1.54);
  group.add(lanternPivot);

  const lantern = new THREE.Group();
  lanternPivot.add(lantern);
  lantern.add(lanternMesh);

  const lanternCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.18, 0.18),
    new THREE.MeshBasicMaterial({ color: '#ffd08a', toneMapped: false }),
  );
  lanternCore.position.set(0, -0.36, 0);
  lantern.add(lanternCore);

  const lanternGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: warmGlowTexture(),
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      opacity: 0.38,
    }),
  );
  lanternGlow.position.copy(lanternCore.position);
  lanternGlow.scale.setScalar(1.05);
  lantern.add(lanternGlow);

  const lanternLight = new THREE.PointLight(0xff9a4a, 4.8, 4.8, 2);
  lanternLight.position.copy(lanternCore.position);
  lantern.add(lanternLight);

  const deskLamp = lantern.clone();
  const lampScale = 0.34;
  deskLamp.scale.setScalar(lampScale);
  // 马灯原点在提手，底座下缘在 -0.56；灯座落在灯脚顶端。
  deskLamp.position.set(standX, standTop + 0.56 * lampScale, standZ);
  const deskLight = deskLamp.children.find(child => child.isPointLight);
  group.add(deskLamp);

  const readingCamera = new THREE.PerspectiveCamera(63, 1, 0.025, 220);
  const focus = deskLight.getWorldPosition(new THREE.Vector3());
  function frameJournal(aspect) {
    readingCamera.fov = 63;
    readingCamera.aspect = aspect;
    readingCamera.updateProjectionMatrix();
    const x = aspect < 1 ? 0.18 : -0.04;
    readingCamera.position.copy(group.localToWorld(new THREE.Vector3(x, 0.97, 0.54)));
    readingCamera.lookAt(group.localToWorld(new THREE.Vector3(x, aspect < 1 ? 0.78 : 0.84, 1.65)));
  }

  // 外景只推到门前；短暂遮光时接上帐内的落座镜头。
  const passage = new THREE.CubicBezierCurve3(
    new THREE.Vector3(),
    group.localToWorld(new THREE.Vector3(0, 1.08, doorZ + 1.25)),
    group.localToWorld(new THREE.Vector3(0, 1.0, doorZ + 0.7)),
    group.localToWorld(new THREE.Vector3(0, 0.96, doorZ + 0.32)),
  );
  const passageCamera = readingCamera.clone();
  function crossDoor(exterior, progress) {
    passage.v0.copy(exterior.position);
    passage.getPoint(progress, passageCamera.position);
    passageCamera.quaternion.copy(exterior.quaternion);
    passageCamera.fov = THREE.MathUtils.lerp(exterior.fov, 58, progress);
    passageCamera.aspect = exterior.aspect;
    passageCamera.updateProjectionMatrix();
    return passageCamera;
  }

  function settleInside(progress) {
    passageCamera.copy(readingCamera, false);
    const remaining = (1 - progress) ** 3;
    passageCamera.translateZ(0.12 * remaining);
    passageCamera.position.y += 0.045 * remaining;
    return passageCamera;
  }

  function update(t, night = 0) {
    const sway = Math.sin(t * 0.9);
    lanternPivot.rotation.z = sway * 0.055;
    lanternPivot.rotation.x = Math.sin(t * 0.7 + 1) * 0.032;
    const flicker = Math.sin(t * 6.1) * 0.4 + Math.sin(t * 13.7) * 0.2;
    deskLight.intensity = THREE.MathUtils.lerp(0.04, 0.25, night);
    lanternLight.intensity = THREE.MathUtils.lerp(0.35, 2.4, night) + flicker * THREE.MathUtils.lerp(0.08, 0.18, night);
    lanternLight.distance = THREE.MathUtils.lerp(3.5, 2.15, night);
    lanternGlow.material.opacity = THREE.MathUtils.lerp(0.08, 0.30, night) + flicker * 0.04;
  }

  return {
    group,
    update,
    journal: { camera: readingCamera, focus, frame: frameJournal, crossDoor, settleInside },
    hotspot: {
      id: 'tent',
      object: group,
      anchor: new THREE.Vector3(CAMP.tent.x, baseY + 2.15, CAMP.tent.z),
      focus: new THREE.Vector3(CAMP.tent.x, baseY + 0.95, CAMP.tent.z),
      hit: new THREE.Vector3(CAMP.tent.x, baseY + 0.95, CAMP.tent.z),
      hitRadius: 1.95,
      ground: new THREE.Vector3(CAMP.tent.x, baseY, CAMP.tent.z),
      ringRadius: 2.05,
      focusDistance: 13.5,
      focusView: new THREE.Vector3(-0.32, 0.4, 0.86),
    },
  };
}