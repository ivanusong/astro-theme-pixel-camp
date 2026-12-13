import * as THREE from 'three';

const VERT_GLSL3 = /* glsl */ `
  out vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Pass 2: 半分辨率降采样 + C1 连续薄透镜 CoC（无焦内/焦外硬分割线）
// outColor: 4x 盒滤波降采样后的预乘 HDR 颜色
// outCoc:   r = 有符号 CoC（负=前景虚化，0=合焦，正=背景虚化），g = 线性视图深度
const DOWNSAMPLE_FRAG = /* glsl */ `
  in vec2 vUv;
  uniform sampler2D tColor;
  uniform sampler2D tDepth;
  uniform vec2 texelSize;
  uniform float cameraNear;
  uniform float cameraFar;
  uniform float focusDist;
  uniform float focusFlat;
  uniform float focusKnee;
  uniform float apertureScale;

  layout(location = 0) out vec4 outColor;
  layout(location = 1) out vec4 outCoc;

  float linearizeDepth(float d) {
    float z = d * 2.0 - 1.0;
    return (2.0 * cameraNear * cameraFar) / (cameraFar + cameraNear - z * (cameraFar - cameraNear));
  }

  float computeCoc(float viewDepth) {
    float raw = ((viewDepth - focusDist) / max(viewDepth, 0.5)) * apertureScale;
    float a = abs(raw);
    // C1 连续平缓焦深区：[0, focusFlat] 内整只主体保持锐利，超出后以零斜率平滑过渡到景深虚化
    float t = smoothstep(focusFlat, focusFlat + focusKnee, a);
    return clamp(sign(raw) * (t * a), -1.0, 1.0);
  }

  void main() {
    vec2 o = texelSize * 0.5;
    vec2 uv0 = clamp(vUv + vec2(-o.x, -o.y), 0.0005, 0.9995);
    vec2 uv1 = clamp(vUv + vec2( o.x, -o.y), 0.0005, 0.9995);
    vec2 uv2 = clamp(vUv + vec2(-o.x,  o.y), 0.0005, 0.9995);
    vec2 uv3 = clamp(vUv + vec2( o.x,  o.y), 0.0005, 0.9995);

    vec4 c0 = texture(tColor, uv0);
    vec4 c1 = texture(tColor, uv1);
    vec4 c2 = texture(tColor, uv2);
    vec4 c3 = texture(tColor, uv3);
    outColor = (c0 + c1 + c2 + c3) * 0.25;

    float d0 = linearizeDepth(texture(tDepth, uv0).r);
    float d1 = linearizeDepth(texture(tDepth, uv1).r);
    float d2 = linearizeDepth(texture(tDepth, uv2).r);
    float d3 = linearizeDepth(texture(tDepth, uv3).r);

    float coc0 = computeCoc(d0);
    float coc1 = computeCoc(d1);
    float coc2 = computeCoc(d2);
    float coc3 = computeCoc(d3);

    // 较强前景优先保留最小 CoC，避免细小近景边缘丢失；焦面与背景取均值保持平滑
    float minCoc = min(min(coc0, coc1), min(coc2, coc3));
    float avgCoc = (coc0 + coc1 + coc2 + coc3) * 0.25;
    float coc = minCoc < -0.10 ? minCoc : avgCoc;
    float minDepth = min(min(d0, d1), min(d2, d3));

    outCoc = vec4(coc, minDepth, 0.0, 1.0);
  }
