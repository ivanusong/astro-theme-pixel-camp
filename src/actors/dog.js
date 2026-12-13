import * as THREE from 'three';
import { mulberry32, VoxelBuilder } from '../voxel.js';
import { voxelGrainTexture } from '../world/textures.js';

/** 站着望火的赤柴（白橙拼接、圆润短吻、小三角立耳、豆豆眉、卷尾、偶尔好奇歪头）。 */
export function createDog() {
  const rnd = mulberry32(20251109);
  const group = new THREE.Group();
  const inner = new THREE.Group();
  inner.scale.setScalar(0.95);
  group.add(inner);

  const C = {
    fur: '#e69f4c',      // 柔和明亮的柴犬暖橘
    furLight: '#f0b365', // 浅橘过渡高光
    furShade: '#d48a3b', // 局部阴影暖橘（不用偏红棕，避免像狐狸）
    cream: '#fcf6ea',    // 明亮奶油白（大面积白橙拼接：腮帮、胸腹、四肢下半、豆豆眉）
    creamDim: '#ece0ca', // 奶油白暗面
    earIn: '#f7e6cf',    // 耳内浅奶油绒毛
    dark: '#27222a',     // 眼珠与嘴线
    eyeShine: '#ffffff', // 眼神高光点
    nose: '#1b181e',     // 湿润黑鼻头
    collar: '#d9483b',   // 经典红项圈
    collarDark: '#a83228',
    gold: '#e3bc68',     // 金色小狗牌
    tongue: '#e47d78',   // 哈气小粉舌
  };

  const furMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: voxelGrainTexture(),
    roughness: 0.94,
    metalness: 0,
    flatShading: true,
  });
  const detailMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0,
    flatShading: true,
  });
  // 鼻头与狗牌带一点微弱光泽
  const noseMat = new THREE.MeshStandardMaterial({
    color: C.nose,
    roughness: 0.28,
    metalness: 0.08,
    flatShading: true,
  });
  const tagMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.55,
    flatShading: true,
  });

  /* --------------------------- 四肢（上橘下白拼接 + 圆润白爪） --------------------------- */
  const legsVox = new VoxelBuilder(rnd);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x = sx * 0.184;
      const z = sz * 0.41 + sx * 0.03;
      // 大腿上段暖橘，内侧与小腿下半全部拼接奶油白
      legsVox.box([x, 0.46, z], [0.18, 0.27, sz < 0 ? 0.26 : 0.22], C.fur, {
        jitter: 0.025,
        sideBottomAo: 0.94,
      });
      legsVox.box([x, 0.24, z - 0.01], [0.145, 0.22, 0.155], C.cream, { jitter: 0.02 });
      legsVox.box([x, 0.105, z + 0.01], [0.15, 0.08, 0.165], C.cream);
      legsVox.box([x, 0.042, z + 0.04], [0.172, 0.084, 0.22], C.cream, { sideBottomAo: 0.92 });
      // 爪尖两道极细指缝暗线
      for (const tx of [-0.042, 0.042]) {
        legsVox.box([x + tx, 0.032, z + 0.151], [0.016, 0.046, 0.012], C.creamDim);
      }
    }
  }
  inner.add(legsVox.build(furMat));

  /* --------------------------- 躯干（上橘下白拼接 + 蓬松白胸毛 + 红项圈） --------------------------- */
  const body = new THREE.Group();
  inner.add(body);

  const bodyVox = new VoxelBuilder(rnd);
  // 上半身暖橘 + 下半身大面积奶油白拼接
  bodyVox.box([0, 0.74, 0], [0.56, 0.34, 1.12], C.fur, { jitter: 0.025, sideBottomAo: 0.95 });
  bodyVox.box([0, 0.92, -0.06], [0.46, 0.07, 0.86], C.furLight, { jitter: 0.02 });
  bodyVox.box([0, 0.54, 0.03], [0.52, 0.24, 1.02], C.cream);
  // 蓬松奶油白胸毛领（厚实圆润）
  bodyVox.box([0, 0.72, 0.52], [0.45, 0.36, 0.24], C.cream);
  bodyVox.box([0, 0.65, 0.62], [0.34, 0.22, 0.1], C.cream);
  // 脖子后橘前白拼接
  bodyVox.box([0, 0.86, 0.45], [0.39, 0.32, 0.34], C.fur);
  bodyVox.box([0, 0.85, 0.6], [0.36, 0.28, 0.12], C.cream);
  // 红项圈 + 侧扣环
  bodyVox.box([0, 0.945, 0.48], [0.43, 0.082, 0.41], C.collar);
  bodyVox.box([0.225, 0.945, 0.48], [0.03, 0.095, 0.07], C.collarDark);
  body.add(bodyVox.build(furMat));

  // 可微微晃动的金色小狗牌
  const tagPivot = new THREE.Group();
  tagPivot.position.set(0, 0.91, 0.695);
  body.add(tagPivot);
  const tagVox = new VoxelBuilder(rnd);
  tagVox.box([0, -0.015, 0], [0.03, 0.03, 0.02], C.gold);
  tagVox.box([0, -0.07, 0.005], [0.095, 0.095, 0.024], C.gold);
  tagPivot.add(tagVox.build(tagMat));

  /* --------------------------- 头部（白橙拼接柴犬圆脸 + 短吻 + 豆豆眉） --------------------------- */
  const head = new THREE.Group();
  head.position.set(0, 1.14, 0.6);
  body.add(head);

  const headVox = new VoxelBuilder(rnd);
  // 头顶与后脑（暖橘）
  headVox.box([0, 0.055, -0.01], [0.55, 0.4, 0.48], C.fur, { jitter: 0.025 });
  headVox.box([0, 0.255, -0.02], [0.44, 0.055, 0.4], C.furLight);
  headVox.box([0, 0.05, -0.25], [0.46, 0.34, 0.06], C.furShade);
  // 下半脸大面积奶油白蓬松腮帮（Doge 圆润馒头脸）
  headVox.box([0, -0.095, 0.03], [0.64, 0.24, 0.44], C.cream);
  headVox.box([0, -0.18, 0.06], [0.5, 0.09, 0.36], C.creamDim);
  headVox.box([0, -0.105, 0.22], [0.46, 0.19, 0.12], C.cream);
  // 额心眉间一条微微下探的暖橘毛（形成标志性白橙 M 字分界）
  headVox.box([0, 0.035, 0.238], [0.13, 0.13, 0.03], C.fur);
  // 灵魂奶油白豆豆眉
  for (const sx of [-1, 1]) {
    headVox.box([sx * 0.145, 0.142, 0.245], [0.08, 0.052, 0.028], C.cream);
  }
  // 短而圆润的柴犬嘴吻（收短避免像狐狸）
  headVox.box([0, -0.085, 0.295], [0.32, 0.175, 0.21], C.cream);
  headVox.box([0, -0.005, 0.285], [0.14, 0.04, 0.16], C.furLight); // 鼻梁浅橘过渡
  headVox.box([0, -0.18, 0.315], [0.22, 0.045, 0.15], C.creamDim); // 下巴
  // 口腔暗部与微笑嘴角（舌头直接从口腔内伸出，绝不脱离）
  headVox.box([0, -0.145, 0.365], [0.14, 0.038, 0.08], C.dark);
  for (const sx of [-1, 1]) {
    headVox.box([sx * 0.085, -0.132, 0.398], [0.042, 0.024, 0.02], C.dark, { rot: [0, 0, sx * 0.28] });
  }
  head.add(headVox.build(furMat));

  // 微湿光泽黑鼻头（贴合短吻前端）
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.078, 0.06), noseMat);
  nose.position.set(0, -0.048, 0.405);
  nose.castShadow = true;
  head.add(nose);

  // 小粉舌头：枢轴锚定在口腔内部，随呼吸轻喘微动且始终紧贴嘴内
  const tongue = new THREE.Group();
  tongue.position.set(0, -0.142, 0.382);
  const tongueVox = new VoxelBuilder(rnd);
  tongueVox.box([0, -0.028, 0.018], [0.076, 0.068, 0.042], C.tongue, { rot: [0.15, 0, 0] });
  tongue.add(tongueVox.build(detailMat, { castShadow: false, receiveShadow: true }));
  head.add(tongue);

  // 双眼（带白色眼神高光点，眨眼时同步缩放）
  const eyes = [];
  for (const sx of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(sx * 0.168, 0.055, 0.246);
    eyeGroup.rotation.y = sx * 0.3;
    const eyeVox = new VoxelBuilder(rnd);
    eyeVox.box([0, 0, 0], [0.082, 0.088, 0.04], C.dark);
    eyeVox.box([0.018, 0.02, 0.022], [0.024, 0.024, 0.012], C.eyeShine);
    eyeGroup.add(eyeVox.build(detailMat, { castShadow: false, receiveShadow: false }));
    head.add(eyeGroup);
    eyes.push(eyeGroup);
  }

  // 两只短巧圆润的柴犬小三角立耳（降低耳高、加宽耳底，避免像狐狸尖长耳）
  const ears = [];
  for (const sx of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(sx * 0.2, 0.21, -0.01);
    ear.rotation.set(0.1, sx * 0.1, -sx * 0.26);
    const earVox = new VoxelBuilder(rnd);
    earVox.box([0, 0.045, 0], [0.17, 0.095, 0.11], C.fur);
    earVox.box([0, 0.12, 0.005], [0.125, 0.075, 0.085], C.furLight);
    earVox.box([0, 0.175, 0.008], [0.075, 0.045, 0.065], C.fur);
    // 耳内奶油白绒毛
    earVox.box([0, 0.07, 0.05], [0.095, 0.1, 0.024], C.earIn);
    earVox.box([0, 0.13, 0.044], [0.055, 0.045, 0.02], C.cream);
    ear.add(earVox.build(furMat));
    head.add(ear);
    ears.push({ group: ear, baseZ: -sx * 0.26, baseX: 0.1, side: sx });
  }

  /* --------------------------- 经典柴犬白橙蓬松卷尾 --------------------------- */
  const tail = new THREE.Group();
  tail.position.set(0, 0.84, -0.52);
  body.add(tail);

  const tailVox = new VoxelBuilder(rnd);
  tailVox.box([0, 0.08, -0.07], [0.16, 0.2, 0.17], C.fur, { rot: [-0.45, 0, 0] });
  tailVox.box([0, 0.25, -0.14], [0.18, 0.22, 0.19], C.furLight, { rot: [-0.15, 0, 0] });
  tailVox.box([0, 0.4, -0.06], [0.17, 0.16, 0.2], C.cream, { rot: [0.55, 0, 0] });
  tailVox.box([0, 0.35, 0.08], [0.14, 0.13, 0.16], C.cream, { rot: [1.15, 0, 0] });
  tail.add(tailVox.build(furMat));

  function update(t) {
    // 尾巴平时轻快摇摆，每隔 ~9 秒欢快加速摇两秒
    const excitedCycle = (t + 2.2) % 9.2;
    const excited =
      excitedCycle < 2.2
        ? THREE.MathUtils.smoothstep(excitedCycle, 0, 0.35) *
          (1 - THREE.MathUtils.smoothstep(excitedCycle, 1.6, 2.2))
        : 0;
    const wagAmp = 0.28 + excited * 0.22;
    tail.rotation.y = Math.sin(t * 7.4) * wagAmp + Math.sin(t * 14.8) * excited * 0.1;
    tail.rotation.x = Math.sin(t * 3.7) * 0.05;

    // 身体呼吸轻浮 + 狗牌微晃
    const breath = Math.sin(t * 2.2);
    body.position.y = breath * 0.014;
    tagPivot.rotation.x = 0.08 + Math.sin(t * 2.2 - 0.8) * 0.06;
    tagPivot.rotation.z = Math.sin(t * 1.4) * 0.05;

    // 小舌头随呼吸轻喘微动（幅度克制，始终嵌在嘴里）
    const pant = Math.sin(t * 6.8) * 0.5 + 0.5;
    tongue.scale.y = 0.9 + pant * 0.18;
    tongue.rotation.x = pant * 0.08;

    // 经典 Doge 好奇歪头（每 ~11 秒歪头停留 ~2.4 秒，与人物转头错开）
    const tiltCycle = (t + 1.8) % 11.4;
    const tilt =
      tiltCycle < 2.6
        ? THREE.MathUtils.smoothstep(tiltCycle, 0, 0.45) *
          (1 - THREE.MathUtils.smoothstep(tiltCycle, 1.95, 2.6))
        : 0;
    head.rotation.x = 0.06 + Math.sin(t * 1.45) * 0.035 - tilt * 0.04;
    head.rotation.z = Math.sin(t * 0.8) * 0.04 + tilt * 0.22;
    head.rotation.y = Math.sin(t * 0.47) * 0.14 + tilt * 0.12;

    // 单耳偶发轻抖（右耳每 7.3s 轻抖一次，左耳随歪头微微立起）
    const flickCycle = (t + 0.9) % 7.3;
    const flick =
      flickCycle < 0.32 ? Math.sin((flickCycle / 0.32) * Math.PI * 2) * (1 - flickCycle / 0.32) : 0;
    for (const e of ears) {
      const sideFlick = e.side > 0 ? flick * 0.18 : 0;
      e.group.rotation.z = e.baseZ + sideFlick - e.side * tilt * 0.08 + Math.sin(t * 1.9 + e.side) * 0.025;
      e.group.rotation.x = e.baseX + Math.abs(sideFlick) * 0.4 + tilt * 0.06;
    }

    // 与人物错开周期，每 5.4 秒自然眨眼
    const blinkCycle = (t + 3.1) % 5.4;
    const blink = blinkCycle < 0.14 ? 1 - Math.sin((blinkCycle / 0.14) * Math.PI) * 0.88 : 1;
    for (const eye of eyes) eye.scale.y = blink;
  }

  update(0);
  return { group, update };
}