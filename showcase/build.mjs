/**
 * 生成手机 + 电脑的 hero 图（白天 / 黑夜各一张，1x / 2x / 3x 三档）。
 *
 *   1. 用 Playwright 打开 dev server 上的营地首页，按 MacBook / iPhone 的
 *      真实视口分别截一张整页截图（含 3D 场景与 UI）。
 *   2. 把截图垫进现成的设备外壳 PNG 的屏幕位置，外壳盖在上面；
 *      两台设备在 1280×720 的舞台上交错摆放。
 *   3. 按 deviceScaleFactor 1/2/3 截舞台，输出 PNG 与 WebP。
 *
 * 外壳素材：
 *   - MacBook Pro 15：FrameUp（MIT）https://github.com/amirmun99/FrameUp-Free
 *   - iPhone 16 Pro Max：Mobile FIRST 免费透明 PNG，无 watermark
 *     https://www.webmobilefirst.com/mockups/apple-iphone-16-pro-max-2024/
 *
 * 运行：先 `bun run dev`，然后 `bun run showcase`。
 * 可选环境变量：BASE_URL（默认 http://localhost:4399/）、ONLY=day|night、
 * SKIP_CAPTURE=1（复用 showcase/.cache/screens 里的截图）。
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { chromium } from "playwright-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cache = path.join(root, "showcase/.cache");
const out = path.join(root, "docs/showcase");
const baseUrl = process.env.BASE_URL ?? "http://localhost:4399/";
const only = process.env.ONLY;
const skipCapture = process.env.SKIP_CAPTURE === "1";
const onlyDevice = process.env.DEVICE;

// 优先用本机已下载的 headless shell，其次交给 Playwright 自己找
const pinnedChrome = path.join(
  process.env.HOME,
  ".cache/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-linux64/chrome-headless-shell",
);
const executablePath =
  process.env.CHROME_PATH ?? (fs.existsSync(pinnedChrome) ? pinnedChrome : undefined);

// 每种设备的真实 CSS 视口
const screens = [
  { key: "laptop", width: 1440, height: 900, touch: false },
  { key: "phone", width: 393, height: 852, touch: true },
];

// 外壳 PNG 的原始尺寸与屏幕区域（像素），以及舞台上的目标宽度和位置
const shells = [
  {
    id: "macbook",
    file: "macbook.png",
    width: 1200,
    height: 742,
    screen: { x: 155, y: 93, w: 890, h: 556, r: 18 },
    screenKey: "laptop",
    targetWidth: 940,
    left: 184,
    top: 55,
    z: 10,
  },
  {
    id: "iphone",
    file: "iphone.png",
    width: 388,
    height: 800,
    screen: { x: 17, y: 14, w: 354, h: 772, r: 53 },
    screenKey: "phone",
    targetWidth: 238,
    left: 154,
    top: 179,
    z: 20,
  },
];

// dev server 才有的界面元素，不该出现在 hero 图里
const hideForShot = `
  astro-dev-toolbar, #tooltip, .panel, .panel-scrim, #fps-counter { display: none !important; }
  .footer-sep:has(+ #fps-counter) { display: none !important; }
`;

function log(...args) {
  console.log(`[showcase]`, ...args);
}

async function withPage(browser, options, fn) {
  const page = await browser.newPage(options);
  try {
    return await fn(page);
  } finally {
    await page.close();
  }
}

/** 截某台设备在某个主题下的整页画面。 */
async function captureScreen(browser, device, theme) {
  return withPage(
    browser,
    {
      viewport: { width: device.width, height: device.height },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
      hasTouch: device.touch,
    },
    async (page) => {
      await page.goto(baseUrl, { waitUntil: "load" });
      await page.waitForSelector("#app canvas", { timeout: 90_000 });
      await page.waitForFunction(
        () => document.querySelector("#scene-loader")?.hidden === true,
        null,
        { timeout: 90_000 },
      );
      // SwiftShader 下 DOF 与场景光照要跑几秒才稳定
      await page.waitForTimeout(7000);

      // 手机页面的 UI 让出状态栏和 home indicator 的安全区
      if (device.key === "phone") {
        await page.addStyleTag({
          content: `
            .hud { top: max(76px, env(safe-area-inset-top)) !important; }
            .top-actions { top: max(54px, env(safe-area-inset-top)) !important; }
            .site-nav { bottom: max(32px, env(safe-area-inset-bottom)) !important; }
          `,
        });
      }

      if (theme === "day") {
        // 移动端切换按钮收在齿轮菜单里，直接触发点击，避免展开菜单
        await page.evaluate(() => document.getElementById("theme-toggle")?.click());
        await page.waitForTimeout(2500);
      }

      await page.addStyleTag({ content: hideForShot });
      const cdp = await page.context().newCDPSession(page);
      const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
      const file = path.join(cache, `screens/${device.key}-${theme}.png`);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
      log(`screen ${device.key} ${theme}`);
    },
  );
}

