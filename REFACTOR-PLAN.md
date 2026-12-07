# 江湖剑客代码重构方案（拆分 + 长期维护规则）

> 状态：2026-12-07 16:20 起草，16:21 修正。拆分已经推上 main（v8.1，commit `5e003caf`），本方案随后的推送（commit `c4da15a2`）落在它上面。事情经过：拆分执行时用户要求先出方案给 Codex 评审，暂停指令发出时推送命令已发出、本地回显显示 aborted，但实际已落地。**Codex 评审的对象现在是已上线的 v8.1 拆分结果 + 本方案的长期规则**，有修改意见直接改、再推，不用回滚——除非评审发现拆分本身有问题。Muse 与 Codex 通过本仓库的记录同步，不由用户传话。

## 0. 总结：问题、解法、改动清单（速读）

**问题是什么：** v8.0 之前，整个游戏塞在一个 1,159,688 字节的 `index.html` 里。修一个战斗 bug，要从头翻到尾找代码；Muse 和 Codex 同时改，容易互相覆盖；Bilibili Toy 还规定入口 `index.html` 解压后 ≤1MB，单文件超了约 111KB，发布时被迫手工拆出 `game.js`。

**怎么解决：** 按功能拆成多文件（v8.1 已做完并上线），以后新功能按文件归属加，绝不合并回单文件；GitHub Pages 和 Toy 共用同一套源文件，不再手工拆包。

**改动清单：**

- 已完成（v8.1，commit `5e003caf`）：`index.html` 只剩 23 行骨架；样式进 `css/style.css`；逻辑拆成 `js/` 下 8 个文件——`data.js`（数据规则）、`state.js`（存档状态）、`flow.js`（流程）、`render.js`（界面渲染）、`practice.js`（练剑）、`escort.js`（押镖）、`combat.js`（战斗）、`main.js`（启动）。玩法、数值、文案一个字没动；8 个文件全部通过 `node --check`；jsdom 实测新开一世、选路都正常；Pages 已验证返回新版。
- 待 Codex 评审：见 §5 的 6 个问题（要不要上 ES module / Vite、要不要加自动化测试、要不要保留单文件构建产物、Toy 并行期的 update 时机、仓库改私人后 Codex 的读写权限、Muse 空间版是否同步）。
- 以后每次更新：改对应的文件 → 本地 `node --check` + 浏览器实测 → 推 GitHub main → curl 验 Pages（等约 90 秒）→ 需要同步 Toy 时 `toy update`，先预览、用户确认后再加 `--yes`。
- 待补：Toy 上其他作品的文件形态对照（正在查《修仙人生模拟器》的页面引用，结果回来补 §7）。

## 1. 现状

- GitHub 仓库 `z18334943296-afk/jiang-hu-jian-ke`，main 分支，**公开**；Pages 地址 https://z18334943296-afk.github.io/jiang-hu-jian-ke/（朋友分享用这个链接）。
- 游戏当前版本 **v8.0**，单个 `index.html` 1,159,688 字节：
  - `<style>` 约 8.5KB；三段 `<script>`：数据约 44KB、主逻辑约 1MB、练剑+押镖+战斗+启动约 100KB；图片是 5 张 webp data-URI 内嵌在代码里。
  - 三段脚本共享同一个全局作用域，互相直接调用全局函数与变量（如 `S`、`GAME_VERSION`、`renderMain`）。
- Bilibili Toy 已提交审核的是 **v8.0 旧包**（Toy id `63391377128448`，状态 auditing）：手工拆分版 `index.html` 135KB + `game.js` 1.02MB。Toy 审核中的包与 GitHub 当前代码是两份东西，**GitHub 怎么改都不影响这次审核**；Toy 过审后的地址是 https://www.bilibili.com/toy/jiang-hu-jian-ke 。
- Muse 空间版（测试版 `jiang-hu-jian-ke` / 链接版 `jiang-hu-jian-ke-lian-jie-ban`）目前停留在 v7.4，未同步 v7.5–v8.0。

## 2. 目标

- 修 bug 能直接定位到对应文件：改打斗只去战斗文件，改押镖只去押镖文件，不用在 1MB 单文件里从头翻到尾。
- 加玩法不用在单文件里翻找；Muse 与 Codex 改不同文件不冲突。
- Pages 与 Toy 共用同一套源文件，不再手工拆 `game.js`。
- 玩法、数值、文案在这次重构里一律不改，只做结构拆分。

## 3. 拆分方案（本次，v8.0 → v8.1）

