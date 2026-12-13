# Pixel Camp

[English](README.md) | 简体中文

**在线 Demo** — 部署地址见仓库的 About 栏，也可直接打开 [GitHub Pages 部署记录](../../deployments/github-pages)。

Pixel Camp 是一个用于日志、相册与作品集的 Astro 主题，围绕一座可以拖动的 Three.js 体素营地展开。打开帐篷读文章，走到画架看作品，翻看背包里的项目；顶部导航也可以直接前往每一站。

## 白天与夜晚

| 白天 | 夜晚 |
| :-: | :-: |
| ![白天的营地](docs/day.webp) | ![夜色中的同一座营地](docs/night.webp) |

## 功能

- **可探索的营地。** 拖动体素小岛旋转视角，再打开帐篷、画架和背包。六个热点——篝火、帐篷、露营者、背包、画架和狗 Scout——同时提供直接导航。
- **白天与夜晚。** 一键切换，天空、灯光、火光与环境音平滑过渡；偏好减少动态效果的访客会直接看到切换结果。
- **日志与相册。** 支持 Markdown 或 MDX 文章，可标记草稿、填写摘要、使用本地头图，并在文章间前后翻页。相册每组可放一张或多张图片，带缩略图、说明和键盘浏览。
- **混合画幅。** 横幅、方形、竖幅和长图各自保持比例，在网格与详情页都能正确排布。
- **中英双语。** 英文为默认语言，界面可切换为简体中文并记住选择。文章与作品说明保持你写作时使用的语言。
- **纯静态。** `bun run build` 生成可直接托管的文件，不需要服务器、数据库或存储凭据。
- **可访问。** 键盘导航、清晰的焦点样式、ARIA 标签，并尊重减少动态效果的偏好。
- **一个配置文件。** 站点名称、标语、页脚链接和热点文案都在 `src/site.config.ts`；一条命令即可新建文章。

## Demo 内容

十篇示例文章，从短篇随笔到长篇指南：

| 文章 | 展示内容 |
| --- | --- |
| A map of the campsite | 交互场景与操作方式的导览 |
| The last band of light | 带行内色彩表的短篇笔记 |
| Rain on canvas | 安静的散文与细致观察 |
| At Scout’s pace | 与营地狗同行的一段叙事 |
| A pine in six colors | 配色表与绘画笔记并排 |
| The night watch | 以时间戳写成的瞭望日志 |
| Building a Tiny Voxel World | 含多级标题与代码的长篇技术文章 |
| Three Days in the Mountains | 图文混排、带引用的长篇游记 |
| Markdown Style Guide | 表格、列表、代码块与分割线 |
| Getting Started with Pixel Camp | 兼作主题文档的上手教程 |

八组作品、十六幅图片，涵盖横幅、方形、竖幅与长图：

| 作品 | 比例 | 图片数 |
| --- | :-: | :-: |
| Afterglow | 16:9 | 1 |
| Moonrise | 1:1 | 1 |
| High meadow | 3:2 | 1 |
| On the headland | 3:2 | 3 |
| The crossing | 2:3 | 1 |
| Night watch | 9:16 | 1 |
| Four seasons | 1:1 | 4 |
| A day at camp | 横竖混合 | 4 |

最后两组是系列作品，其中混合组同时包含横幅与竖幅，可以一次看到多图缩略图、灯箱和响应式网格的效果。

## 安装

使用 Astro 6 支持的 Node.js 版本。把 `OWNER` 换成托管该主题的账号或组织。选择下面任意一种方式，并在提示时确认安装依赖。

### Bun

```sh
bun create astro@latest my-camp --template OWNER/astro-theme-pixel-camp
cd my-camp
bun run dev
```

### npm

```sh
npm create astro@latest my-camp -- --template OWNER/astro-theme-pixel-camp
cd my-camp
npm run dev
```

### 使用本地代码

如果已经拿到源码，在仓库根目录执行：

```sh
bun install
bun run dev
```

下面的新建文章脚本需要 Bun；你也可以直接用 Markdown 或 MDX 撰写。

## 定制营地

- 编辑 `src/site.config.ts`，修改站点名称、描述、页脚链接和六个可交互对象。请保持热点键名不变，它们需要与场景中的对象对应。
- 设置 `PUBLIC_REPO_URL` 和 `PUBLIC_X_URL` 以显示可选的页脚链接。GitHub Pages 构建会使用当前仓库地址，X 链接来自可选的 Actions 变量 `DEMO_X_URL`。
- 英文是默认语言，语言开关会记住每位访客的选择。中文的热点翻译在 `src/content.js`，界面文案在 `src/i18n.js`。文章与作品说明保持你写作时使用的语言。
- 用你自己的内容替换 `src/content/blog/` 和 `src/content/album/` 里的示例。

## 写一篇日志

```sh
bun run new "A quiet morning" quiet-morning
bun run new "Sketches from the trail" trail-sketches --bundle
```

第一条命令创建一个按日期命名的 Markdown 文件；第二条命令创建带 `index.md` 的文件夹，方便把图片和正文放在一起。填写摘要，准备好发布时删除 `draft: true`。草稿只在开发环境出现。

也可以在 `src/content/blog/` 下的任意位置直接写 Markdown 或 MDX。

```md
---
title: A quiet morning
description: Watching the mist lift from the lake.
pubDate: 2026-04-04
slug: quiet-morning
---

The first sound was a paddle dipping into the water.
```

填写唯一的 `slug` 后，即使文件移动，文章 URL 仍保持为 `/posts/quiet-morning/`；不填则由 Astro 按相对路径生成。可选字段还有 `updatedDate` 和本地 `heroImage` 路径。

## 添加作品

在 `src/content/album/` 下新建一个适合放在 URL 中的文件夹，放入 WebP、PNG、JPEG 或 AVIF 图片。文件名自然排序后的第一张作为封面，多张图片组成一组系列。请用能说明画面的文件名作为替代文本。

可选的 `index.md` 用于填写作品说明，以及 `title`、`order`、`date` 三个 frontmatter 字段。`order` 越小越靠前，其次按日期从新到旧排列。

## 发布

```sh
bun run build
bun run preview
```

把 `dist/` 部署到启用了目录索引的静态托管服务即可，不需要服务器或存储凭据。只有把生成的资源放到独立 CDN 时，才需要设置 `ASSETS_BASE_URL`。

## GitHub Pages

在仓库的 **Settings → Pages** 中把来源设为 **GitHub Actions**。手动运行 **Deploy demo to GitHub Pages**，或向 `main` 推送即可部署。工作流会从 Pages 读取基础路径，因此 fork 后可以使用不同的仓库名；部署到其他子目录时，在构建时把 `SITE_BASE` 设为挂载路径。

工作流还可以从当前仓库注入 `PUBLIC_REPO_URL`，并用 Actions 变量 `DEMO_X_URL` 注入 `PUBLIC_X_URL`，这样别人复制主题时不会带上 Demo 作者的链接。

## 许可证

[MIT](LICENSE)。内置的 Barlow Condensed 字体保留其独立的 [SIL Open Font License](src/assets/fonts/OFL.txt)。Astro 标志来自 [Astro 官方品牌资源](https://astro.build/press/)。
