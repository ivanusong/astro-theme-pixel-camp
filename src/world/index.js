import * as THREE from 'three';
import { mulberry32 } from '../voxel.js';
import { createDog } from '../actors/dog.js';
import { createPerson } from '../actors/person.js';
import { createAmbience } from './ambience.js';
import { createCampfire } from './campfire.js';
import { createEasel } from './easel.js';
import { createFlora } from './flora.js';
import { createGear } from './gear.js';
import { CAMP, dogYaw, faceYaw, fireFromSeat } from './layout.js';
import { createTent } from './tent.js';
import { createTerrain, surfaceAt } from './terrain.js';

/**
 * 把各个零件拼成一个营地。
 * 每个可交互物件自己带 hotspot；这里只负责汇总，交互层只认 id。
 */
export function createWorld() {
  const group = new THREE.Group();

  const terrain = createTerrain(mulberry32(20251024));
  const flora = createFlora(mulberry32(20251025));
  const campfire = createCampfire(mulberry32(20251026));
  const tent = createTent(mulberry32(20251027));
  const ambience = createAmbience(mulberry32(20251029));
  const easel = createEasel(mulberry32(20251030));
  const gear = createGear(mulberry32(20251031));

  group.add(
    terrain.group,
    flora.group,
    campfire.group,
    tent.group,
    ambience.group,
    easel.group,
    gear.group,
  );

  const person = createPerson({
    // 火堆在人物本地坐标里的位置：local +z 朝向火，z 稍微收一点，烤鱼才在火苗上
    fireLocal: new THREE.Vector3(0, 1.15, fireFromSeat - 0.33),
  });
  const seatY = surfaceAt(CAMP.seat.x, CAMP.seat.z);
  person.group.position.set(CAMP.seat.x, seatY, CAMP.seat.z);
  person.group.rotation.y = faceYaw;
  person.group.updateMatrixWorld(true);
  person.update(0);
  group.add(person.group);

  const dog = createDog();
  const dogY = surfaceAt(CAMP.dog.x, CAMP.dog.z);
  dog.group.position.set(CAMP.dog.x, dogY, CAMP.dog.z);
  dog.group.rotation.y = dogYaw;
  group.add(dog.group);

  const personHotspot = {
    id: 'person',
    object: person.group,
    anchor: new THREE.Vector3(CAMP.seat.x, seatY + 2.18, CAMP.seat.z),
    focus: new THREE.Vector3(CAMP.seat.x, seatY + 0.82, CAMP.seat.z),
    hit: new THREE.Vector3(CAMP.seat.x, seatY + 0.82, CAMP.seat.z),
    hitRadius: 0.82,
    ground: new THREE.Vector3(CAMP.seat.x, seatY, CAMP.seat.z),
    ringRadius: 0.66,
    focusDistance: 9.5,
    focusView: new THREE.Vector3(0.74, 0.36, 0.56),
  };

  const dogHotspot = {
    id: 'dog',
    object: dog.group,
    anchor: new THREE.Vector3(CAMP.dog.x, dogY + 1.76, CAMP.dog.z),
    focus: new THREE.Vector3(CAMP.dog.x, dogY + 0.62, CAMP.dog.z),
    hit: new THREE.Vector3(CAMP.dog.x, dogY + 0.62, CAMP.dog.z),
    hitRadius: 0.68,
    ground: new THREE.Vector3(CAMP.dog.x, dogY, CAMP.dog.z),
    ringRadius: 0.56,
    focusDistance: 7.8,
    focusView: new THREE.Vector3(-0.9, 0.28, 0.34),
  };

  const parts = [terrain, flora, campfire, tent, ambience, easel, gear, person, dog];

  function update(t, night = 0, camera) {
    for (const part of parts) part.update?.(t, night, camera);
  }

  return {
    group,
    update,
    journal: tent.journal,
    hotspots: [campfire.hotspot, tent.hotspot, easel.hotspot, gear.hotspot, personHotspot, dogHotspot],
    // 只让地形和树挡住拾取；草、花、云、雾不参与遮挡，避免悬停抖动
    occluders: [...terrain.occluders, ...flora.occluders],
  };
}