`;

// Pass 3: 半分辨率 32 点平顶光圈 Vogel 圆盘散景（前后景分离 + HDR 光斑高光增强）
const BOKEH_FRAG = /* glsl */ `
  in vec2 vUv;
  uniform sampler2D tColor;
  uniform sampler2D tCoc;
  uniform vec2 maxRadius;

  layout(location = 0) out vec4 outBg;
  layout(location = 1) out vec4 outFg;

  const int SAMPLES = 32;
  const float GOLDEN_ANGLE = 2.39996323;

  // Interleaved Gradient Noise：蓝噪声式低差异屏幕旋转，消除离散采样颗粒感
  float ign(vec2 p) {
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  }

  float bokehLumaWeight(vec4 premul) {
    vec3 rgb = premul.a > 0.001 ? premul.rgb / premul.a : vec3(0.0);
    float luma = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
    return 1.0 + 0.35 * smoothstep(0.75, 2.2, luma);
  }

  void main() {
    vec4 cColor = texture(tColor, vUv);
    float cCoc = texture(tCoc, vUv).r;
    float cBgCoc = max(cCoc, 0.0);
    float cFgCoc = max(-cCoc, 0.0);

    float rot = ign(gl_FragCoord.xy) * 6.2831853;

    // 随失焦加深淡出中心权重，形成真实的平顶圆形光圈弥散盘，避免“锐利重影 + 模糊晕”双像感
    float centerBgW = mix(1.0, 0.04, smoothstep(0.06, 0.28, cBgCoc));
    vec4 bgAccum = cColor * centerBgW;
    float bgWeight = centerBgW;

    vec4 fgAccum = vec4(0.0);
    float fgWeight = 0.0;
    if (cFgCoc > 0.10) {
      float centerFgW = mix(0.6, 0.04, smoothstep(0.10, 0.30, cFgCoc));
      fgAccum = cColor * centerFgW;
      fgWeight = centerFgW;
    }

    for (int i = 0; i < SAMPLES; i++) {
      float r = sqrt((float(i) + 0.5) / float(SAMPLES));
      float theta = float(i) * GOLDEN_ANGLE + rot;
      vec2 offset = vec2(cos(theta), sin(theta)) * (r * maxRadius);
      vec2 suv = clamp(vUv + offset, 0.001, 0.999);

      vec4 sColor = texture(tColor, suv);
      float sCoc = texture(tCoc, suv).r;

      // 背景散景：有效半径取中心与采样点的较小值，合焦主体绝不会向虚化背景渗色
      if (cBgCoc > 0.02) {
        float sBgCoc = max(sCoc, 0.0);
        float effCoc = min(cBgCoc, sBgCoc);
        float bgHit = smoothstep(r - 0.06, r + 0.06, effCoc);
        if (bgHit > 0.001) {
          float bgW = bgHit * bokehLumaWeight(sColor);
          bgAccum += sColor * bgW;
          bgWeight += bgW;
        }
      }

      // 前景散景：仅对中大幅前景失焦启用半分辨率漫出（微失焦前景由全分辨率过渡层精确处理）
      float sFgCoc = max(-sCoc, 0.0);
      if (sFgCoc > 0.10) {
        float fgHit = smoothstep(r - 0.06, r + 0.06, sFgCoc);
        float fgRamp = smoothstep(0.10, 0.28, sFgCoc);
        float fgW = (fgHit * fgRamp) / max(sFgCoc * sFgCoc, 0.12);
        if (fgW > 0.001) {
          fgAccum += sColor * fgW;
          fgWeight += fgW;
        }
      }
    }

    outBg = bgAccum / max(bgWeight, 1e-5);

    float fgCov = clamp(fgWeight / float(SAMPLES), 0.0, 1.0);
    fgCov = max(fgCov, smoothstep(0.16, 0.36, cFgCoc));
    vec4 fgCol = fgWeight > 1e-5 ? (fgAccum / fgWeight) : cColor;
    outFg = fgCol * fgCov;
  }
`;

// Pass 4: 四分之一分辨率可分离 9 点高斯模糊（专供暖色 HDR 辉光，与景深解耦）
const BLUR_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tInput;
  uniform vec2 texelDir;

  void main() {
    vec4 acc = texture2D(tInput, vUv) * 0.227027;
    acc += texture2D(tInput, clamp(vUv + texelDir * 1.384615, 0.001, 0.999)) * 0.316216;
    acc += texture2D(tInput, clamp(vUv - texelDir * 1.384615, 0.001, 0.999)) * 0.316216;
    acc += texture2D(tInput, clamp(vUv + texelDir * 3.230769, 0.001, 0.999)) * 0.070270;
    acc += texture2D(tInput, clamp(vUv - texelDir * 3.230769, 0.001, 0.999)) * 0.070270;
    gl_FragColor = acc;
  }
`;

