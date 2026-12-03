# 三又木

[sanyoumu.dev](https://www.sanyoumu.dev/) 是三个项目的统一入口。首页使用静态 HTML 和 CSS，项目路由在 `vercel.json` 中维护。

| 项目 | 入口 | 实现位置 |
| --- | --- | --- |
| 森林餐厅游戏 | [/forest-math#restaurant](https://www.sanyoumu.dev/forest-math#restaurant) | Vercel 的 `sanyoumu-forest-math` 项目 |
| 小海豹游乐场 | [/seal-playground/](https://www.sanyoumu.dev/seal-playground/) | 本仓库的 `public/seal-playground/` |
| 健身 | [/training](https://www.sanyoumu.dev/training) | Vercel 的 `sanyoumu-training` 项目，登录、训练记录和私有媒体由训练站管理 |

`npm run dev` 使用 Python 3 在本机 3000 端口预览首页和海豹游戏。森林餐厅和健身在本地预览中会打开线上入口。旧版海豹试玩地址 `/demo` 也可继续访问。

`npm test` 运行海豹游戏的测试。`npm run build` 用 Node.js 生成可发布的 `out/`，无需安装前端依赖。主站 Vercel 项目沿用 `ai-builders-digest`。
