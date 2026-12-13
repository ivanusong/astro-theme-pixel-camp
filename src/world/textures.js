import * as THREE from 'three';

let cachedWarmGlow = null;
let cachedSmoke = null;
let cachedVoxelGrain = null;
let cachedCanvasWeave = null;
let cachedWaterRipple = null;

function makePixelTexture(size, draw, { repeat = 1, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.generateMipmaps = false;
  return tex;
}

// 独立开关：体素微倒角棱边高光（随时改为 false 即可一键无损撤销）
export const ENABLE_VOXEL_BEVEL = true;

/** 细腻的体素微颗粒材质：叠加在顶点色上，给草地/岩石/木头增加手工质感且不发脏 */
export function voxelGrainTexture() {
  if (cachedVoxelGrain) return cachedVoxelGrain;
  cachedVoxelGrain = makePixelTexture(16, (ctx, s) => {
    let seed = 1337;
    const next = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        // 保持高明度（236~252），只给微弱的像素明暗起伏，不压暗原色
        let v = Math.floor(236 + next() * 16);
        if (ENABLE_VOXEL_BEVEL) {
          // 极其克制的 1px 微倒角：上/左边微提亮 +6，下/右边微压暗 -5，不形成网格感
          const isTopLeft = x === 0 || y === 0;
          const isBottomRight = x === s - 1 || y === s - 1;
          if (isTopLeft && !isBottomRight) v += 6;
          else if (isBottomRight && !isTopLeft) v -= 5;
        }
        v = Math.min(255, Math.max(220, v));
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  return cachedVoxelGrain;
}

/** 帆布经纬编织纹理：给帐篷和背包增加织物纤维质感 */
export function canvasWeaveTexture() {
  if (cachedCanvasWeave) return cachedCanvasWeave;
  cachedCanvasWeave = makePixelTexture(16, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const warp = (x + y) % 2 === 0 ? 6 : 0;
        const thread = x % 4 === 0 || y % 4 === 0 ? -8 : 0;
        const v = Math.min(255, Math.max(224, 244 + warp + thread));
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  return cachedCanvasWeave;
}

/** 像素水波纹凹凸贴图：用于池塘水面缓慢流动反光 */
export function waterRippleTexture() {
  if (cachedWaterRipple) return cachedWaterRipple;
  cachedWaterRipple = makePixelTexture(
    16,
    (ctx, s) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#b8b8b8';
      for (const [x, y, w] of [
        [2, 3, 5],
        [9, 7, 4],
        [4, 11, 6],
        [11, 14, 3],
        [1, 14, 3],
      ]) {
        ctx.fillRect(x, y, w, 1);
      }
      ctx.fillStyle = '#5c5c5c';
      for (const [x, y, w] of [
        [2, 4, 5],
        [9, 8, 4],
        [4, 12, 6],
      ]) {
        ctx.fillRect(x, y, w, 1);
      }
    },
    { repeat: 1.5, srgb: false },
  );
  return cachedWaterRipple;
}

/** 橙色柔光：火堆、马灯、串灯都能用 */
export function warmGlowTexture() {
  if (cachedWarmGlow) return cachedWarmGlow;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,179,96,0.9)');
  g.addColorStop(0.38, 'rgba(255,118,46,0.28)');
  g.addColorStop(1, 'rgba(255,100,32,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedWarmGlow = tex;
  return tex;
}

/** 白烟：火堆、热气和贴地薄雾共用 */
export function smokeTexture() {
  if (cachedSmoke) return cachedSmoke;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.5)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.2)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedSmoke = tex;
  return tex;
}