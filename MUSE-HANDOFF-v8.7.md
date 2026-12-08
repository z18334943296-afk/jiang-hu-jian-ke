# MUSE-HANDOFF-v8.7 — 交给 Codex

- 日期：2026-12-08
- 仓库：`z18334943296-afk/jiang-hu-jian-ke`，分支 `main`
- 当前版本：**v8.7**（commit `3473e3b20323fcdd80e1bee7b60291a53e0cd2b0`）
- **Toy 仍是 v8.0**（ID `63391377128448`，已发布）。v8.2–v8.7 的全部改动（闭关练剑、新篇章、存档修复、战斗布局、图片分离、音效）**都没有**同步到 Toy。同步需要 preview → 用户确认 → `--yes`，用户尚未决定。

## Muse 已完成什么（v8.4–v8.7）

### v8.4 — 新篇章存档修复（commit `4158115`，PLAYTEST-v8.4.md）
- 复现：新篇章任意点刷新丢进度，结算后立即刷新丢结算（传承 0）。
- 修复：`state.js` 存档加 `epilogue` 字段（路径/步数/结果/选择），`epilogue.js` 加 `validateEpilogue()`，`startEpilogue()` 与 `endRun()` 同步保存，结算按钮防重复。
- 验证：三条路径各至少一次中途刷新均原地恢复；旧存档（无 `epilogue` 字段）仍可用；非法路径安全回退。

### v8.5 — 手机竖屏战斗布局（commit `fbed248`，PLAYTEST-v8.5.md）
- 布局/样式-only，无数值与玩法改动：三段式不滚动壳（顶部状态区 / 中部战报 / 底部时序条+操作），重击/变位/破防提示改浮层，详细属性与江湖见闻进抽屉（max 70dvh）。
- 验证：390×844 / 390×667 / 360×640，75 项检查；真实对局见过变位、破防、重击提示，按钮不动；服丹 53 → 93。
- **已知偏差（用户已决定接受）**：顶部区实测 169–172px，高于 ≤130px 设计目标（抽屉按钮 + 格挡数字行保留可见）。用户原话：隐藏后看不清字， readability 优先。不改。

### v8.6 — 图片分离（webp 上传 commit `c438731`，文本推送 commit `380b8f2d`，PLAYTEST-v8.6.md）
- 5 张图从 `js/render.js` 原样落盘到 `assets/images/`（start-hero + 决斗/客栈/野外/剑冢横幅，字节与 SHA256 与基线一致）；`render.js` 1,000,387 → 93,642 B，`data:image` 0 次；只改 5 处 `src` 引用。
- 总包大小不变，不要声称省流量或提速（未实测）。
- 推送时连接器 `push-files` 只收文本，5 个 `.webp` 是经 GitHub 网页上传的。