// Pass 5: 全分辨率合焦主体 + 全分辨率近焦微散景过渡 + 半分辨率大散景 + HDR 暖辉光 + 昼夜调色
const COMP_FRAG = /* glsl */ `
  #include <common>

  varying vec2 vUv;
  uniform sampler2D tSharp;
  uniform sampler2D tDepth;
  uniform sampler2D tBgBokeh;
  uniform sampler2D tFgBokeh;
  uniform sampler2D tBloom;
  uniform vec2 halfTexel;
  uniform vec2 maxRadius;
  uniform float cameraNear;
  uniform float cameraFar;
  uniform float focusDist;
  uniform float focusFlat;
  uniform float focusKnee;
  uniform float apertureScale;
  uniform float dofEnabled;
  uniform float night;
  uniform float time;

  float linearizeDepth(float d) {
    float z = d * 2.0 - 1.0;
    return (2.0 * cameraNear * cameraFar) / (cameraFar + cameraNear - z * (cameraFar - cameraNear));
  }

  float computeCoc(float viewDepth) {
    float raw = ((viewDepth - focusDist) / max(viewDepth, 0.5)) * apertureScale;
    float a = abs(raw);
    float t = smoothstep(focusFlat, focusFlat + focusKnee, a);
    return clamp(sign(raw) * (t * a), -1.0, 1.0);
  }

  float ign(vec2 p) {
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  }

  // 全分辨率 8 点近焦微散景：消除“全分辨率锐利 → 半分辨率模糊”在焦内/焦外边界的分辨率断层
  vec4 sampleNearBokeh(vec2 uv, vec4 cColor, float cCoc) {
    float absCoc = abs(cCoc);
    if (absCoc <= 0.008) return cColor;

    float rot = ign(gl_FragCoord.xy) * 6.2831853;
    vec2 radius = min(absCoc, 0.34) * maxRadius;
    vec4 acc = cColor;
    float wSum = 1.0;

    for (int i = 0; i < 8; i++) {
      float r = sqrt((float(i) + 0.5) / 8.0);
      float theta = float(i) * 2.39996323 + rot;
      vec2 suv = clamp(uv + vec2(cos(theta), sin(theta)) * (r * radius), 0.001, 0.999);
      float sDepth = linearizeDepth(texture2D(tDepth, suv).r);
      float sCoc = computeCoc(sDepth);

      float w = 0.0;
      if (cCoc > 0.0) {
        // 焦后微失焦：只采集同样在焦后的像素，防止合焦主体边缘向背景渗色
        w = smoothstep(0.0, 0.06, sCoc) * smoothstep(cCoc * 0.25, cCoc * 0.85 + 0.01, sCoc);
      } else {
        // 焦前微失焦：在全分辨率下柔和过渡近焦前景，避免半分辨率阶梯边缘
        w = smoothstep(0.0, 0.06, -sCoc);
      }

      if (w > 0.001) {
        acc += texture2D(tSharp, suv) * w;
        wSum += w;
      }
    }
    return acc / wSum;
  }

  // 天空层（星空 / 流星）极轻微柔化：只采样同为天空的邻域，保留星光与流星清晰度并带轻微柔焦感
  vec4 sampleSoftSky(vec2 uv, vec4 cColor) {
    vec2 o = halfTexel * 0.55;
    vec4 acc = cColor * 0.56;
    float wSum = 0.56;

    vec2 uv0 = clamp(uv + vec2(-o.x, -o.y), 0.001, 0.999);
    vec2 uv1 = clamp(uv + vec2( o.x, -o.y), 0.001, 0.999);
    vec2 uv2 = clamp(uv + vec2(-o.x,  o.y), 0.001, 0.999);
    vec2 uv3 = clamp(uv + vec2( o.x,  o.y), 0.001, 0.999);

    if (texture2D(tDepth, uv0).r >= 0.9998) { acc += texture2D(tSharp, uv0) * 0.14; wSum += 0.14; }
    if (texture2D(tDepth, uv1).r >= 0.9998) { acc += texture2D(tSharp, uv1) * 0.14; wSum += 0.14; }
    if (texture2D(tDepth, uv2).r >= 0.9998) { acc += texture2D(tSharp, uv2) * 0.14; wSum += 0.14; }
    if (texture2D(tDepth, uv3).r >= 0.9998) { acc += texture2D(tSharp, uv3) * 0.14; wSum += 0.14; }

    vec4 res = (acc / wSum) * 1.08;
    res.a = min(res.a, 1.0);
    return res;
  }

  // 4-tap 双线性 Tent 上采样：柔化半分辨率 Vogel 采样纹理，得到奶油般平滑的大散景
  vec4 sampleTent(sampler2D tex, vec2 uv) {
    vec2 o = halfTexel * 0.5;
    return (
      texture2D(tex, clamp(uv + vec2(-o.x, -o.y), 0.001, 0.999)) +
      texture2D(tex, clamp(uv + vec2( o.x, -o.y), 0.001, 0.999)) +
      texture2D(tex, clamp(uv + vec2(-o.x,  o.y), 0.001, 0.999)) +
      texture2D(tex, clamp(uv + vec2( o.x,  o.y), 0.001, 0.999))
    ) * 0.25;
  }

  void main() {
    vec4 sharp = texture2D(tSharp, vUv);
    vec4 col = sharp;

    if (dofEnabled > 0.5) {
      float rawDepth = texture2D(tDepth, vUv).r;
      vec4 bgBokeh = sampleTent(tBgBokeh, vUv);
      vec4 fgBokeh = sampleTent(tFgBokeh, vUv);

      if (rawDepth >= 0.9998) {
        // 纯天空像素（星空 / 流星）：仅做极轻微柔焦，同时让远景虚化树冠轮廓自然覆盖其上
        vec4 skySoft = sampleSoftSky(vUv, sharp);
        col = bgBokeh + skySoft * (1.0 - bgBokeh.a);
      } else {
        float viewDepth = linearizeDepth(rawDepth);
        float centerCoc = computeCoc(viewDepth);
        float absCoc = abs(centerCoc);

        // 1. 焦面附近（|coc| < 0.36）走全分辨率微散景，无缝衔接至半分辨率大光圈散景
        vec4 nearCol = absCoc < 0.36 ? sampleNearBokeh(vUv, sharp, centerCoc) : sharp;

        // 2. 背景景深过渡：从全分辨率微散景平滑交接给半分辨率 32 点平顶散景，边界零断层
        float bgBlend = smoothstep(0.14, 0.34, max(centerCoc, 0.0));
        col = mix(nearCol, bgBokeh, bgBlend);
      }

      // 3. 大光圈前景散景叠加（预乘 Porter-Duff Over）：近景大幅失焦柔和漫出，对透明天空零黑边
      col = fgBokeh + col * (1.0 - fgBokeh.a);
    }

    vec3 straight = col.a > 0.001 ? col.rgb / col.a : vec3(0.0);

    // 独立四分之一分辨率 HDR 暖辉光：火苗、马灯、串灯、萤火虫泛出柔和暖晕
    vec4 bloomTex = texture2D(tBloom, vUv);
    vec3 bloomSrc = bloomTex.a > 0.001 ? bloomTex.rgb / bloomTex.a : vec3(0.0);
    vec3 bloom = max(bloomSrc - vec3(0.88), vec3(0.0));
    float bloomWeight = mix(0.16, 0.48, night) * bloomTex.a;
    straight += bloom * bloomWeight;

    gl_FragColor = vec4(straight, col.a);
    #include <tonemapping_fragment>

    // 昼夜分离调色（Split-toning）：暗部偏清透冷蓝/冷靛，亮部偏暖白/暖琥珀
    float luma = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
    vec3 shadowTint = mix(vec3(-0.01, 0.0, 0.018), vec3(-0.014, -0.004, 0.026), night);
    vec3 highTint = mix(vec3(0.016, 0.009, -0.006), vec3(0.028, 0.011, -0.01), night);
    gl_FragColor.rgb += mix(shadowTint, highTint, smoothstep(0.15, 0.82, luma));

    #include <colorspace_fragment>

    // 极淡的胶片微粒：增加摄影质感并消除暗部色带
    float grain = (fract(sin(dot(vUv * 512.0 + vec2(time * 0.37, time * 0.19), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.015;
    gl_FragColor.rgb = clamp(gl_FragColor.rgb + grain, 0.0, 1.0);
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`;

