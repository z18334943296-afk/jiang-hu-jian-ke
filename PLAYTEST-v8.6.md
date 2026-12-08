# PLAYTEST-v8.6 — 图片分离（render.js → assets/images/）

- 版本：v8.6（GitHub main fbed248/v8.5 → c438731（.webp 网页上传）→ 本次文本推送，见文末发版状态）
- 日期：2026-12-08
- 验证方式：Playwright 实机（本地服务器 `http://127.0.0.1:8931/?debug=1`，390×844 为主；脚本 `~/workspace/jianghu-video/verify_v86.py` 与 `verify_v86_phase2.py`，截图与日志在 `~/workspace/jianghu-video/verify-v86/`）
- 结论：**本地验证全部通过（VERIFY-V86-PASS 与 VERIFY-V86-P2-PASS，零页面报错、零失败请求）**；但 5 个 `.webp` 二进制文件无法走连接器 `push-files`（只收 UTF-8 文本），须先经 GitHub 网页上传，文本文件随后推送——见“发版状态”。

## 改了什么

- 新建 `assets/images/`，5 张图原样解码、逐字节落盘，不重编码、不压缩、不改尺寸、不改画面：
  - `assets/images/start-hero.webp`
  - `assets/images/banner-duel.webp`
  - `assets/images/banner-inn.webp`
  - `assets/images/banner-wild.webp`
  - `assets/images/banner-tomb.webp`
- `js/render.js` 只换 5 处 `src` 字符串为 `./assets/images/…`（相对页面 URL；未写 `../assets/`）。逻辑未改：唯一消费点仍是 `renderEvent()`（约 1214–1215 行）读 `BANNERS[x].src`。
- `js/data.js`：版本号 → v8.6，版本记录一句话。
- 未动：任何数值与玩法、存档/篇章逻辑、v8.5 战斗布局、音效、Toy、B 站。
- 提取过程中的一个教训：首次替换把 5 处 `src="…"` 的右引号一起吞掉了（`node --check` 在 `render.js:643` 报 SyntaxError）；已逐处补回引号，9 个 JS 文件全部重新过 `node --check`。

## 字节 / 哈希核对表

| 文件 | 尺寸 | SHA256 前缀 | 尺寸（`file`） | 核对 |
|---|---|---|---|---|
| `assets/images/start-hero.webp` | 130,278 B | `b81ccfbb5037` | 900×1800 WebP | ✓ 与 v8.5 基线一致 |
| `assets/images/banner-duel.webp` | 102,900 B | `11fe99d82655` | 1200×600 WebP | ✓ |
| `assets/images/banner-inn.webp` | 133,620 B | `bf19a94d38c8` | 1200×675 WebP | ✓ |
| `assets/images/banner-wild.webp` | 154,510 B | `5171664070ec` | 1200×600 WebP | ✓ |
| `assets/images/banner-tomb.webp` | 158,780 B | `6bc3a7964b62` | 1200×600 WebP | ✓ |

- 解码后合计 680,088 字节，与基线一致。
- `js/render.js`：1,000,387 字节 → 93,637 字节；其中 `data:image` 出现 0 次（实测 served 文件），`./assets/images/` 引用 5 处。
- 总包大小不变（字节只是从 JS 挪到单独文件），不声称省流量或提速；未测加载时间。

## 验证结果（本地实机，全部通过）

| 检查 | 结果 |
|---|---|
| `GAME_VERSION = "v8.6"` | ✓ |
| served `render.js` 里 `data:image` 0 次，`./assets/images/` 引用 5 处 | ✓ |
| 开始页主横幅从 `./assets/images/start-hero.webp` 加载（natural 900×1800，可见） | ✓ |
| 5 个文件各返回 200 且 `content-type` 含 webp | ✓ |
| 4 张事件横幅逐一实测显示（构造事件）：duel 1200×600、inn 1200×675、wild 1200×600、tomb 1200×600，`src` 均为相对路径 | ✓ |
| 无横幅事件不显示横幅 | ✓ |
| 图片 404 时 `onerror` 隐藏（`display:none`，naturalWidth 0）；缺失文件返回 404 | ✓ |
| v8.5 战斗布局回归：三段式壳在屏、顶部区约 170px、无整页滚动、抽屉可开 | ✓ |
| v8.4 存档回归：真实论剑三胜进新篇章 → 选开宗立派 → 刷新 → 仍在新篇章、路径与 3 个选项都在 | ✓ |
| 页面报错 / 失败请求 | 零 |

- 目视检查：实际看了开始页截图（水墨剑客立于竹林山巅，与 alt 文案相符）与剑冢横幅截图（荒山断剑残锋、乌鸦盘旋，与 alt 文案相符）。其余 3 张（duel/inn/wild）只核了字节、尺寸与加载状态，未逐张目视。
- 过程插曲：第一版验证脚本在 v8.4 回归段失败——脚本中途用 `S.screen='main'` 把未打完的决斗强行切回主界面后，论剑按钮呈禁用态；这是测试脚本走捷径的人为状态，不是游戏 bug。改用全新上下文、按 v8.4 原流程（新命 → 走完路 → 练剑 5 次 → 论剑）重测后通过。

## 未验证项

- **Toy 打包实测**：须走 `toy update` preview 流程，本次不做。
- **GitHub Pages 实测**：待 5 个 `.webp` 先经网页上传、文本文件推送后再验（`GAME_VERSION = "v8.6"`、开始页横幅与一个事件横幅正常显示）。
- 其余 3 张横幅（duel/inn/wild）未逐张目视检查内容与 alt 文案是否相符。

## 发版状态（2026-12-08 11:11 更新：二进制已落地，文本随后推送）

- 5 个 `.webp` 已于 2026-12-08 11:11 经 GitHub 网页上传到 main 的 `assets/images/`（提交 c438731，5 个文件大小与 SHA256 逐一核对一致）。
- 文本文件随后用连接器 `push-files` 推送：`js/render.js`、`js/data.js`、`PLAYTEST-v8.6.md`（源目录 `~/workspace/github-pages-jianghu`；同步记录上一条为 fbed248/v8.5，render.js 与 data.js 的同步基线未被 c438731 触碰，无冲突）。
- Pages 验证待推送后做：`GAME_VERSION = "v8.6"`、开始页横幅与一个事件横幅正常显示；无 404。