// iPhone 屏幕上的状态栏与 home indicator，让内容看起来落在安全区内
const phoneChrome = `
        <div class="statusbar">
          <span class="time">9:41</span>
          <span class="icons">
            <svg viewBox="0 0 18 12" width="18" height="12" aria-hidden="true">
              <rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor"/>
              <rect x="5" y="6" width="3" height="6" rx="1" fill="currentColor"/>
              <rect x="10" y="3.5" width="3" height="8.5" rx="1" fill="currentColor"/>
              <rect x="15" y="1" width="3" height="11" rx="1" fill="currentColor"/>
            </svg>
            <svg viewBox="0 0 16 12" width="16" height="12" aria-hidden="true">
              <path d="M8 10.7a1.35 1.35 0 1 0 0-2.7 1.35 1.35 0 0 0 0 2.7Z" fill="currentColor"/>
              <path d="M3.9 6.4a5.9 5.9 0 0 1 8.2 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              <path d="M1.4 3.9a9.4 9.4 0 0 1 13.2 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <svg viewBox="0 0 27 12" width="27" height="12" aria-hidden="true">
              <rect x="0.6" y="0.6" width="23" height="10.8" rx="3" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.5"/>
              <rect x="2.2" y="2.2" width="19.8" height="7.6" rx="1.7" fill="currentColor"/>
              <path d="M25.4 4.2v3.6a2 2 0 0 0 0-3.6Z" fill="currentColor" opacity="0.5"/>
            </svg>
          </span>
        </div>
        <div class="home"></div>`;

function deviceHtml(shell, theme) {
  const scale = shell.targetWidth / shell.width;
  const height = shell.height * scale;
  const { screen } = shell;
  return `<div class="device ${shell.id}" style="left:${shell.left}px;top:${shell.top}px;width:${shell.targetWidth}px;height:${height}px;z-index:${shell.z}">
    <div class="frame" style="width:${shell.width}px;height:${shell.height}px;transform:scale(${scale})">
      <div class="screen" style="left:${screen.x}px;top:${screen.y}px;width:${screen.w}px;height:${screen.h}px;border-radius:${screen.r}px">
        <img class="shot" src="screens/${shell.screenKey}-${theme}.png" alt="">${shell.id === "iphone" ? phoneChrome : ""}
      </div>
      <img class="shell" src="../shells/${shell.file}" alt="">
    </div>
  </div>`;
}

function stageHtml(theme) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="../stage.css">
</head>
<body data-theme="${theme}">
<div class="stage">
  ${shells.map((shell) => deviceHtml(shell, theme)).join("\n  ")}
</div>
</body>
</html>`;
}

async function renderStage(browser, theme) {
  const file = path.join(cache, `stage-${theme}.html`);
  fs.writeFileSync(file, stageHtml(theme));

  for (const scale of [1, 2, 3]) {
    await withPage(
      browser,
      {
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: scale,
        reducedMotion: "reduce",
      },
      async (page) => {
        await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
        await page.waitForFunction(
          () => [...document.images].every((i) => i.complete && i.naturalWidth > 0),
          null,
          { timeout: 30_000 },
        );
        await page.waitForTimeout(300);

        const name = `${theme}-${scale}x`;
        const png = path.join(out, `${name}.png`);
        await page.screenshot({
          path: png,
          clip: { x: 0, y: 0, width: 1280, height: 720 },
          timeout: 120_000,
        });
        execFileSync("cwebp", ["-quiet", "-q", "92", "-metadata", "none", png, "-o", path.join(out, `${name}.webp`)]);
        log(`stage ${name}`);
      },
    );
  }
}

fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  for (const theme of ["day", "night"]) {
    if (only && only !== theme) continue;
    for (const device of screens) {
      if (onlyDevice && onlyDevice !== device.key) continue;
      if (!skipCapture) await captureScreen(browser, device, theme);
    }
    await renderStage(browser, theme);
  }
} finally {
  await browser.close();
}
