# 江湖剑客 · Bilibili Toy 发布记录

## 当前状态（2026-12-07）

- **已提交审核**，Toy id `63391377128448`，状态 `auditing`。
- 作品名：江湖剑客；slug：`jiang-hu-jian-ke`（发布后不可改）；分类 GAME；可见性 public。
- 正式地址（过审后）：https://www.bilibili.com/toy/jiang-hu-jian-ke
- 提交时的预览链接：https://www.bilibili.com/toy/preview/author_YZPQiRjy/index.html
- 账号：Zephyr_JH（uid 2034271903），用官方 `toy` CLI v0.8.1 提交。

## 包体（Toy 专用，和 GitHub Pages 版不同）

- 源码目录：`~/workspace/toy-jianghu/`（不在本仓库里）。
- GitHub Pages 版是单个 index.html（v8.0 约 1.16MB），Toy 规定入口 index.html 解压后 ≤1MB，超了直接拒收（307000），所以 Toy 包把最大的那段逻辑拆成了 `game.js`（约 1.02MB），index.html 只剩约 136KB，相对路径 `./game.js` 引用。其他两段脚本仍内联，执行顺序不变。
- 封面 `poster.jpg`（900×1800）和图标 `icon.jpg`（512×512）都是从游戏里的水墨竹林剑客图转出来的。
- 预检结果：无绝对路径、无外部链接、无外部字体、无登录/支付、无 fetch/XHR；游戏无自由绘制能力，不用开访问者水印。
- Toy 包已在 B 站预览页实测：能打开、不是白屏、版本 v8.0、新开一世、选路三条都正常。刚打开有约 10 秒黑屏加载，之后正常。

## 以后更新 Toy 时

- 改游戏后，重新从 GitHub main 的 index.html 拆出 Toy 包（同一套拆法），用 `toy update 63391377128448 <包目录>`，先出预览、用户确认后再加 `--yes` 提交。slug 保持不变，别走删除-重建。
- GitHub Pages 版和 Toy 包是两份产物：Pages 版保持单文件，Toy 包保持拆分，改完两边都要同步验证。

## v8.1 布局变化（2026-12-07）

- GitHub 版已拆成多文件（`index.html` + `css/style.css` + `js/*.js`，见 `REFACTOR-PLAN.md`）。以后 Toy 包直接用同一套多文件，不再需要手工拆 `game.js`。
- 审核中的仍是 v8.0 旧包（id 63391377128448），不要动它；过审后如需更新，用 `toy update 63391377128448 <新包目录>`，先预览、用户确认后再加 `--yes`。
- `~/workspace/toy-jianghu/` 的本地 Toy 包尚未同步成新布局，更新 Toy 之前先从 GitHub 最新版重建该目录。
