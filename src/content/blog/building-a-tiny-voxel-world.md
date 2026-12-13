---
title: Building a Tiny Voxel World
description: How a floating campsite is drawn from boxes, seeds and baked light.
pubDate: 2026-04-07
---

The home page is a diorama: four trees, a tent, a fire ring, a camper and a dog on a small island that floats above nothing in particular. You can drag it, zoom it, and open the tent.

Nothing here is a model file. The island is generated in the browser at load time from a seed, a few palette arrays and a few thousand lines of geometry code. That constraint shaped the rest: no exporter, no texture atlas, no asset that can go missing from a deploy.

Here is what is worth stealing.

## One mesh per subsystem

Everything starts with a box. `VoxelBuilder` has one primitive, `box(center, size, colors, opts)`, and it appends four vertices per visible face into flat arrays of positions, normals, UVs, colors and indices. `build(material)` turns those arrays into one `BufferGeometry`, assigns vertex colors, and clears the builder so it can be reused.

```js
const vox = new VoxelBuilder(rnd);

for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2 + 0.12;
  vox.box(
    [Math.cos(a) * 1, 0.11, Math.sin(a) * 1],
    [0.3, 0.22, 0.26],
    pick(ROCK),
    { rot: [0, -a, 0], jitter: 0.07 },
  );
}

const mesh = vox.build(material);
```

The island’s turf, dirt, rock, vines and path stones are one mesh. So are the tent canvas, the woodpile and the fire ring. On a phone, that is the difference between a scene that idles comfortably and one that heats the back of the device.

Colors are per-vertex, not per-material. A box can take one color, or `{ top, side, bottom }`, which is enough to put grass over dirt over rock:

```js
vox.box([0, 0, 0], [0.85, 0.55, 0.8], {
  top: pick(GRASS),
  side: pick(DIRT),
  bottom: pick(ROCK),
});
```

Because the palette lives in plain arrays, changing the mood of the island means editing five strings, not repainting textures.

## Randomness that behaves

The camp uses a deterministic generator, `mulberry32`. Each subsystem gets its own seed:

```js
const terrain = createTerrain(mulberry32(20251024));
const flora = createFlora(mulberry32(20251025));
const campfire = createCampfire(mulberry32(20251026));
```

Separate seeds mean you can reroll the trees without moving the pond, and compare the result against the previous build. A layout that changes every reload is impossible to art-direct, because you can never look at the same picture twice.

There is one subtle rule inside `box()`: it consumes a random number for tint even when the face mask removes every face. That keeps the sequence stable when you tweak geometry later. If you branch before consuming randomness, adding one hidden block will reshuffle everything after it.

## An outline that is not a circle

A circle makes an island look like a coin. The footprint here is a radius with three low-frequency harmonics added to it, so the coast gets capes and bays without a noise texture:

```js
export function inFootprint(x, z, inset = 0) {
  const r = Math.hypot(x, z);
  const a = Math.atan2(z, x);
  const wave =
    Math.sin(a * 2 + 0.4) * 0.42 +
    Math.cos(a * 3 - 0.85) * 0.54 +
    Math.sin(a * 5 + 1.1) * 0.24;
  const depthShift = inset > 0 ? Math.sin(a * 3 + inset * 0.55) * 0.25 : 0;
  const maxR = Math.max(1.2, 7.35 + wave + depthShift - inset);
  return r <= maxR;
}
```

The same function is called with a growing `inset` for each layer below the surface. That is what gives the island a tapered underside instead of vertical walls: every layer is a little narrower, and the phase shift makes the taper lean, like torn ground.

Height is equally boring on purpose. `surfaceAt(x, z)` snaps to cell centers, returns zero on the tent pad and the pond, and otherwise takes the maximum of four shallow mounds. Trees, tent, easel, backpack, camper and dog all sample that function. Nothing floats, because there is only one answer to where the ground is.

## Cut the faces you cannot see

A box can carry a six-bit face mask. A voxel island is mostly hidden surface; the faces between two adjacent blocks can be skipped at build time.

The terrain records solid cells in a `Set`, then tests each neighbor:

```js
let faces = 0;
if (!terrainSolid.has(`${b.gx + 1},${b.gy},${b.gz}`)) faces |= FACE_PX;
if (!terrainSolid.has(`${b.gx - 1},${b.gy},${b.gz}`)) faces |= FACE_NX;
if (!terrainSolid.has(`${b.gx},${b.gy + 1},${b.gz}`)) faces |= FACE_PY;
if (!terrainSolid.has(`${b.gx},${b.gy - 1},${b.gz}`)) faces |= FACE_NY;
if (!terrainSolid.has(`${b.gx},${b.gy},${b.gz + 1}`)) faces |= FACE_PZ;
if (!terrainSolid.has(`${b.gx},${b.gy},${b.gz - 1}`)) faces |= FACE_NZ;
```

The grid is sixteen columns on a side and roughly seven layers deep, so about a thousand blocks are considered. Most of their faces are underground and never become triangles.

A face mask is easier to debug than a custom meshing algorithm and fast enough for a scene this size. One warning: coplanar surfaces flicker. The fire's ash layers sit at deliberately different heights for exactly this reason. Do not stack two quads at the same depth and hope the depth buffer sorts it out.

## Light baked into the vertices

The island has a sun and a hemisphere light, but its soft shading is baked into vertex colors at build time.

For each top-face corner, the builder looks at the two edge neighbors and the diagonal neighbor one level up. That gives an occlusion count from zero to three, mapped onto a short curve:

