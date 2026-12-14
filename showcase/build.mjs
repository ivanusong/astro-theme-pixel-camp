/**
 * 生成三端 hero 图（白天 / 黑夜各一张，1x / 2x / 3x 三档）。
 *
 *   1. 用 Playwright 打开 dev server 上的营地首页，按 MacBook / iPad / iPhone
 *      的真实视口分别截一张整页截图（含 3D 场景与 UI）。
 *   2. 把这些截图嵌进 stage.css 画的设备框里，合成 1280×720 的舞台。
 *   3. 按 deviceScaleFactor 1/2/3 截舞台，输出 PNG 与 WebP。
 *
 * 运行：先 `bun run dev`，然后
 *   NODE_PATH=<装了 playwright-core 的目录> node showcase/build.mjs
 * 可选环境变量：BASE_URL（默认 http://localhost:4399/）、ONLY=day|night。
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

// 优先用本机已下载的 headless shell，其次交给 Playwright 自己找
const pinnedChrome = path.join(
  process.env.HOME,
  ".cache/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-linux64/chrome-headless-shell",
);
const executablePath =
  process.env.CHROME_PATH ?? (fs.existsSync(pinnedChrome) ? pinnedChrome : undefined);

// 每种设备的真实 CSS 视口。设备框里的屏幕尺寸按同一宽高比绘制。
const screens = [
  { key: "laptop", width: 1440, height: 900, touch: false },
  { key: "tablet", width: 1024, height: 1366, touch: true },
  { key: "phone", width: 393, height: 852, touch: true },
];

// 设备框：屏幕内容按 slot 尺寸缩放，尺寸与 screens 的宽高比一致。
const devices = {
  macbook: { slot: [740, 462.5], screen: "laptop" },
  ipad: { slot: [310, 413.7], screen: "tablet" },
  iphone: { slot: [168, 364.3], screen: "phone" },
};

// dev server 才有的界面元素，不该出现在hero图里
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

function stageHtml(theme) {
  const img = (name) =>
    `<img src="screens/${devices[name].screen}-${theme}.png" alt="">`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="../stage.css">
</head>
<body data-theme="${theme}">
<div class="stage">
  <div class="device ipad">
    <div class="frame">
      <div class="bezel"><div class="screen">${img("ipad")}</div></div>
      <div class="camera"></div>
    </div>
  </div>

  <div class="device macbook">
    <div class="lid">
      <div class="bezel"><div class="screen">${img("macbook")}</div></div>
      <div class="camera"></div>
    </div>
    <div class="hinge"></div>
    <div class="base"></div>
  </div>

  <div class="device iphone">
    <div class="frame">
      <div class="bezel"><div class="screen">${img("iphone")}</div></div>
      <div class="island"></div>
      <div class="btn volume-up"></div>
      <div class="btn volume-down"></div>
      <div class="btn power"></div>
    </div>
  </div>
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
      if (!skipCapture) await captureScreen(browser, device, theme);
    }
    await renderStage(browser, theme);
  }
} finally {
  await browser.close();
}
