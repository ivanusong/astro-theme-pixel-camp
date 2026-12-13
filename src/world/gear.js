import * as THREE from 'three';
import { VoxelBuilder } from '../voxel.js';
import { CAMP } from './layout.js';
import { surfaceAt } from './terrain.js';
import { canvasWeaveTexture } from './textures.js';

const OLIVE = '#4a6a66';
const OLIVE_LIGHT = '#628780';
const OLIVE_DARK = '#31443f';
const LEATHER = '#8a5a35';
const BRASS = '#c9a24a';
const BOTTLE = '#9aa4a0';

/** 座位左端外侧的背包，单独作为 cases 模型；点开看案例。 */
export function createGear(rnd) {
  const group = new THREE.Group();
  const baseY = surfaceAt(CAMP.gear.x, CAMP.gear.z);
  group.position.set(CAMP.gear.x, baseY, CAMP.gear.z);
  group.rotation.y = CAMP.gear.yaw;

  const vox = new VoxelBuilder(rnd);

  vox.box([0, 0.40, 0], [0.66, 0.74, 0.36], OLIVE, { jitter: 0.03, sideBottomAo: 0.9 });
  vox.box([0, 0.09, 0.002], [0.68, 0.12, 0.38], OLIVE_DARK, { jitter: 0.02 });

  vox.box([0, 0.83, 0.005], [0.72, 0.18, 0.42], OLIVE_DARK, { jitter: 0.025 });

  vox.box([0, 0.33, 0.215], [0.46, 0.3, 0.12], OLIVE_LIGHT, {
    jitter: 0.03,
    sideBottomAo: 0.88,
  });
  vox.box([0, 0.42, 0.282], [0.07, 0.17, 0.02], LEATHER);
  vox.box([0, 0.35, 0.29], [0.055, 0.055, 0.015], BRASS);

  for (const sx of [-1, 1]) {
    vox.box([sx * 0.345, 0.32, 0], [0.075, 0.28, 0.28], OLIVE_LIGHT, {
      jitter: 0.03,
      sideBottomAo: 0.88,
    });
    vox.box([sx * 0.345, 0.445, 0], [0.08, 0.04, 0.29], LEATHER);
    // 上下端缝在包背，中段外拱，侧面能看到肩带与包身之间的空隙。
    for (const y of [0.20, 0.69]) {
      vox.box([sx * 0.145, y, -0.215], [0.075, 0.06, 0.10], LEATHER);
    }
    vox.box([sx * 0.145, 0.445, -0.26], [0.075, 0.50, 0.04], LEATHER);
  }

  vox.box([0.375, 0.4, 0.06], [0.075, 0.22, 0.09], BOTTLE);
  vox.box([0.375, 0.522, 0.06], [0.055, 0.045, 0.055], BRASS);

  for (const x of [-0.11, 0.11]) {
    vox.box([x, 0.97, 0], [0.045, 0.12, 0.06], LEATHER);
  }
  vox.box([0, 1.04, 0], [0.265, 0.045, 0.06], LEATHER);

  const mesh = vox.build(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: canvasWeaveTexture(),
      roughness: 0.92,
      metalness: 0,
      flatShading: true,
    }),
  );

  mesh.geometry.computeBoundingBox();
  const bounds = mesh.geometry.boundingBox;
  mesh.position.y = -bounds.min.y;
  group.add(mesh);
  const topY = baseY + bounds.max.y - bounds.min.y;

  return {
    group,
    hotspot: {
      id: 'cases',
      object: group,
      anchor: new THREE.Vector3(CAMP.gear.x, topY + 0.28, CAMP.gear.z),
      focus: new THREE.Vector3(CAMP.gear.x, baseY + 0.55, CAMP.gear.z),
      hit: new THREE.Vector3(CAMP.gear.x, baseY + 0.52, CAMP.gear.z),
      hitRadius: 0.66,
      ground: new THREE.Vector3(CAMP.gear.x, baseY, CAMP.gear.z),
      ringRadius: 0.53,
      focusDistance: 8.5,
      focusView: new THREE.Vector3(0.58, 0.38, 0.72),
    },
  };
}