### v8.7 — 程序合成音效 + 设置（commit `3473e3b`，PLAYTEST-v8.7.md）
- 新增 `js/audio.js`（全局 `var SFX`，普通脚本；`index.html` 在 `state.js` 之后、`flow.js` 之前引入）。WebAudio 程序合成，**零音频文件，不接 BGM**（BGM 曲子用户还没定，接线是另外的事）。
- 一个共享 `AudioContext`（`latencyHint:"interactive"`），链路 `AudioContext → masterGain → DynamicsCompressor → destination`；预建 1 秒白噪 buffer；内部 helper `tone` + `noise`。
- 对外 API：`unlock / isReady / isMuted / toggleMute / setMuted / volume / cycleVolume / setVolume / hit / crit / miss / block / blockCore / hurt / guardBreak / win / lose / fled / combatStart / chapterClear / roadDone / gatePass / heal / click`。每个方法在静音、未解锁或 `AudioContext` 不可用时静默返回、绝不抛错。
- 接线点（27 处，`js/audio.js` 自身除外）：战斗 `strike / resolveDefend / finish / startCombat`、服丹、撤退；`endRun`（唯一结局出口，战斗败由 `finish` 响过的不重复）；`clearChapter`、`consumeRouteStep`、捷径；练剑 `showTap / showFinish`；押镖 `deliverJourney`；新篇章 `startEpilogue`；设置按钮 `click`。**明确不接**：`render()`、`applyOutcome()`、`makeNeedle()`、逐帧回调（已静态核对，三者体内 `SFX.` 调用为 0）。
- 设置：静音开关（默认开）+ 弱 0.3 / 中 0.6 / 强 1.0 三档（默认中）；独立 localStorage 键 `jianghu-jianke-audio-v1`（不用游戏 `SAVE_KEY`）；入口在开始屏与主界面面板区，不在战斗里；按钮文字显示当前状态（如“音效：开 · 中”）。
- 自动播放：加载时不建 `AudioContext`；首次用户手势同步创建并 `resume()`（无 `await`/`setTimeout`）；成功后播一个采样静音引子；每次发声前检查 `ctx.state==="running"`；`visibilitychange` 挂起/恢复；并发上限 8 节点；同音 40ms 节流；每声最多 3 层；不用卷积/延迟/分析器。
- 验证（Playwright 实机 390×844，脚本 `~/workspace/jianghu-video/verify_v87.py` + `verify-v87-supp.py`，**VERIFY-V87-PASS / VERIFY-V87-SUPP-PASS，零页面报错**）：探针计数 + 振荡器创建数（真正发声的证明）+ `SFX._state()`。全部 17 个音效方法都在真实流程里触发过计数（命中/暴击/落空、格挡/格挡核心、破防、胜/败/逃、开战、出关、路成、过关、回血、点击）；静音时振荡器创建数 0；音量循环与刷新持久化通过；同音节流 5 次快速调用只建 1 个振荡器；战斗死亡与非战斗死亡各只响一次败音；切后台挂起、回来恢复；v8.5 布局、v8.4 存档恢复、v8.6 图片回归均通过；Pages 文件与本地字节一致（`data.js` / `audio.js` / `render.js` md5 相同，`GAME_VERSION = "v8.7"`）。
- **浏览器听不见声音，Muse 没有听过**。音色、响度平衡、三档在手机上是否合适、iPhone/安卓/微信 WebView 的策略，均未验证，由用户发版后在手机上实听验收。

## 未验证项（汇总）

- v8.7 听测（见上）。
- `fled` 逃跑成功率只测了触发，未做统计。
- 并发上限 8 节点、每声 3 层是代码上限，未做压力实测。
- `AudioContext` 不可用环境的 no-op 退化是代码路径，未在无音频设备/禁用 WebAudio 的浏览器里实测。
- v8.5：真机（iPhone/Android、微信 WebView）、刘海安全区实际值、横屏、深色模式未验。
- v8.6：Toy 打包实测未做；决斗/客栈/野外横幅内容与 `alt` 文本只做了字节核对，未逐张目视（开始页与剑冢目视过）。
- v8.4：旧存档（v8.2 风格）只做了构造存档恢复，未用真实老玩家存档。

## 留给 Codex 的事

### 1. 第 4 项：关键流程回归测试（优先级最高，用户 2026-12-07 明确留给 Codex）
- 新生命、三种开局路线、旧存档已有路线不重生成；捷径费用只扣一次、跳步与胜/负结果；押镖取消/弃镖、送达计数、按章节结算；第 1 章二选一门槛、第 2–3 章双门槛、第 4 章起险镖门槛；练剑验关成绩与奖励修为分离；闭关练剑只在允许阶段出现；清敌解锁论剑；三场论剑进新篇章；三条新结局的称号、传承、墓志铭与刷新恢复。
- 可用固定随机种子与构造角色，但必须如实注明；普通随机游玩、调试辅助、直接调结算、统计模拟要分开记录。
- 保持普通脚本/全局结构，**不要为了加测试强行迁 ES 模块/Vite**。

