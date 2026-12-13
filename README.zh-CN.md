# Pixel Camp

[在线演示](https://ivanusong.github.io/astro-theme-pixel-camp/) · [建站教程（英文）](https://ivanusong.github.io/astro-theme-pixel-camp/posts/getting-started/) · [English](README.md)

一个用 Three.js 搭建的 Astro 营地主题。打开帐篷读日志，在画架上看相册，翻开背包浏览项目。

| 白天 | 夜晚 |
| :-: | :-: |
| ![白天的营地](docs/day.webp) | ![夜晚的营地](docs/night.webp) |

## 快速开始

准备好 [Node.js 24](https://nodejs.org/) 和 [Bun](https://bun.sh/)。**从模板新建**会得到完整场景源码和示例内容。按提示安装依赖即可。

```sh
bun create astro@latest my-camp --template ivanusong/astro-theme-pixel-camp
cd my-camp
bun run dev
```

<details>
<summary>已有 Astro 7 项目？把主题安装为依赖</summary>

适用于 Astro 7.5.1 及以上的 7.x 版本。你可以只维护内容和配置，后续通过更换版本标签升级主题。

```sh
bun add github:ivanusong/astro-theme-pixel-camp#v1.0.0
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

打开 [src/site.config.ts](src/site.config.ts)。模板用户直接编辑 `defaults` 和中文文案 `chinese`。依赖用户在默认导出里填写要覆盖的字段，数组会整体替换。

| 要改的地方 | 配置字段 |
| --- | --- |
| 站名、标题上方小字、副标题、页面摘要 | `name`、`eyebrow`、`tagline`、`description` |
| 篝火欢迎语和快捷入口 | `hotspots.campfire` 下的 `body`、`links` |
| 帐篷日志和画架相册 | `hotspots.tent`、`hotspots.easel` |
| 个人介绍和联系方式 | `hotspots.person` 下的 `body`、`links` |
| 背包里的项目 | `hotspots.cases.cases`，每张卡片填 `title`、`meta`、`body`，可加 `href` |
| 小狗彩蛋 | `hotspots.dog.body` |
| 版权和页脚链接 | `footer.copyright`、`footer.links` |
| 界面语言和翻译 | `locale`（`en` 或 `zh-CN`）、`translations` |

保留场景对象的键名。导航和悬停提示改 `tip`，面板标题改 `title`。**依赖模式下，设为中文后还需填写场景文案**，例如在默认导出中加入 `hotspots: { tent: { tip: '日志', title: '日志' } }`。文章和作品说明保留原文。

## 写作、相册与发布

```sh
bun run new "第一篇日志" first-post
```

1. **写日志**　在 [src/content/blog/](src/content/blog/) 编辑草稿。命令末尾加 `--bundle` 可把 `index.md` 和配图放在同一目录。填好摘要，删除 `draft: true` 即可发布。
2. **添加作品**　在 [src/content/album/](src/content/album/) 下每组作品建一个目录。按文件名排序，第一张是封面，多张自动组成系列。可用 `index.md` 补充标题和说明。
3. **预览和发布**　运行 `bun run build && bun run preview`，确认后将 `dist/` 上传到静态托管服务。

部分示例文章引用了相册图片。清理时先替换这些文章，再删除示例图片。

[MIT](LICENSE) · [Barlow Condensed 字体许可](src/assets/fonts/OFL.txt)
