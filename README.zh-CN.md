# Pixel Camp

[English](README.md) | 简体中文

一个用 Three.js 互动营地展示日志、相册和项目的 Astro 主题。

| 白天 | 夜晚 |
| :-: | :-: |
| ![白天](docs/day.webp) | ![夜晚](docs/night.webp) |

## 安装

推荐使用 Node.js 24。把 `OWNER` 换成 GitHub 仓库所有者的用户名或组织名。

```sh
bun create astro@latest my-camp --template OWNER/astro-theme-pixel-camp
cd my-camp
bun run dev
```

<details>
<summary>已有 Astro 7 项目（7.5.1 及以上）？</summary>

跳过新建步骤，运行 `bun add github:OWNER/astro-theme-pixel-camp#v1.0.0`。主题已提供首页、日志、相册路由和 MDX，请移除冲突的本地路由和重复的 MDX 集成。

| 文件 | 最小配置 |
| --- | --- |
| `astro.config.mjs` | `import camp from 'astro-theme-pixel-camp'; export default { integrations: [camp()] };` |
| `src/content.config.ts` | `export { collections } from 'astro-theme-pixel-camp/content';` |
| `src/site.config.ts` | `export default { name: '我的营地', locale: 'zh-CN' };` |
| `package.json` → `scripts` | `"new": "pixel-camp-new"` |

</details>

## 配置

编辑 [src/site.config.ts](src/site.config.ts)。保留场景对象的键名，用 `tip` 修改悬停提示和导航名称，用 `title` 修改面板标题。

| 板块 | 配置位置 | 修改内容 |
| --- | --- | --- |
| 站点 | `name`、`eyebrow`、`tagline`、`description` | 站名、标题上方小字、副标题、页面摘要 |
| 篝火 | `hotspots.campfire` | `body` 写欢迎语，`links` 放快捷入口 |
| 日志 | `hotspots.tent` | 日志入口文案 |
| 关于 | `hotspots.person` | `body` 写个人介绍，`links` 放联系方式 |
| 项目 | `hotspots.cases.cases` | 每张卡片填 `title`、`meta`、`body`，可加 `href` |
| 相册 | `hotspots.easel` | 相册入口文案 |
| 小狗 | `hotspots.dog` | `body` 写彩蛋内容 |
| 页脚 | `footer.copyright`、`footer.links` | 版权文字和链接，每个链接填 `label`、`href` |
| 语言 | `locale`、`translations` | 默认语言选 `en` 或 `zh-CN`，按语言覆盖文案 |

## 使用

- **写日志**　把 Markdown 或 MDX 放进 [src/content/blog/](src/content/blog/)。用 `bun run new "第一篇日志" first-post` 创建草稿，加 `--bundle` 可把图片和 `index.md` 放在一起。填好摘要，删除 `draft: true` 即可发布。
- **添加作品**　在 [src/content/album/](src/content/album/) 下为每组作品建一个文件夹。按文件名排序，第一张是封面，多张自动组成系列。可用 `index.md` 补充标题和说明。
- **发布**　运行 `bun run build` 构建，`bun run preview` 预览，最后上传 `dist/`。