/**
 * 真实光学相机景深（4x MSAA + C1 连续薄透镜 CoC + 全分辨率近焦微散景 + 半分辨率 32 点平顶圆盘散景）：
 * - 连续薄透镜 CoC 曲线消除焦内/焦外硬分割线；
 * - 焦面过渡区在全分辨率下做深度感知微散景，再无缝交接至半分辨率 32 点大光圈散景；
 * - 完整保留透明天空渐变与独立暖色 HDR 辉光，支持全局开关。
 */
export function createDofRenderer(renderer) {
  const depthTexture = new THREE.DepthTexture();
  depthTexture.format = THREE.DepthFormat;
  depthTexture.type = THREE.UnsignedIntType;

  const rtScene = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    samples: 4,
    stencilBuffer: false,
    depthTexture,
  });

  // 半分辨率 MRT：[0] 预乘 HDR 颜色，[1] 有符号 CoC + 线性深度
  const rtHalf = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    count: 2,
  });

  // 半分辨率散景 MRT：[0] 背景散景，[1] 前景散景（预乘覆盖度）
  const rtBokeh = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    count: 2,
  });

  // 四分之一分辨率独立 HDR 辉光缓冲
  const rtBloomH = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  });

  const rtBloomV = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  });

  // 单个全屏大三角形，避免双三角形对角接缝处的 2x2 pixel quad 浪费
  const quadGeo = new THREE.BufferGeometry();
  quadGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
  );
  quadGeo.setAttribute(
    'uv',
    new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2),
  );
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  function makePass(material) {
    const scene = new THREE.Scene();
    const quad = new THREE.Mesh(quadGeo, material);
    quad.frustumCulled = false;
    scene.add(quad);
    return scene;
  }

  const downsampleMat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: VERT_GLSL3,
    fragmentShader: DOWNSAMPLE_FRAG,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
    uniforms: {
      tColor: { value: rtScene.texture },
      tDepth: { value: depthTexture },
      texelSize: { value: new THREE.Vector2(1, 1) },
      cameraNear: { value: 0.5 },
      cameraFar: { value: 220 },
      focusDist: { value: 18 },
      focusFlat: { value: 0.22 },
      focusKnee: { value: 0.45 },
      apertureScale: { value: 1.75 },
    },
  });
  const downsampleScene = makePass(downsampleMat);

  const bokehMat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: VERT_GLSL3,
    fragmentShader: BOKEH_FRAG,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
    uniforms: {
      tColor: { value: rtHalf.textures[0] },
      tCoc: { value: rtHalf.textures[1] },
      maxRadius: { value: new THREE.Vector2(0.01, 0.01) },
    },
  });
  const bokehScene = makePass(bokehMat);

  const blurMat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: BLUR_FRAG,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
    uniforms: {
      tInput: { value: null },
      texelDir: { value: new THREE.Vector2() },
    },
  });
  const blurScene = makePass(blurMat);

  const compMat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: COMP_FRAG,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
    uniforms: {
      tSharp: { value: rtScene.texture },
      tDepth: { value: depthTexture },
      tBgBokeh: { value: rtBokeh.textures[0] },
      tFgBokeh: { value: rtBokeh.textures[1] },
      tBloom: { value: rtBloomV.texture },
      halfTexel: { value: new THREE.Vector2(1, 1) },
      maxRadius: { value: new THREE.Vector2(0.01, 0.01) },
      cameraNear: { value: 0.5 },
      cameraFar: { value: 220 },
      focusDist: { value: 18 },
      focusFlat: { value: 0.22 },
      focusKnee: { value: 0.45 },
      apertureScale: { value: 1.75 },
      dofEnabled: { value: 1 },
      night: { value: 0 },
      time: { value: 0 },
    },
  });
  const compScene = makePass(compMat);

  let fullW = 1;
  let fullH = 1;
  let halfW = 1;
  let halfH = 1;
  let bloomW = 1;
  let bloomH = 1;
  let enabled = true;

  const camForward = new THREE.Vector3();
  const toTarget = new THREE.Vector3();

  function setEnabled(next) {
    enabled = Boolean(next);
    return enabled;
  }

  function isEnabled() {
    return enabled;
  }

  function resize(width, height) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    fullW = Math.max(1, Math.floor(width * dpr));
    fullH = Math.max(1, Math.floor(height * dpr));
    rtScene.setSize(fullW, fullH);

    halfW = Math.max(1, Math.floor(fullW * 0.5));
    halfH = Math.max(1, Math.floor(fullH * 0.5));
    rtHalf.setSize(halfW, halfH);
    rtBokeh.setSize(halfW, halfH);

    bloomW = Math.max(1, Math.floor(fullW * 0.25));
    bloomH = Math.max(1, Math.floor(fullH * 0.25));
    rtBloomH.setSize(bloomW, bloomH);
    rtBloomV.setSize(bloomW, bloomH);

    downsampleMat.uniforms.texelSize.value.set(1 / fullW, 1 / fullH);
    compMat.uniforms.halfTexel.value.set(1 / halfW, 1 / halfH);
  }

  function render(scene, camera, target, night = 0, time = 0) {
    // 沿相机视线方向的精确焦平面深度
    camera.getWorldDirection(camForward);
    const focusDist = Math.max(
      camera.near + 0.1,
      toTarget.copy(target).sub(camera.position).dot(camForward),
    );

    // 合理的相机景深（等效 f/2.8–f/4）：保证聚焦主体的头/身/尾整体合焦，仅焦前与焦后自然虚化
    const close = THREE.MathUtils.clamp((20 - focusDist) / 12, 0, 1);
    const farFade = THREE.MathUtils.clamp((52 - focusDist) / 22, 0.2, 1.0);
    const focusFlat = 0.22;
    const focusKnee = 0.45;
    const apertureScale = THREE.MathUtils.lerp(1.55, 1.85, close);

    // 按纵横比校正的圆形最大散景半径（UV 空间）
    const maxBlurY = THREE.MathUtils.lerp(0.01, 0.019, close) * farFade;
    const maxBlurX = maxBlurY * (halfH / halfW);

    downsampleMat.uniforms.cameraNear.value = camera.near;
    downsampleMat.uniforms.cameraFar.value = camera.far;
    downsampleMat.uniforms.focusDist.value = focusDist;
    downsampleMat.uniforms.focusFlat.value = focusFlat;
    downsampleMat.uniforms.focusKnee.value = focusKnee;
    downsampleMat.uniforms.apertureScale.value = apertureScale;

    bokehMat.uniforms.maxRadius.value.set(maxBlurX, maxBlurY);

    compMat.uniforms.maxRadius.value.set(maxBlurX, maxBlurY);
    compMat.uniforms.cameraNear.value = camera.near;
    compMat.uniforms.cameraFar.value = camera.far;
    compMat.uniforms.focusDist.value = focusDist;
    compMat.uniforms.focusFlat.value = focusFlat;
    compMat.uniforms.focusKnee.value = focusKnee;
    compMat.uniforms.apertureScale.value = apertureScale;
    compMat.uniforms.dofEnabled.value = enabled ? 1 : 0;
    compMat.uniforms.night.value = night;
    compMat.uniforms.time.value = time;

    // 1. 4x MSAA 主渲染（同步解析颜色与深度缓冲）
    renderer.setRenderTarget(rtScene);
    renderer.clear();
    renderer.render(scene, camera);

    if (enabled) {
      // 2. 半分辨率降采样 + C1 连续薄透镜 CoC 计算
      renderer.setRenderTarget(rtHalf);
      renderer.render(downsampleScene, quadCamera);

      // 3. 半分辨率前后景分离 32 点平顶圆盘散景
      renderer.setRenderTarget(rtBokeh);
      renderer.render(bokehScene, quadCamera);
    }

    // 4. 四分之一分辨率独立 HDR 暖辉光（横 / 纵可分离高斯；关闭景深时直接读取主缓冲）
    const bloomRadius = THREE.MathUtils.lerp(1.05, 1.35, close);
    blurMat.uniforms.tInput.value = enabled ? rtHalf.textures[0] : rtScene.texture;
    blurMat.uniforms.texelDir.value.set(bloomRadius / bloomW, 0);
    renderer.setRenderTarget(rtBloomH);
    renderer.render(blurScene, quadCamera);

    blurMat.uniforms.tInput.value = rtBloomH.texture;
    blurMat.uniforms.texelDir.value.set(0, bloomRadius / bloomH);
    renderer.setRenderTarget(rtBloomV);
    renderer.render(blurScene, quadCamera);

    // 5. 全分辨率合成输出到屏幕
    renderer.setRenderTarget(null);
    renderer.render(compScene, quadCamera);
  }

  resize(window.innerWidth, window.innerHeight);

  return { render, resize, setEnabled, isEnabled };
}
