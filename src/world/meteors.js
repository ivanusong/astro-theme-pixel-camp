import * as THREE from 'three';

const SLOT_COUNT = 3;

// 生成时按当前视角选轨迹，再固定在远景中；转动相机时流星仍在同一片天空。
const SKY_DEPTH = 130;
const skyRay = new THREE.Vector3();
function skyPoint(camera, sx, sy, out) {
  skyRay.set(sx * 2 - 1, sy * 2 - 1, 0.5).unproject(camera).sub(camera.position).normalize();
  return out.copy(camera.position).addScaledVector(skyRay, SKY_DEPTH);
}

const HEAD_LIGHT = new THREE.Color(1.25, 1.2, 1.1);
const TAIL_LIGHT = new THREE.Color(0, 0, 0);

/**
 * 夜间偶尔划过的流星：一条带渐变的线 + 一个发光头。
 * 所有流星共用一个线缓冲和一个点云，白天整体隐藏；只有活动的那几秒才更新顶点。
 */
export function createMeteors(rnd) {
  const group = new THREE.Group();

  const trailPositions = new Float32Array(SLOT_COUNT * 6);
  const trailColors = new Float32Array(SLOT_COUNT * 6);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
  trailGeo.setDrawRange(0, SLOT_COUNT * 2);
  const trail = new THREE.LineSegments(
    trailGeo,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  trail.frustumCulled = false;
  trail.renderOrder = 2;

  const headPositions = new Float32Array(SLOT_COUNT * 3);
  const headColors = new Float32Array(SLOT_COUNT * 3);
  const headGeo = new THREE.BufferGeometry();
  headGeo.setAttribute('position', new THREE.BufferAttribute(headPositions, 3));
  headGeo.setAttribute('color', new THREE.BufferAttribute(headColors, 3));
  headGeo.setDrawRange(0, SLOT_COUNT);
  const heads = new THREE.Points(
    headGeo,
    new THREE.PointsMaterial({
      size: 2,
      sizeAttenuation: false,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  heads.frustumCulled = false;
  heads.renderOrder = 3;

  group.add(trail, heads);
  group.visible = false;

  const meteors = Array.from({ length: SLOT_COUNT }, () => ({
    active: false,
    born: 0,
    life: 1,
    trailLength: 1,
    start: new THREE.Vector3(),
    dir: new THREE.Vector3(),
    length: 1,
    brightness: 1,
  }));

  const tmp = new THREE.Vector3();

  let nextAt = 3 + rnd() * 2.5;
  let wasNight = false;

  function spawn(t, camera) {
    const slot = meteors.find(m => !m.active);
    if (!slot || !camera) return;

    const fromRight = rnd() < 0.5;
    const x = 0.16 + rnd() * 0.16;
    skyPoint(camera, fromRight ? 1 - x : x, 0.92 + rnd() * 0.07, slot.start);
    skyPoint(camera, fromRight ? -0.34 : 1.34, 0.16 + rnd() * 0.20, tmp);
    slot.dir.subVectors(tmp, slot.start);
    slot.length = slot.dir.length();
    slot.dir.normalize();
    slot.active = true;
    slot.born = t;
    slot.life = 1.4 + rnd() * 0.3;
    slot.trailLength = slot.length * (0.15 + rnd() * 0.05);
    slot.brightness = 0.75 + rnd() * 0.35;
  }

  function clear() {
    for (const m of meteors) m.active = false;
    trailPositions.fill(0);
    trailColors.fill(0);
    headPositions.fill(0);
    headColors.fill(0);
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.color.needsUpdate = true;
    headGeo.attributes.position.needsUpdate = true;
    headGeo.attributes.color.needsUpdate = true;
    group.visible = false;
  }

  function update(t, night = 0, camera) {
    const nightAmount = THREE.MathUtils.smoothstep(night, 0.5, 0.92);
    const isNight = nightAmount > 0.08;

    if (!isNight) {
      if (wasNight) {
        nextAt = t + 2.5 + rnd() * 2.5;
        clear();
      }
      wasNight = false;
      return;
    }

    if (!wasNight) {
      wasNight = true;
      nextAt = Math.max(nextAt, t + 2.5 + rnd() * 2.5);
    } else if (t >= nextAt) {
      spawn(t, camera);
      // 偶尔来一颗，间隔比普通流星短一点，像小小的流星群
      nextAt = t + (rnd() < 0.28 ? 4.5 + rnd() * 4 : 11 + rnd() * 12);
    }

    let activeCount = 0;
    let dirty = false;

    for (let i = 0; i < meteors.length; i++) {
      const m = meteors[i];
      if (!m.active) continue;

      const ti = i * 6;
      const hi = i * 3;
      const p = (t - m.born) / m.life;
      if (p >= 1) {
        m.active = false;
        trailPositions.fill(0, ti, ti + 6);
        trailColors.fill(0, ti, ti + 6);
        headPositions.fill(0, hi, hi + 3);
        headColors.fill(0, hi, hi + 3);
        dirty = true;
        continue;
      }
      activeCount++;

      // 头亮尾暗；入场很快，消失前慢慢淡出
      const fade =
        THREE.MathUtils.smoothstep(p, 0, 0.1) *
        (1 - THREE.MathUtils.smoothstep(p, 0.88, 1));
      const alpha = fade * nightAmount * m.brightness;

      const travel = m.length * p;
      tmp.copy(m.start).addScaledVector(m.dir, travel);
      const hx = tmp.x;
      const hy = tmp.y;
      const hz = tmp.z;
      const tailBack = Math.min(travel, m.trailLength);

      trailPositions[ti] = hx - m.dir.x * tailBack;
      trailPositions[ti + 1] = hy - m.dir.y * tailBack;
      trailPositions[ti + 2] = hz - m.dir.z * tailBack;
      trailPositions[ti + 3] = hx;
      trailPositions[ti + 4] = hy;
      trailPositions[ti + 5] = hz;

      trailColors[ti] = TAIL_LIGHT.r * alpha;
      trailColors[ti + 1] = TAIL_LIGHT.g * alpha;
      trailColors[ti + 2] = TAIL_LIGHT.b * alpha;
      trailColors[ti + 3] = HEAD_LIGHT.r * alpha;
      trailColors[ti + 4] = HEAD_LIGHT.g * alpha;
      trailColors[ti + 5] = HEAD_LIGHT.b * alpha;

      headPositions[hi] = hx;
      headPositions[hi + 1] = hy;
      headPositions[hi + 2] = hz;
      headColors[hi] = HEAD_LIGHT.r * alpha * 0.75;
      headColors[hi + 1] = HEAD_LIGHT.g * alpha * 0.75;
      headColors[hi + 2] = HEAD_LIGHT.b * alpha * 0.75;
      dirty = true;
    }

    group.visible = activeCount > 0;
    if (!dirty) return;

    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.color.needsUpdate = true;
    headGeo.attributes.position.needsUpdate = true;
    headGeo.attributes.color.needsUpdate = true;
  }

  return { group, update };
}