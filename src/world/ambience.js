import * as THREE from 'three';
import { VoxelBuilder } from '../voxel.js';
import { createBirds } from './birds.js';
import { CAMP, TREES } from './layout.js';
import { createMeteors } from './meteors.js';
import { surfaceAt } from './terrain.js';
import { smokeTexture } from './textures.js';

function makeCloud(rnd, material) {
  const vox = new VoxelBuilder(rnd);
  const crown = rnd() * 0.65 - 0.32;
  const topCol = { top: '#ffffff', side: '#edf3fb', bottom: '#cdd8eb' };
  const midCol = { top: '#f7fafe', side: '#e2ebf7', bottom: '#c2cfe3' };
  const baseCol = { top: '#edf3fa', side: '#d8e3f2', bottom: '#b8c6dc' };

  // 分层体素积云：底部柔影、中层蓬松、顶部受光高亮
  vox.box([0, 0, 0], [2.75, 0.34, 1.02], baseCol);
  vox.box([-1.25, 0.11, 0.12], [1.08, 0.36, 0.76], baseCol);
  vox.box([1.22, 0.14, -0.1], [1.16, 0.42, 0.84], baseCol);
  vox.box([-1.72, 0.06, -0.08], [0.54, 0.24, 0.56], baseCol);
  vox.box([1.74, 0.08, 0.14], [0.52, 0.26, 0.54], baseCol);
  vox.box([crown, 0.36, -0.05], [1.84, 0.54, 1.04], midCol);
  vox.box([crown + 0.72, 0.42, 0.12], [0.84, 0.38, 0.74], midCol);
  vox.box([crown - 0.28, 0.68, -0.04], [0.92, 0.38, 0.78], topCol);
  vox.box([crown + 0.16, 0.84, -0.08], [0.54, 0.22, 0.52], topCol);

  return vox.build(material, { castShadow: false, receiveShadow: false });
}

function makeStars(rnd, count, size) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color('#fff7e6'),
    new THREE.Color('#dbe8ff'),
    new THREE.Color('#ffdca8'),
    new THREE.Color('#ffffff'),
  ];

  for (let i = 0; i < count; i++) {
    const theta = rnd() * Math.PI * 2;
    // 覆盖上半球并延伸至地平线以下，浮空岛在任意俯视角度周围都能看到星空
    const u = rnd() * 1.82 - 0.82;
    const sinPhi = Math.sqrt(Math.max(0, 1 - u * u));
    const r = 110 + rnd() * 45;
    positions[i * 3] = Math.cos(theta) * sinPhi * r;
    positions[i * 3 + 1] = u * r;
    positions[i * 3 + 2] = Math.sin(theta) * sinPhi * r;

    const c = palette[(rnd() * palette.length) | 0];
    // 地平线以下星光略微柔和一点，既清晰可见又更有深空层次感
    const lowerFade = THREE.MathUtils.lerp(0.72, 1.0, THREE.MathUtils.clamp((u + 0.82) / 0.82, 0, 1));
    const bright = (0.65 + rnd() * 0.35) * lowerFade;
    colors[i * 3] = c.r * bright;
    colors[i * 3 + 1] = c.g * bright;
    colors[i * 3 + 2] = c.b * bright;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.visible = false;
  return points;
}

