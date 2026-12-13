import * as THREE from 'three';

// 确定性随机：刷新页面，营地长得一模一样
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 与 BoxGeometry 顶点顺序、UV、朝向完全一致的 6 个面定义
// 面掩码：1:+X, 2:-X, 4:+Y, 8:-Y, 16:+Z, 32:-Z
export const FACE_PX = 1;
export const FACE_NX = 2;
export const FACE_PY = 4;
export const FACE_NY = 8;
export const FACE_PZ = 16;
export const FACE_NZ = 32;
export const FACE_ALL = 63;

const FACE_DEFS = [
  {
    bit: FACE_PX,
    normal: [1, 0, 0],
    verts: [
      [0.5, 0.5, 0.5],
      [0.5, 0.5, -0.5],
      [0.5, -0.5, 0.5],
      [0.5, -0.5, -0.5],
    ],
  },
  {
    bit: FACE_NX,
    normal: [-1, 0, 0],
    verts: [
      [-0.5, 0.5, -0.5],
      [-0.5, 0.5, 0.5],
      [-0.5, -0.5, -0.5],
      [-0.5, -0.5, 0.5],
    ],
  },
  {
    bit: FACE_PY,
    normal: [0, 1, 0],
    verts: [
      [-0.5, 0.5, -0.5],
      [0.5, 0.5, -0.5],
      [-0.5, 0.5, 0.5],
      [0.5, 0.5, 0.5],
    ],
  },
  {
    bit: FACE_NY,
    normal: [0, -1, 0],
    verts: [
      [-0.5, -0.5, 0.5],
      [0.5, -0.5, 0.5],
      [-0.5, -0.5, -0.5],
      [0.5, -0.5, -0.5],
    ],
  },
  {
    bit: FACE_PZ,
    normal: [0, 0, 1],
    verts: [
      [-0.5, 0.5, 0.5],
      [0.5, 0.5, 0.5],
      [-0.5, -0.5, 0.5],
      [0.5, -0.5, 0.5],
    ],
  },
  {
    bit: FACE_NZ,
    normal: [0, 0, -1],
    verts: [
      [0.5, 0.5, -0.5],
      [-0.5, 0.5, -0.5],
      [0.5, -0.5, -0.5],
      [-0.5, -0.5, -0.5],
    ],
  },
];
const FACE_UVS = [0, 1, 1, 1, 0, 0, 1, 0];

const _color = new THREE.Color();
const _euler = new THREE.Euler();
const _vec = new THREE.Vector3();
const _norm = new THREE.Vector3();

/**
 * 收集方块，直接写入平面缓冲并在 build() 合成单个几何体（vertex color 上色），整个静态场景 1 个 draw call。
 * 支持 opts.faces 6 位面掩码做隐藏面剔除，避免生成被相邻体素完全遮挡的内部面。
 */
export class VoxelBuilder {
  constructor(rnd = Math.random) {
    this.rnd = rnd;
    this.positions = [];
    this.normals = [];
    this.uvs = [];
    this.colors = [];
    this.indices = [];
    this.vertexCount = 0;
  }

  /**
   * @param {number[]} center 方块中心
   * @param {number[]} size   方块尺寸
   * @param {string|{all?:string,top?:string,side?:string,bottom?:string}} colors
   * @param {{rot?:number[], jitter?:number, faces?:number, topAo?:number[], sideBottomAo?:number}} opts
   */
  box(center, size, colors, opts = {}) {
    const jitter = opts.jitter ?? 0;
    // 即使所有面都被剔除，仍保持相同的 rnd() 消耗顺序以确保确定性外观
    const tint = 1 + (this.rnd() * 2 - 1) * jitter;
    const faceMask = opts.faces ?? FACE_ALL;
    if (faceMask === 0) return;

    const spec = typeof colors === 'string' ? { all: colors } : colors;
    const sides = [
      spec.side ?? spec.all ?? '#ffffff',
      spec.side ?? spec.all ?? '#ffffff',
      spec.top ?? spec.side ?? spec.all ?? '#ffffff',
      spec.bottom ?? spec.side ?? spec.all ?? '#ffffff',
      spec.side ?? spec.all ?? '#ffffff',
      spec.side ?? spec.all ?? '#ffffff',
    ];

    const [cx, cy, cz] = center;
    const [sx, sy, sz] = size;
    const rot = opts.rot;
    if (rot) _euler.set(rot[0], rot[1], rot[2]);

    const topAo = opts.topAo; // 顶面 4 个顶点的 AO 系数 [(-x,-z), (+x,-z), (-x,+z), (+x,+z)]
    const sideBottomAo = opts.sideBottomAo ?? 1; // 侧面底部轻压暗（增强接地体积感）

    const { positions, normals, uvs, colors: colArr, indices } = this;

    for (let face = 0; face < 6; face++) {
      const def = FACE_DEFS[face];
      if ((faceMask & def.bit) === 0) continue;

      _color.set(sides[face]).multiplyScalar(tint);
      let nx = def.normal[0];
      let ny = def.normal[1];
      let nz = def.normal[2];
      if (rot) {
        _norm.set(nx, ny, nz).applyEuler(_euler);
        nx = _norm.x;
        ny = _norm.y;
        nz = _norm.z;
      }

      const base = this.vertexCount;
      for (let v = 0; v < 4; v++) {
        const pt = def.verts[v];
        if (rot) {
          _vec.set(pt[0] * sx, pt[1] * sy, pt[2] * sz).applyEuler(_euler);
          positions.push(_vec.x + cx, _vec.y + cy, _vec.z + cz);
        } else {
          positions.push(pt[0] * sx + cx, pt[1] * sy + cy, pt[2] * sz + cz);
        }
        normals.push(nx, ny, nz);
        uvs.push(FACE_UVS[v * 2], FACE_UVS[v * 2 + 1]);

        let shade = 1;
        if (face === 2 && topAo) {
          shade = topAo[v];
        } else if (face !== 2 && face !== 3 && sideBottomAo < 1 && v >= 2) {
          // 侧面顶点 0,1 在上方，2,3 在下方
          shade = sideBottomAo;
        }
        colArr.push(_color.r * shade, _color.g * shade, _color.b * shade);
      }

      indices.push(base, base + 2, base + 1, base + 2, base + 3, base + 1);
      this.vertexCount += 4;
    }
  }

  build(material, { castShadow = true, receiveShadow = true } = {}) {
    if (!this.vertexCount) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geo.setIndex(this.indices);

    this.positions.length = 0;
    this.normals.length = 0;
    this.uvs.length = 0;
    this.colors.length = 0;
    this.indices.length = 0;
    this.vertexCount = 0;

    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    return mesh;
  }
}