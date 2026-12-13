import * as THREE from 'three';
import { mulberry32, VoxelBuilder } from '../voxel.js';
import { canvasWeaveTexture } from '../world/textures.js';
import { box } from './kit.js';

/**
 * Camper seated on the log.
 * fireLocal 是火堆在人物本地坐标里的位置：local +z 已经朝向火堆，
 * 所以只要把烤鱼悬在 z≈距离-0.3 的地方，人物怎么挪都不会指空。
 */
export function createPerson({ fireLocal = new THREE.Vector3(0, 1.15, 2.52) } = {}) {
  const rnd = mulberry32(20251108);
  const group = new THREE.Group();
  const P = {
    skin: '#f0c49e',
    skinDark: '#dcae86',
    blush: '#e8a282',
    hair: '#463127',
    hairLight: '#5a4033',
    shirt: '#e2653c',
    shirtDark: '#c8512e',
    collar: '#f2e6d0',
    vest: '#4a5a44',
    vestDark: '#394635',
    vestPocket: '#56684f',
    brass: '#c9a24a',
    pants: '#41506e',
    pantsCuff: '#34415b',
    sock: '#e5d8c0',
    shoe: '#3a2e28',
    shoeTrim: '#5a473c',
    lace: '#d6c4a8',
    eye: '#26222b',
    stick: '#7a5634',
  };

  // 与帐篷、背包同精度的织物微颗粒材质；皮肤与五官用干净哑光材质
  const clothMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: canvasWeaveTexture(),
    roughness: 0.94,
    metalness: 0,
    flatShading: true,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0,
    flatShading: true,
  });

  /* --------------------------- 下半身（裤子 / 卷边 / 袜子 / 徒步靴） --------------------------- */
  const lowerVox = new VoxelBuilder(rnd);
  lowerVox.box([0, 0.584, 0.02], [0.48, 0.25, 0.44], P.pants, { jitter: 0.025, sideBottomAo: 0.92 });
  // 腰带与小黄铜扣
  lowerVox.box([0, 0.7, 0.01], [0.5, 0.055, 0.41], P.shoe);
  lowerVox.box([0, 0.7, 0.22], [0.08, 0.058, 0.024], P.brass);

  for (const sx of [-1, 1]) {
    const z = 0.55 + sx * 0.035;
    const lx = sx * 0.138;
    // 大腿 + 小腿
    lowerVox.box([lx, 0.57, z / 2], [0.2, 0.19, z], P.pants, { jitter: 0.025 });
    lowerVox.box([lx, 0.39, z], [0.18, 0.34, 0.18], P.pants, { jitter: 0.025, sideBottomAo: 0.93 });
    // 卷起的裤脚边 + 露出一小截厚袜子
    lowerVox.box([lx, 0.2, z], [0.196, 0.05, 0.196], P.pantsCuff);
    lowerVox.box([lx, 0.145, z], [0.155, 0.06, 0.155], P.sock);
    // 徒步靴：鞋底、鞋身、鞋头、鞋舌与两道鞋带
    lowerVox.box([lx, 0.016, z + 0.072], [0.215, 0.032, 0.34], P.shoeTrim);
    lowerVox.box([lx, 0.076, z + 0.072], [0.205, 0.088, 0.325], P.shoe, { jitter: 0.02 });
    lowerVox.box([lx, 0.068, z + 0.19], [0.19, 0.068, 0.11], P.shoeTrim);
    lowerVox.box([lx, 0.124, z + 0.075], [0.11, 0.026, 0.11], P.shoeTrim);
    lowerVox.box([lx, 0.126, z + 0.125], [0.115, 0.016, 0.022], P.lace);
    lowerVox.box([lx, 0.118, z + 0.165], [0.115, 0.016, 0.022], P.lace);
  }
  group.add(lowerVox.build(clothMat));

  /* --------------------------- 上身（橙色打底 + 敞开橄榄绿露营马甲） --------------------------- */
  const torso = new THREE.Group();
  torso.position.set(0, 0.71, 0);
  torso.rotation.x = 0.12;
  group.add(torso);

  const torsoVox = new VoxelBuilder(rnd);
  // 橙色内搭长袖与衣摆
  torsoVox.box([0, 0.265, -0.01], [0.54, 0.55, 0.36], P.shirt, { jitter: 0.025, sideBottomAo: 0.94 });
  torsoVox.box([0, 0.025, -0.01], [0.56, 0.09, 0.38], P.shirtDark);
  // 领口露出一圈米白圆领边
  torsoVox.box([0, 0.545, 0.01], [0.28, 0.055, 0.26], P.collar);

  // 露营机能马甲：背片 + 两侧 + 敞开的左右前襟（中间留出暖橙内搭）
  torsoVox.box([0, 0.28, -0.185], [0.58, 0.51, 0.06], P.vest, { jitter: 0.03, sideBottomAo: 0.92 });
  torsoVox.box([0, 0.555, -0.14], [0.42, 0.07, 0.07], P.vestDark); // 马甲后立领
  for (const sx of [-1, 1]) {
    torsoVox.box([sx * 0.28, 0.28, -0.01], [0.04, 0.51, 0.37], P.vest, { jitter: 0.025 });
    torsoVox.box([sx * 0.185, 0.28, 0.178], [0.21, 0.51, 0.055], P.vest, { jitter: 0.03, sideBottomAo: 0.92 });
    torsoVox.box([sx * 0.18, 0.55, -0.01], [0.07, 0.06, 0.26], P.vestDark); // 领口侧边
    torsoVox.box([sx * 0.082, 0.275, 0.204], [0.024, 0.49, 0.018], P.vestDark); // 门襟拉链边
    // 胸前立体口袋 + 袋盖 + 小黄铜暗扣
    torsoVox.box([sx * 0.185, 0.37, 0.212], [0.135, 0.12, 0.03], P.vestPocket);
    torsoVox.box([sx * 0.185, 0.425, 0.218], [0.14, 0.032, 0.034], P.vestDark);
    torsoVox.box([sx * 0.185, 0.415, 0.236], [0.02, 0.02, 0.012], P.brass);
    // 下摆工装口袋
    torsoVox.box([sx * 0.188, 0.16, 0.212], [0.145, 0.13, 0.03], P.vestPocket);
    torsoVox.box([sx * 0.188, 0.222, 0.218], [0.15, 0.026, 0.032], P.vestDark);
  }
  torsoVox.box([0.082, 0.12, 0.214], [0.024, 0.034, 0.018], P.brass); // 拉链头
  torso.add(torsoVox.build(clothMat));

  /* --------------------------- 头部（耳朵 / 层次发型 / 眉毛 / 微腮红） --------------------------- */
  const head = new THREE.Group();
  head.position.set(0, 0.57, 0.01);
  torso.add(head);

  const headVox = new VoxelBuilder(rnd);
  // 脖子 + 头部主体
  headVox.box([0, 0.01, 0], [0.2, 0.1, 0.2], P.skinDark);
  headVox.box([0, 0.26, 0], [0.5, 0.48, 0.48], { all: P.skin, bottom: P.skinDark });
  // 耳朵与耳窝暗色
  for (const sx of [-1, 1]) {
    headVox.box([sx * 0.265, 0.24, -0.01], [0.055, 0.11, 0.085], P.skin);
    headVox.box([sx * 0.285, 0.24, 0.005], [0.025, 0.055, 0.04], P.skinDark);
  }
  // 层次发型：头顶 + 顶部微阶梯 + 后脑 + 颈后收窄 + 两侧鬓角 + 不对称刘海 + 一缕小翘发
  headVox.box([0, 0.505, -0.01], [0.54, 0.13, 0.53], P.hair, { jitter: 0.025 });
  headVox.box([0, 0.57, -0.03], [0.44, 0.05, 0.44], P.hairLight);
  headVox.box([0, 0.34, -0.245], [0.54, 0.3, 0.09], P.hair, { jitter: 0.025 });
  headVox.box([0, 0.16, -0.235], [0.42, 0.09, 0.07], P.hair);
  for (const sx of [-1, 1]) {
    headVox.box([sx * 0.26, 0.39, -0.04], [0.06, 0.16, 0.42], P.hair);
    headVox.box([sx * 0.255, 0.28, 0.12], [0.05, 0.12, 0.09], P.hair);
  }
  headVox.box([0, 0.465, 0.242], [0.52, 0.1, 0.065], P.hair);
  headVox.box([-0.14, 0.405, 0.248], [0.14, 0.07, 0.055], P.hair);
  headVox.box([0.03, 0.415, 0.252], [0.09, 0.075, 0.055], P.hairLight);
  headVox.box([0.18, 0.405, 0.248], [0.11, 0.065, 0.055], P.hair);
  headVox.box([0.08, 0.605, 0.04], [0.075, 0.055, 0.065], P.hairLight, { rot: [0.1, 0.2, -0.22] });
  // 眉毛、微腮红、鼻子、微笑嘴
  for (const sx of [-1, 1]) {
    headVox.box([sx * 0.125, 0.33, 0.246], [0.095, 0.026, 0.024], P.hair);
    headVox.box([sx * 0.175, 0.185, 0.243], [0.065, 0.038, 0.016], P.blush);
  }
  headVox.box([0, 0.185, 0.258], [0.065, 0.058, 0.055], P.skinDark);
  headVox.box([0, 0.12, 0.246], [0.09, 0.024, 0.02], P.eye);
  head.add(headVox.build(skinMat));

  // 双眼保留独立节点以便自然眨眼
  const eyes = [];
  for (const sx of [-1, 1]) {
    eyes.push(box(head, [0.064, 0.076, 0.026], [sx * 0.125, 0.255, 0.248], P.eye));
  }

  /* --------------------------- 双臂（袖口 + 带拇指的像素手） --------------------------- */
  function arm(side, shoulderAngle, elbowAngle) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.32, 0.47, 0.01);
    shoulder.rotation.x = shoulderAngle;
    torso.add(shoulder);

    const upperVox = new VoxelBuilder(rnd);
    upperVox.box([0, -0.15, 0], [0.165, 0.36, 0.165], P.shirt, { jitter: 0.02 });
    shoulder.add(upperVox.build(clothMat));

    const elbow = new THREE.Group();
    elbow.position.y = -0.33;
    elbow.rotation.set(elbowAngle, 0, side * -0.18);
    shoulder.add(elbow);

    const foreVox = new VoxelBuilder(rnd);
    foreVox.box([0, -0.12, 0], [0.15, 0.29, 0.15], P.shirt, { jitter: 0.02 });
    foreVox.box([0, -0.255, 0], [0.162, 0.06, 0.162], P.shirtDark);
    elbow.add(foreVox.build(clothMat));

    const handVox = new VoxelBuilder(rnd);
    handVox.box([0, 0, 0], [0.14, 0.125, 0.135], P.skin);
    handVox.box([-side * 0.072, 0.015, 0.032], [0.042, 0.06, 0.065], P.skinDark); // 大拇指
    const hand = handVox.build(skinMat);
    hand.position.set(0, -0.335, 0);
    elbow.add(hand);

    return { shoulder, hand };
  }

  const leftArm = arm(-1, -0.46, -1.13);
  const rightArm = arm(1, -0.41, -0.72);
  const grip = leftArm.hand;

  // 手随上身移动，枝尖悬在近侧火苗斜上方。
  const stickLength = 2.06;
  const stick = new THREE.Group();
  const fishStick = new VoxelBuilder(rnd);
  fishStick.box([0, 0, stickLength / 2], [0.043, 0.043, stickLength], P.stick);
  const fz = stickLength - 0.06;
  fishStick.box([0, 0, fz], [0.13, 0.17, 0.25], { side: '#dbaa64', top: '#897247', bottom: '#f2d599' });
  fishStick.box([0, 0, fz + 0.16], [0.12, 0.13, 0.11], '#c6985f');
  fishStick.box([0, 0, fz - 0.15], [0.08, 0.08, 0.09], '#ba8a50');
  for (const side of [-1, 1]) {
    fishStick.box([0, side * 0.035, fz - 0.21], [0.055, 0.065, 0.12], '#aa6948', { rot: [side * 0.48, 0, 0] });
    fishStick.box([side * 0.061, 0.026, fz + 0.175], [0.012, 0.029, 0.029], '#302d29');
  }
  fishStick.box([0, 0.092, fz - 0.015], [0.04, 0.07, 0.09], '#976344', { rot: [0.32, 0, 0] });
  stick.add(fishStick.build(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, flatShading: true })));
  group.add(stick);

  const stickDirection = new THREE.Vector3();
  const fireTarget = new THREE.Vector3();
  const forward = new THREE.Vector3(0, 0, 1);

  function update(t) {
    const breath = Math.sin(t * 1.7);
    torso.rotation.x = 0.12 + breath * 0.021;
    // 右手自然搭在膝侧，随呼吸轻幅起伏
    rightArm.shoulder.rotation.x = -0.41 + Math.sin(t * 1.7 - 0.45) * 0.024;

    // 每隔 ~13 秒轻柔转头望一眼右侧的小狗，再收回目光看烤鱼
    const glanceCycle = (t + 4.5) % 13;
    const glance =
      glanceCycle < 2.8
        ? THREE.MathUtils.smoothstep(glanceCycle, 0, 0.65) *
          (1 - THREE.MathUtils.smoothstep(glanceCycle, 2.05, 2.8))
        : 0;
    head.rotation.y = Math.sin(t * 0.62) * 0.07 - glance * 0.34;
    head.rotation.x = 0.12 + Math.sin(t * 0.9) * 0.04 - glance * 0.05;
    head.rotation.z = -glance * 0.04;

    // 每 4.6 秒自然眨一次眼（0.14 秒一闭一睁）
    const blinkCycle = (t + 1.3) % 4.6;
    const blink = blinkCycle < 0.14 ? 1 - Math.sin((blinkCycle / 0.14) * Math.PI) * 0.88 : 1;
    for (const eye of eyes) eye.scale.y = blink;

    grip.getWorldPosition(stick.position);
    group.worldToLocal(stick.position);
    fireTarget.set(Math.sin(t * 0.7) * 0.07, fireLocal.y + Math.sin(t * 1.1) * 0.04, fireLocal.z);
    stickDirection.subVectors(fireTarget, stick.position).normalize();
    stick.quaternion.setFromUnitVectors(forward, stickDirection);
    stick.rotateZ(Math.sin(t * 0.65) * 0.24);
  }

  update(0);
  return { group, update };
}