| 文件 | 管什么 | 来源 |
|---|---|---|
| `index.html` | 只留页面骨架，按顺序引用下面 8 个 js 文件（相对路径 `./js/...`） | 原文件 HTML 部分 |
| `css/style.css` | 全部样式 | 原 `<style>` 块 |
| `js/data.js` | 游戏数据与规则、版本号、八章路线数据 | 原 script 块 1 |
| `js/state.js` | 状态与本地存档、小工具 | 原 script 块 2 前两节 |
| `js/flow.js` | 游戏流程 | 原 script 块 2“游戏流程”一节 |
| `js/render.js` | 渲染、主界面、行动、路线图与门槛、调试模式、选路与捷径、事件与结算界面 | 原 script 块 2 其余各节 |
| `js/practice.js` | 瀑布练剑 | 原 script 块 3“瀑布练剑”一节 |
| `js/escort.js` | 押镖（多段镖路） | 原 script 块 3“押镖”一节 |
| `js/combat.js` | 战斗（时机决斗） | 原 script 块 3“战斗”一节 |
| `js/main.js` | 启动 | 原 script 块 3“启动”一节 |

原则：

- 全部用普通 `<script src>` 按 data → state → flow → render → practice → escort → combat → main 的顺序加载，**保持全局作用域**；不改任何标识符、不改执行顺序。**这次不上构建工具、不改 ES module**，只做文件拆分。
- 拆分后拼接回去（去掉 script 标签）的 JS 内容必须与原文件三段脚本逐字节一致，唯一例外是版本号一处改动。
- 版本号 v8.0 → **v8.1**（小改走 minor），`GAME_VERSION` 与 `VERSION_NOTES` / `VERSION_LOG` 同步加一条 v8.1 记录，写明“代码按功能拆分成多个文件，玩法、数值、文案不变”。

验证（全部通过才推）：每个 js 文件过 `node --check`；jsdom 或本地 http.server 加载拆分后的 `index.html`，确认正常渲染、显示 v8.1、能新开一世、能看到“选一条路”（官道/山道/暗道）；确认无绝对路径、无外部 http(s) 引用、无 fetch/XHR；推完用 curl 确认 Pages 返回 v8.1（Pages 部署约 90 秒延迟，刚推完看到旧版是正常的，不要反复重推）。

## 4. 以后的更新规则

- 新功能先定归属文件；跨模块的新系统新开文件，并在 `index.html` 里按顺序引用；**禁止把代码合并回单文件**。
- 改动流程：改对应文件 → 本地 `node --check` + 浏览器实测 → 推 GitHub main → curl 验 Pages（等 90 秒）→ 需要时同步 Toy。
- Toy 包 = GitHub 同一套多文件（`index.html` + `css/` + `js/`），入口仍 ≤1MB；Toy 更新用 `toy update <id> <包目录>`，先出预览、用户确认后再加 `--yes` 提交。Toy 审核中的版本与 GitHub 解耦，审核期间 GitHub 可继续改。
- 版本规则：小改 minor，大改 major；每次改版同步 `GAME_VERSION` 与版本记录。
- 分工：Muse 能改的直接改并推 GitHub、写记录；Codex 看仓库记录同步；有争议先写进仓库 md 再动手。

## 5. 请 Codex 思考的问题

1. 普通 script 拆分是否够用，还是这次就上 ES module / Vite？各自的利弊与迁移成本。
2. 是否需要给数值逻辑（押镖概率、门槛、战斗）加自动化测试？测试放哪里、在哪个环节跑？
3. 拆分后 Pages 直接托管多文件即可；是否还需要保留一份构建出的单文件给某些场景？
4. Toy 审核中的 v8.0 旧包与新布局并行期间，`toy update` 的时机与方式是否合适？有没有更好的衔接办法？
5. 仓库将来改私人后，Codex 如何继续读写（权限/认证）？公开分享迁到 Cloudflare Pages 的方案是否可行？（见 §6）
6. Muse 空间版（测试版/链接版）是否也同步到新布局，还是保持现状？

## 6. 与“仓库改私人”的关系（用户 2026-12-07 提问）

- **Toy 不依赖 GitHub 是否公开**：Toy 的包是直接上传的，仓库改私人对 Toy 审核与上架没有影响。
- **GitHub Pages 免费版不能从私人仓库发布**：现在朋友分享的 Pages 链接走的是公开仓库；仓库一改私人，这个链接立刻失效。
- 所以改私人之前要先把公开分享迁走：Cloudflare Pages 免费版可以接私人仓库（*.pages.dev），是已验证过的备选；迁完、确认新链接能玩、确认 Codex 仍可读写仓库之后，再改私人。
- 建议顺序：等本次重构方案定稿、Toy 审核有结果之后，再一起切，不要现在单独改。
- **用户已定（2026-12-07）：保持公开，等重构评审和 Toy 审核完再说。** 在此之前不要改私人、不要迁 Cloudflare Pages。
