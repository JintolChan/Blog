# Jintol 的博客

<img src="./src/assets/images/jintol.jpg" alt="Jintol 的头像" width="144">

> 與你進退也共鳴

我是 Jintol。这里是我的个人博客。

[个人主页](https://jintol.com) · [GitHub](https://github.com/JintolChan) · [X](https://x.com/JintolOfficial)

## 本地运行

使用 Node.js 22.23.4 或更高版本，以及项目指定的 pnpm 10.34.9。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

## 写文章

运行 `pnpm new-post <文件名>` 创建文章，然后在 `src/content/posts/` 中编辑 Markdown。运行 `pnpm build` 生成静态站点，产物位于 `dist/`。

## 项目来源

博客基于 [Astro](https://astro.build/) 和 [Fuwari](https://github.com/saicaca/fuwari) 搭建。查看 [MIT 许可证](./LICENSE)。