### 2. 待定决策（用户未定，不要自行实施）
- **破防针冻结修复**：`combat.js` 里破防后 `strike()` 直接返回、没重启针，针会冻住。真人玩家点“破防之机”提示能打中，不卡死。修复就是一处 `startNeedle()`，等用户明确批准。
- **BGM 选曲与接线**：三首曲子在 `~/workspace/jianghu-game-bgm/`（Antti Luode，CC BY 3.0，128kbps MP3，−16 LUFS）：首选 `guzheng-morning.mp3`《Guzheng Morning》3:37（约 63 BPM，首尾近静音易循环），备选 `senor-guzheng.mp3`（3:42）与 `zheng-zheng-guzheng.mp3`（3:21）。用户还没听、没选。接线方向：古风、慢节奏；本地 bundled 文件；`assets/audio/` 下相对路径，绝不 base64 进 JS；首次交互后才播放。注意：用户在科举游戏里选了 Guzheng Morning，那是另一个游戏的选择，不是江湖的决定。
- **Toy 同步 v8.2+v8.3+v8.4+v8.5+v8.6（+v8.7）**：Toy 仍是 v8.0。同步要 preview → 用户确认 → `--yes`。打包清单见 `~/workspace/goals/jianghu-jianke-public-link-and-playtest-improvements/hidden_files/overnight-research-2026-12-08.md`（Toy 重建清单）：从 GitHub main 最新取包，只含 `index.html + css/ + js/ + assets/`，排除 `.git/`、全部 `.md`、`toy.yaml`、`.DS_Store`；入口 ≤1MB；无根绝对路径与外链；复用 `~/workspace/toy-jianghu/` 的 `poster.jpg`（900×1800）与 `icon.jpg`（512×512）做封面/图标；slug `jiang-hu-jian-ke` 不变，绝不删了重建；`toy mylist` 显示分类为 OTHER（不是 GAME），更新时先确认，不要盲改。
- **美工试做**：6 张图提案（1 张华山论剑擂台战斗背景 780×1040、4 张敌方半身像 赵横/沈孤鸿/裴千钧/柳飞烟 600×900 透明、1 张通用章节题图 1200×600，总计 ≤1MB），建议先做 1 背景 + 1 赵横，风格落地再做其余。用户未在“先做 2 张”与“一次做 6 张”之间做选择；**生成新图未获批准**，只做了 v8.6 的已有图片搬移。不要自行生成。
- **练剑失败重试**：Codex 曾建议失败扣一日/体力后重试、而不是直接结束本世。玩法改动，等用户决定。
- **路线建议 2、3、5**（按章节给节点换主题、长期分支选择、路线记忆）：未选，没有新的用户选择不要实施。
- **数值调优**：先收集普通角色连续游玩的资源流数据再调；不要自行调低安稳/寻常镖拦截率，不要同时动敌方强度、丹价、武器价、初始银两、门派贡献收入。

### 3. 验证中发现的小现象（与 v8.7 无关，留给 Codex 判断）
- `debugJumpToChapter(0)` 经 `clearChapter()` 回第 1 章后，`run.roadDone` 仍为 `true`（`clearChapter` 的非末章分支不复位它；真机流程不会回跳，只有调试跳章会遇到）。当时路线屏一直显示“已走完”而不出关口卡。是否在 `clearChapter` 非末章分支里加 `run.roadDone = false`，请判断。不是本次任务，不改玩法。

## 版本与发布目标对照（不要混淆）
- GitHub main / Pages：v8.7（已验证）。
- Bilibili Toy：v8.0（未同步）。
- Muse 测试版与链接版空间：仍停在 v7.4（v7.5–v8.7 未同步进空间，待定）。
- 仓库保持公开（用户 2026-12-07 决定：等重构评审与 Toy 审核完再说；免费 GitHub Pages 不能从私有仓发布，改私有会断朋友们的链接）。

## 长期维护规则（REFACTOR-PLAN.md）
- 新系统进新文件，绝不合并回单文件；改对应模块，过 `node --check` + 浏览器验证，推 GitHub main，验 Pages（约 90 秒部署滞后），Toy 只走 preview → 用户确认 → `--yes`。
- 同步靠仓库日志（PLAYTEST / HANDOFF 文件），不靠用户传话。