/** 星空、云、飞鸟、流星、萤火虫、贴地薄雾，以及帐篷到树之间的串灯。 */
export function createAmbience(rnd) {
  const group = new THREE.Group();

  /* --------------------------------- 星空 -------------------------------- */
  const starsMajor = makeStars(rnd, 180, 2.8);
  const starsMinor = makeStars(rnd, 155, 1.8);
  group.add(starsMajor, starsMinor);

  /* --------------------------------- 云 --------------------------------- */
  const cloudMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: '#ffffff',
    emissive: '#cfdcf0',
    emissiveIntensity: 0.22,
    roughness: 1,
    metalness: 0,
    flatShading: true,
  });
  const clouds = [];
  for (const [x, y, z, scale, yaw] of [
    [-13, 4.9, 3, 0.89, 0.48],
    [-6.8, 5.4, -10.6, 0.62, 0.72],
    [8, 6, -11, 0.78, 0.2],
  ]) {
    const cloud = makeCloud(rnd, cloudMat);
    cloud.position.set(x, y, z);
    cloud.rotation.y = yaw;
    cloud.scale.setScalar(scale);
    group.add(cloud);
    clouds.push({ cloud, x, y, phase: rnd() * Math.PI * 2 });
  }

  /* -------------------------------- 萤火虫 -------------------------------- */
  const flyCount = 12;
  const flies = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.07, 0.07, 0.07),
    new THREE.MeshBasicMaterial({ color: '#ffef9a', toneMapped: false }),
    flyCount,
  );
  flies.frustumCulled = false;
  const flySeed = Array.from({ length: flyCount }, () => ({
    radius: 2.5 + rnd() * 2.8,
    angle: rnd() * Math.PI * 2,
    speed: 0.07 + rnd() * 0.1,
    y: 1.0 + rnd() * 1.15,
    phase: rnd() * Math.PI * 2,
  }));
  group.add(flies);

  /* ----------------------------- 白昼日光浮尘 ----------------------------- */
  const moteCount = 16;
  const moteMat = new THREE.MeshBasicMaterial({
    color: '#fff4cf',
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    toneMapped: false,
  });
  const motes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.045, 0.045, 0.045), moteMat, moteCount);
  motes.frustumCulled = false;
  const moteSeed = Array.from({ length: moteCount }, () => ({
    x: (rnd() - 0.5) * 9.5,
    y: 0.9 + rnd() * 3.8,
    z: (rnd() - 0.5) * 9.5,
    phase: rnd() * Math.PI * 2,
    speed: 0.18 + rnd() * 0.22,
    drift: 0.3 + rnd() * 0.45,
  }));
  group.add(motes);

  /* -------------------------------- 地面薄雾 -------------------------------- */
  const mistTex = smokeTexture();
  const mists = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rnd() * 0.5;
    const r = 5.0 + rnd() * 1.5;
    const baseX = Math.cos(a) * r;
    const baseZ = Math.sin(a) * r;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mistTex,
        color: '#b8c4dd',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    sprite.position.set(baseX, 0.25 + rnd() * 0.35, baseZ);
    sprite.scale.setScalar(3.2 + rnd() * 2.2);
    group.add(sprite);
    mists.push({
      sprite,
      baseX,
      baseZ,
      phase: rnd() * Math.PI * 2,
      speed: 0.06 + rnd() * 0.05,
      baseOpacity: 0.06 + rnd() * 0.05,
    });
  }

  /* -------------------------------- 串灯 -------------------------------- */
  const yaw = CAMP.tent.yaw;
  const lz = 0.82;
  const start = new THREE.Vector3(
    CAMP.tent.x + Math.sin(yaw) * lz,
    1.86,
    CAMP.tent.z + Math.cos(yaw) * lz,
  );
  // 串灯 1：系在帐篷左后方的树干外侧，灯泡与树皮、树冠和画架都留有间距。
  const tree = TREES[2];
  const end = new THREE.Vector3(tree.x + 0.5, 2.65, tree.z);
  const mid = start.clone().add(end).multiplyScalar(0.5);
  mid.y -= 0.55;
  const curve = new THREE.QuadraticBezierCurve3(start, mid, end);

  // 串灯 2：从狗狗最近的树（TREES[3]）拉到狗狗身后的小土堆木桩，呼应右侧营地氛围
  const dogTree = TREES[3];
  const dogTreeY = surfaceAt(dogTree.x, dogTree.z);
  const moundPostX = 5.45;
  const moundPostZ = 3.45;
  const moundY = surfaceAt(moundPostX, moundPostZ);

  const postVox = new VoxelBuilder(rnd);
  postVox.box([0, 0.66, 0], [0.14, 1.32, 0.14], { top: '#a68158', side: '#7a5638', bottom: '#5e4028' }, { jitter: 0.03 });
  postVox.box([0, 1.18, 0], [0.17, 0.075, 0.17], '#a07a52');
  postVox.box([0, 1.33, 0], [0.11, 0.04, 0.11], '#5c4028');
  postVox.box([-0.06, 1.22, -0.06], [0.05, 0.04, 0.05], '#363338'); // 挂灯小铁环
  const post = postVox.build(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0, flatShading: true }),
  );
  post.position.set(moundPostX, moundY, moundPostZ);
  post.rotation.y = 0.25;
  group.add(post);

  const start2 = new THREE.Vector3(dogTree.x, dogTreeY + 2.55, dogTree.z + 0.5);
  const end2 = new THREE.Vector3(moundPostX, moundY + 1.2, moundPostZ);
  const mid2 = start2.clone().add(end2).multiplyScalar(0.5);
  mid2.y -= 0.72;
  const curve2 = new THREE.QuadraticBezierCurve3(start2, mid2, end2);

  const wireMat = new THREE.LineBasicMaterial({ color: '#5a4a3a', transparent: true, opacity: 0.75 });
  const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(24)), wireMat);
  const wire2 = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve2.getPoints(24)), wireMat);
  group.add(wire, wire2);

  const bulbCount1 = 13;
  const bulbCount2 = 11;
  const bulbCount = bulbCount1 + bulbCount2;
  const bulbs = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.074, 0.078, 0.074),
    new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    bulbCount,
  );
  bulbs.frustumCulled = false;

  // 复古露营串灯金属灯头（静态实例化，1 次 draw call）
  const sockets = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.058, 0.044, 0.058),
    new THREE.MeshStandardMaterial({ color: '#2b282d', roughness: 0.42, metalness: 0.55, flatShading: true }),
    bulbCount,
  );
  sockets.frustumCulled = false;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < bulbCount1; i++) {
    const p = curve.getPointAt((i + 1) / (bulbCount1 + 1));
    dummy.position.set(p.x, p.y - 0.045, p.z);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p.x, p.y - 0.005, p.z);
    dummy.updateMatrix();
    sockets.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < bulbCount2; i++) {
    const p = curve2.getPointAt((i + 1) / (bulbCount2 + 1));
    dummy.position.set(p.x, p.y - 0.045, p.z);
    dummy.updateMatrix();
    bulbs.setMatrixAt(bulbCount1 + i, dummy.matrix);
    dummy.position.set(p.x, p.y - 0.005, p.z);
    dummy.updateMatrix();
    sockets.setMatrixAt(bulbCount1 + i, dummy.matrix);
  }
  group.add(bulbs, sockets);

  // 右侧串灯的柔和暖光：夜晚轻轻照亮小土堆、树干与狗狗身后的草地
  const dogStringLight = new THREE.PointLight(0xffa652, 0.05, 5.8, 2);
  dogStringLight.position.set(mid2.x - 0.15, mid2.y + 0.2, mid2.z);
  group.add(dogStringLight);

  /* ------------------------------ 树冠飘落树叶 ------------------------------ */
  const leafCount = 8;
  const leafPalette = ['#4f9430', '#5aa84a', '#66b653', '#7eb84c'];
  const leaves = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.11, 0.024, 0.08),
    new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, flatShading: true }),
    leafCount,
  );
  leaves.frustumCulled = false;
  const leafColor = new THREE.Color();
  const leafSeed = Array.from({ length: leafCount }, (_, i) => {
    const tInfo = TREES[i % TREES.length];
    leafColor.set(leafPalette[i % leafPalette.length]);
    leaves.setColorAt(i, leafColor);
    return {
      x: tInfo.x + (rnd() - 0.5) * 2.8,
      z: tInfo.z + (rnd() - 0.5) * 2.8,
      topY: surfaceAt(tInfo.x, tInfo.z) + tInfo.h + 0.8 + rnd() * 1.1,
      phase: rnd(),
      speed: 0.065 + rnd() * 0.045,
      sway: 0.35 + rnd() * 0.45,
      spin: 1.4 + rnd() * 1.6,
    };
  });
  leaves.instanceColor.needsUpdate = true;
  group.add(leaves);

  /* ------------------------------ 飞鸟 / 流星 ------------------------------ */
  const birds = createBirds(rnd);
  const meteors = createMeteors(rnd);
  group.add(birds.group, meteors.group);

  const bulbColor = new THREE.Color();
  const flyDummy = new THREE.Object3D();
  const leafDummy = new THREE.Object3D();
  const cloudDayColor = new THREE.Color('#ffffff');
  const cloudNightColor = new THREE.Color('#566b96');
  const cloudDayEmissive = new THREE.Color('#e6f0ff');
  const cloudNightEmissive = new THREE.Color('#223152');
  let lastCloudNight = -1;

  function update(t, night = 0, camera) {
    // 星空：只在夜晚出现，两层错相轻闪
    const showStars = night > 0.02;
    starsMajor.visible = showStars;
    starsMinor.visible = showStars;
    if (showStars) {
      const starAlpha = Math.pow(night, 1.35);
      starsMajor.material.opacity = starAlpha * (0.78 + 0.2 * Math.sin(t * 1.1));
      starsMinor.material.opacity = starAlpha * (0.62 + 0.26 * Math.sin(t * 1.7 + 2.1));
      starsMajor.rotation.y = t * 0.0025;
      starsMinor.rotation.y = t * 0.0018;
    }

    if (night !== lastCloudNight) {
      lastCloudNight = night;
      cloudMat.color.lerpColors(cloudDayColor, cloudNightColor, night);
      cloudMat.emissive.lerpColors(cloudDayEmissive, cloudNightEmissive, night);
      cloudMat.emissiveIntensity = THREE.MathUtils.lerp(0.32, 0.14, night);
    }
    for (const { cloud, x, y, phase } of clouds) {
      cloud.position.x = x + Math.sin(t * 0.085 + phase) * 0.55;
      cloud.position.y = y + Math.sin(t * 0.12 + phase) * 0.09;
    }

    // 萤火虫：白天隐藏，夜晚浮现
    const showFlies = night > 0.05;
    flies.visible = showFlies;
    if (showFlies) {
      for (let i = 0; i < flyCount; i++) {
        const f = flySeed[i];
        const a = f.angle + t * f.speed;
        flyDummy.position.set(
          Math.cos(a) * f.radius,
          f.y + Math.sin(t * 1.1 + f.phase) * 0.35,
          Math.sin(a) * f.radius,
        );
        flyDummy.scale.setScalar((0.7 + Math.sin(t * 3.1 + f.phase) * 0.35) * night);
        flyDummy.updateMatrix();
        flies.setMatrixAt(i, flyDummy.matrix);
      }
      flies.instanceMatrix.needsUpdate = true;
    }

    // 白昼日光浮尘：白天在林间缓缓飘浮，夜晚自动退场交给萤火虫
    const day = 1 - night;
    const showMotes = day > 0.05;
    motes.visible = showMotes;
    if (showMotes) {
      moteMat.opacity = 0.5 * day;
      for (let i = 0; i < moteCount; i++) {
        const m = moteSeed[i];
        flyDummy.position.set(
          m.x + Math.sin(t * m.speed + m.phase) * m.drift,
          m.y + Math.sin(t * m.speed * 0.8 + m.phase * 1.7) * 0.38,
          m.z + Math.cos(t * m.speed * 0.7 + m.phase) * m.drift,
        );
        const pulse = 0.65 + 0.45 * Math.sin(t * 1.6 + m.phase);
        flyDummy.scale.setScalar(pulse * day);
        flyDummy.updateMatrix();
        motes.setMatrixAt(i, flyDummy.matrix);
      }
      motes.instanceMatrix.needsUpdate = true;
    }

    const mistFactor = THREE.MathUtils.lerp(0.32, 1.0, night);
    for (const m of mists) {
      m.sprite.position.x = m.baseX + Math.sin(t * m.speed + m.phase) * 0.55;
      m.sprite.position.z = m.baseZ + Math.cos(t * m.speed * 0.8 + m.phase) * 0.42;
      m.sprite.material.opacity = m.baseOpacity * mistFactor * (0.7 + 0.3 * Math.sin(t * 0.35 + m.phase));
    }

    const bulbDim = THREE.MathUtils.lerp(0.55, 1.0, night);
    for (let i = 0; i < bulbCount; i++) {
      const twinkle = 0.62 + 0.25 * Math.sin(t * 2.1 + i * 1.7) + 0.08 * Math.sin(t * 7.3 + i);
      bulbColor.setRGB(
        1 * bulbDim,
        (0.78 + twinkle * 0.12) * bulbDim,
        (0.45 + twinkle * 0.2) * bulbDim,
      );
      bulbs.setColorAt(i, bulbColor);
    }
    bulbs.instanceColor.needsUpdate = true;
    const stringFlicker = Math.sin(t * 2.2 + 0.8) * 0.15 + Math.sin(t * 5.6) * 0.06;
    dogStringLight.intensity = THREE.MathUtils.lerp(0.05, 2.8, night) + stringFlicker * night;

    // 树叶随风慢悠悠飘落
    for (let i = 0; i < leafCount; i++) {
      const l = leafSeed[i];
      const p = (t * l.speed + l.phase) % 1;
      const y = l.topY * (1 - p) + 0.08;
      const drift = Math.sin(t * 1.4 + l.phase * 12) * l.sway;
      leafDummy.position.set(l.x + drift + p * 0.75, y, l.z + Math.cos(t * 1.1 + l.phase * 9) * l.sway * 0.7);
      leafDummy.rotation.set(
        Math.sin(t * l.spin + i) * 0.8,
        t * l.spin * 0.7 + i,
        Math.cos(t * l.spin * 0.9 + i) * 0.7,
      );
      // 刚出现和快落地时淡入淡出缩放
      const clearance = y - surfaceAt(leafDummy.position.x, leafDummy.position.z);
      const fade = Math.min(1, p * 8, (1 - p) * 6) * THREE.MathUtils.clamp(clearance * 3, 0, 1);
      leafDummy.scale.setScalar(fade);
      leafDummy.updateMatrix();
      leaves.setMatrixAt(i, leafDummy.matrix);
    }
    leaves.instanceMatrix.needsUpdate = true;

    birds.update(t, night);
    meteors.update(t, night, camera);
  }

  return { group, update };
}