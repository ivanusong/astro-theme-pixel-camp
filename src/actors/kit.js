import * as THREE from 'three';

const MATS = new Map();

/** 演员共用的小工具：同色材质复用，方块默认投影/接收阴影。 */
export function mat(color, extra) {
  const key = color + (extra ? JSON.stringify(extra) : '');
  let m = MATS.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.9,
      metalness: 0,
      flatShading: true,
      ...(extra || {}),
    });
    MATS.set(key, m);
  }
  return m;
}

export function box(parent, size, pos, color, opts = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), mat(color, opts.mat));
  mesh.position.set(pos[0], pos[1], pos[2]);
  if (opts.rot) mesh.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}