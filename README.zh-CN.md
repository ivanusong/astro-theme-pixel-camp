# Pixel Camp

[English](README.md) | 简体中文

用 Astro 7.5.1 和 Three.js 搭建静态个人站。拖动营地探索日志、相册和项目，支持昼夜切换、环境音和中英文界面。在线演示见仓库 About 栏。

| 白天 | 夜晚 |
| :-: | :-: |
| ![白天的营地](docs/day.webp) | ![夜晚的营地](docs/night.webp) |

## 安装

推荐使用 Node.js 24。把 `OWNER` 换成 GitHub 仓库所有者的名称，选一种方式创建项目并按提示安装依赖。

```sh
bun create astro@latest my-camp --template OWNER/astro-theme-pixel-camp
cd my-camp
bun run dev
```

或使用 npm：

```sh
npm create astro@latest my-camp -- --template OWNER/astro-theme-pixel-camp
cd my-camp
npm run dev
```

已有源码时，在仓库根目录执行 `bun install && bun run dev`（npm 同理）。文章可以手写；`new` 脚本需要 Bun。

## 只维护自己的内容

已有 Astro 7.5 项目时，也可以直接安装主题，跳过上面的模板创建步骤。将 `OWNER` 换成仓库所有者。

```sh
bun add github:OWNER/astro-theme-pixel-camp#v1.0.0
```

| 文件 | 内容 |
| --- | --- |
| `astro.config.mjs` | `import pixelCamp from 'astro-theme-pixel-camp'; export default { integrations: [pixelCamp()] };` |
| `src/content.config.ts` | `export { collections } from 'astro-theme-pixel-camp/content';` |
| `src/site.config.ts` | `export default { name: 'My Camp', locale: 'zh-CN' };` |

主题提供首页、日志、相册路由和 MDX，移除与它们冲突的本地页面和重复的 MDX 集成。只写需要覆盖的配置，数组整体替换。将 `"new": "pixel-camp-new"` 加入 `package.json` 的 `scripts` 即可使用下文的新建命令。更新时指定新的版本标签并提交锁文件。

## 换成自己的内容

在 [src/site.config.ts](src/site.config.ts) 的默认导出中配置站点。保留六个场景对象的键名，它们负责把点击操作关联到对应面板。

| 要改的内容 | 配置位置 | 修改方法 |
| --- | --- | --- |
| 站点身份 | `name`、`eyebrow`、`tagline`、`description` | 依次是站名、标题上方小字、副标题和页面摘要 |
| 篝火 | `hotspots.campfire` | 在 `body` 里按段写欢迎语，用 `links` 引导访客 |
| 日志 | `hotspots.tent` | 改入口文案，文章放在 [blog](src/content/blog/) |
| 关于 | `hotspots.person` | 在 `body` 写个人介绍，在 `links` 放联系方式 |
| 项目 | `hotspots.cases.cases` | 每个项目填写 `title`、`meta`、`body`，加 `href` 让卡片可点击 |
| 相册 | `hotspots.easel` | 改入口文案，作品放在 [album](src/content/album/) |
| 小狗 | `hotspots.dog` | 改 `title` 和 `body`，自定义彩蛋 |
| 页脚 | `footer.copyright` 和 `footer.links` | 每个链接填 `label`、`href`，可选图标 `github`、`x`、`astro` 或 `sspai` |

每个对象的 `label` 是悬停名称，`tip` 是提示语，也决定顶部四个板块的导航名。`kicker` 和 `title` 分别控制面板眉题和标题。`links` 支持站内跳转 `{ label: '读日志', hotspot: 'tent' }` 和外链 `{ label: '联系我', href: 'mailto:hello@example.com' }`。

用 `locale` 设置默认语言（`en` 或 `zh-CN`）。`detectLanguage: true` 让初次访问跟随浏览器。同一文件中的 `translations` 可按语言覆盖字段，例如 `translations: { en: { hotspots: { tent: { tip: 'Journal' } } } }`。首页导航 `nav.home` 和按钮文字在 [src/i18n.js](src/i18n.js)。

默认 GitHub 和 X 链接从根目录 `.env` 的 `PUBLIC_REPO_URL`、`PUBLIC_X_URL` 读取，留空会隐藏。也可以直接在 `footer.links` 填写网址。

## 写作

```sh
bun run new "A quiet morning" quiet-morning
bun run new "Sketches from the trail" trail-sketches --bundle
```

第一条创建按日期命名的 Markdown 文件；`--bundle` 创建带 `index.md` 的文件夹，方便放本地图片。填写 frontmatter（`title`、`description`、`pubDate`，可选 `updatedDate`、`heroImage`、`draft`），准备发布时删除 `draft: true`。草稿只在开发环境出现。唯一的 `slug` 可让 URL 保持稳定。`src/content/blog/` 下也支持 Markdown 与 MDX。

## 相册

在 `src/content/album/` 下新建文件夹，放入 WebP、PNG、JPEG 或 AVIF 图片。文件名自然排序后的第一张作为封面，多张组成系列；文件名会作为替代文本。可选的 `index.md` 用于填写说明，以及 `title`、`order`、`date` 三个字段。

## 部署

```sh
bun run build
bun run preview
```

把 `dist/` 部署到启用了目录索引的静态托管服务即可。`SITE_BASE` 用于子路径，`ASSETS_BASE_URL` 用于把资源放到 CDN。在 **Settings → Pages** 选择 **GitHub Actions**，推送到 `main` 即可发布。工作流自动设置仓库地址和子路径，X 链接取自 Actions 变量 `DEMO_X_URL`。

## 许可证

[MIT](LICENSE)。内置的 Barlow Condensed 字体采用 [SIL Open Font License](src/assets/fonts/OFL.txt)。