```js
const AO_CURVE = [1.0, 0.89, 0.8, 0.72];
```

The vertex color is multiplied by that factor. The darkest corner keeps 72% of its brightness, just enough to make a tree foot or a stone sit on the grass. Side faces get a gentler version: lower vertices are multiplied by `sideBottomAo`.

This costs nothing at runtime. Each extra light, by contrast, costs a uniform, a shadow map or both, and on a small scene usually looks worse than a good contact shadow.

The one real shadow map is rendered once. The sun casts it, `shadowMap.autoUpdate` is `false`, and `needsUpdate` is flipped on for the first frame. A static diorama does not need to redraw shadows sixty times a second.

## Pixels, not image files

The scene ships no textures. It makes them: a sixteen-pixel canvas, nearest-neighbor filtering, no mipmaps.

```js
const tex = new THREE.CanvasTexture(canvas);
tex.colorSpace = THREE.SRGBColorSpace;
tex.magFilter = THREE.NearestFilter;
tex.minFilter = THREE.NearestFilter;
tex.generateMipmaps = false;
```

A grain texture adds faint per-pixel variation to grass and rock. A weave texture gives the tent and backpack a fabric feel. A ripple texture scrolls slowly across the pond. Keeping them small and unfiltered is what makes the scene read as pixel art rather than low-poly. The warm glow and smoke are the exception: soft 128-pixel radial gradients, because fire should not have hard edges.

The point is not "always use canvas textures". It is that a generated 16×16 tile is smaller and sharper than a PNG, and you can tune it by changing two numbers.

## Anchors before geometry

All the camp's positions live in one file. The fire is at the origin, the tent behind it, the seat to the left, the easel to the right.

```js
export const CAMP = {
  fire: { x: 0, z: 0 },
  tent: { x: 0, z: -3.6, yaw: 0 },
  seat: { x: -2.75, z: 0.75 },
  easel: { x: 2.05, z: -2.4 },
};

CAMP.easel.yaw = Math.atan2(
  CAMP.fire.x - CAMP.easel.x,
  CAMP.fire.z - CAMP.easel.z,
);
```

The easel always faces the fire, so moving it means editing `x` and `z`; the rotation follows. The camper and the dog use the same trick. This pays off every time the composition changes.

It also makes constraints visible. One comment records that the easel cannot move another twenty centimeters back, or its rear leg enters a step in the terrain. Another explains why there are exactly two stepping stones between the tent door and the fire ring: the gap is one meter, and a third stone would overlap both. Those notes are worth more than a tidy coordinate table, because they explain the numbers.

## A hotspot is not the mesh

The tent has a door flap, poles and guy lines. Asking a finger to hit it precisely is unkind, so each interactive object gets an invisible proxy: a sphere large enough to catch a careless tap.

```js
const proxy = new THREE.Mesh(
  new THREE.SphereGeometry(hotspot.hitRadius ?? 0.8, 12, 8),
  new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
);
proxy.position.copy(hotspot.hit ?? hotspot.anchor);
proxy.visible = false;
```

`colorWrite: false` keeps it out of the frame, and `visible: false` keeps the renderer from considering it. Raycasting still finds it, because `Raycaster` does not check the `visible` flag. Invisible to the renderer, present for the pointer: that is the whole trick.

The other half is what counts as an occluder. Only the terrain and the trees can block a pick. Grass, flowers, clouds, fog and smoke are excluded, and sprites opt out of raycasting entirely. Without that, the pointer flickers between a blade of grass and the tent behind it, and hovering feels broken even though every hit is technically correct.

When a hotspot is chosen, the camera keeps its viewing direction and only moves closer. You never lose your bearings, which is why the interaction feels calm rather than cinematic.

## Motion with two numbers

Every animated part exposes the same signature: `update(t, night)`. `t` is elapsed time, `night` is a value from zero to one. No per-module clocks, no shared state beyond those two numbers, which makes the day/night toggle a one-line change instead of a list of exceptions.

Grass is one instanced mesh of 260 blades, bent in the vertex shader by a gust function:

```glsl
float bend = position.y * position.y;
transformed.x += gust * 0.095 * bend;
transformed.z += gust * 0.05 * bend;
```

The squared height keeps the root planted and moves only the tip. Seven flame meshes collapse into one `InstancedMesh` and scale per frame. Birds, fireflies and meteors follow the same pattern: cheap transforms, no physics, no allocations in the loop.

## The frame budget is part of the design

A decorative background should not run at full speed while nobody touches it. The loop renders at 60fps for a moment after input and at 30fps when idle:

```js
const IDLE_FRAME_MS = 1000 / 30 - 2;
const ACTIVE_FRAME_MS = 1000 / 60 - 2;
```

It also stops entirely when the tab is hidden. Orbit damping is time-based, so the slower cadence is invisible during a drag and irrelevant when the camera is still. Measure the idle case first: it is the state the page spends most of its life in.

## If you build your own

- Seed each subsystem separately, and print the seed in development so a good layout can be reproduced.
- Bake ambient occlusion. It is the cheapest visual upgrade in a voxel scene.
- Keep positions in data and derive rotations instead of typing angles.
- Give the pointer a simpler target than the art.
- Add a debug mode that renders face masks in flat colors. Culling mistakes become obvious in a way shaded geometry never shows.
- Test at 320 pixels wide before adding another object. A composition that works on a laptop is often crowded on a phone.

The island is not large. That is the point. A handful of boxes, a stable seed and light baked into the vertices are enough to make a place worth dragging around for a minute.
