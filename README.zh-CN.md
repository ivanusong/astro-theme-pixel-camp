# Pixel Camp

[在线演示](https://ivanusong.github.io/astro-theme-pixel-camp/) · [建站教程（英文）](https://ivanusong.github.io/astro-theme-pixel-camp/posts/getting-started/) · [English](README.md)

一个用 Three.js 搭建的 Astro 营地主题。打开帐篷读日志，在画架上看相册，翻开背包浏览项目。

https://github.com/user-attachments/assets/353b7b7f-4b41-41c6-87d3-847c79871d31

| 白天 | 夜晚 |
| :-: | :-: |
| ![白天的营地](docs/day.png) | ![夜晚的营地](docs/night.png) |

## 快速开始

准备好 [Node.js 24](https://nodejs.org/)（支持 `npm`、`pnpm` 或 [Bun](https://bun.sh/)）。**从模板新建**会得到完整场景源码和示例内容。按提示安装依赖即可。

```sh
npm create astro@latest my-camp -- --template ivanusong/astro-theme-pixel-camp
cd my-camp
npm run dev
```

<details>
<summary>已有 Astro 7 项目？把主题安装为依赖</summary>

适用于 Astro 7.5.1 及以上的 7.x 版本。你可以只维护内容和配置，后续通过更换版本标签升级主题。

```sh
npm install github:ivanusong/astro-theme-pixel-camp#v1.0.2
```

将下表配置合并到已有项目中。主题提供首页、`/posts/`、`/album/`、对应的详情页和 MDX，请移除冲突的页面及重复的 MDX 集成。

| 文件 | 最小配置 |
| --- | --- |
| `astro.config.mjs` | `import camp from 'astro-theme-pixel-camp'; export default { integrations: [camp()] };` |
| `src/content.config.ts` | `export { collections } from 'astro-theme-pixel-camp/content';` |
| `src/site.config.ts` | `export default { name: '我的营地', locale: 'zh-CN' };` |
| `package.json` → `scripts` | `"new": "pixel-camp-new"` |

</details>

## 配置站点

打开 [src/site.config.ts](src/site.config.ts)，直接修改默认导出的字段即可（模板与依赖模式写法一致）。未填写的字段会自动沿用当前 `locale` 的主题内置默认文案，数组会整体替换。

| 要改的地方 | 配置字段 |
| --- | --- |
| 站名、标题上方小字、副标题、页面摘要 | `name`、`eyebrow`、`tagline`、`description` |
| 篝火欢迎语和快捷入口 | `hotspots.campfire` 下的 `body`、`links` |
| 帐篷日志和画架相册 | `hotspots.tent`、`hotspots.easel` |
| 个人介绍和联系方式 | `hotspots.person` 下的 `body`、`links` |
| 背包里的项目 | 顶层 `projects` 列表，每项只需填名称 `title`，链接 `href` 和简介 `description` 可选。 |
| 小狗彩蛋 | `hotspots.dog.body` |
| 版权和页脚链接 | `footer.copyright`、`footer.links` |
| 界面语言与可选双语切换 | `locale`（`en` 或 `zh-CN`）、任意字段内联 `{ 'zh-CN': '...', en: '...' }` 或 `locales` |

保留场景对象的键名。改 `tip` 会同时更新导航、悬停提示和面板标题（如需区分可单独写 `title`）。站点默认单语且不显示语言切换按钮，设 `locale: 'zh-CN'` 即可零翻译上手；需要双语切换时，只需在任意字段使用内联多语对象或设置 `locales`。文章和作品说明保留原文。

## 写作、相册与发布

```sh
npm run new -- "第一篇日志" first-post
```

1. **写日志**　在 [src/content/blog/](src/content/blog/) 编辑草稿。默认创建带 `index.md` 的文章目录，方便就近存放配图和附件（如需单文件 `.md`，命令末尾加 `--file`）。省略 `slug` 时可自动生成（配置 `PIXEL_CAMP_LLM_API_KEY` 或 `OPENAI_API_KEY`，以及可选的 `*_BASE_URL`、`*_MODEL`，即可通过 OpenAI 兼容接口将中文标题翻译并提炼为英文 slug）。填好摘要，删除 `draft: true` 即可发布。
2. **添加作品**　在 [src/content/album/](src/content/album/) 下每组作品建一个目录。按文件名排序，第一张是封面，多张自动组成系列。可用 `index.md` 补充标题、说明或 `draft: true`。
3. **预览和发布**　运行 `npm run build && npm run preview`，确认后将 `dist/` 上传到静态托管服务。

部分示例文章引用了相册图片。清理时先替换这些文章，再删除示例图片。

[MIT](LICENSE) · [Barlow Condensed 字体许可](src/assets/fonts/OFL.txt)
