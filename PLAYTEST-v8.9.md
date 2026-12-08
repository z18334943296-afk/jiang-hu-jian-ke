# PLAYTEST-v8.9（美工接入：对阵闪屏 + 战斗擂台底 + 章节题图 + 授权行）

- 版本：v8.9（data.js GAME_VERSION）
- 日期：2026-12-08
- 测试方式：Playwright 实机（Chromium，本地 http.server 8931，`?debug=1`），脚本 `~/workspace/jianghu-video/verify_v89.py`，截图与日志在 `~/workspace/jianghu-video/verify-v89/`（19 张截图 + `verify-v89.log`）
- 发版记录 commit 号：`65f4a6f0d94d795a3a201e2858fc3aa7170368b9`（文本提交；图片先行 commit `96d3ea14079ed6516ab9fcefac5259bbd9428247`）；Pages 验证：GAME_VERSION = "v8.9"，PLAYTEST-v8.9.md 200，6 张新图各 200 且大小与本地一致，js/data.js、js/audio.js、js/render.js、js/versus.js 与本地 md5 字节一致。
- 结果：**43 项检查全部通过，零页面报错，零 HTTP ≥400，零失败请求**（ERR_ABORTED 的媒体分段中止除外，见“说明”）

## 改了什么（只改游戏代码与图片引用）

- 6 张图从 `~/workspace/jianghu-v89-final/` 复制到 `assets/images/`（md5 与任务书一致，合计 551,520 B；未用 `jianghu-art-probe/` 的不稳定版本）：`combat-bg-huashan.webp`（73,464 B）、`chapter-title.webp`（53,676 B）、`zhao-heng.webp`、`shen-gu-hong.webp`、`pei-qian-jun.webp`、`liu-fei-yan.webp`（均为 600×900 RGBA 透明）。
- 新文件 `js/versus.js`：`versusPortraitFor(spec, source, extra)`（赵横：kind boss 且 enemyName 含“赵横”，context 按 source 分“仇家寻仇”/“复仇了结”；三杰：source tournament 按 tourneyIdx 取 `ENEMY_NAMES.boss`，context“华山论剑 · 第 X 阵”；其余 null）、`renderVersus()`、`enterVersusCombat()`。
- `js/flow.js`：`startCombat` 拆成 wrapper + `startCombatNow`；有立绘先置 `S.versus`、`S.screen="versus"` 再 render，`SFX.combatStart()` 留在 `startCombatNow`（闪屏静默，点按进战斗时响）。`handleCombatEnd` 未动。
- `js/render.js`：dispatch 加 `versus` 分支；`renderVersus` 缺 `S.versus` 时回主界面（防刷新死屏）；`renderRoute` 在 `!run.road && !run.route` 时顶部卡片用章节题图横幅（高 9rem、cover，左 46% 叠 HTML 标题“第 X 章 + 章名”，`onerror` 隐藏）；开始屏 BGM 授权行下方加“部分美术由 AI 生成”（11px，`var(--dim)`，居中）。
- `js/combat.js`：`renderCombat` 算 `versusPortraitFor`，有立绘才给 section 加 `has-bg`；普通战斗保持干净壳。
- `js/state.js`：`S` 加 `versus: null`（不入存档，与 `S.combat` 同理）。
- `css/style.css` 末尾 v8.9 一节：`.cb-shell.has-bg` 擂台背景 + 卡片/战报米色衬底（浅 `rgba(244,237,218,.68/.92)`、深 `rgba(29,26,20,.68/.92)`）；`.vs-shell` 全屏擂台底、立绘 `max-height 46vh / max-width 80%`、敌名与引文米色衬底；`.ch-banner-ver` 题图上的版本徽章衬底（见“修掉的两个问题”）。
- `js/data.js`：`GAME_VERSION` → `v8.9`，`VERSION_NOTES` 前置 v8.9 一句，`VERSION_LOG` 加一条。
- `index.html`：`versus.js` 在 `epilogue.js` 之后、`main.js` 之前引入。
- 不动项：数值、玩法、存档结构、篇章、音效（v8.7/v8.8）一律未动；图片只改引用，无 base64 内联（`grep data:image js/` 为空）；未推 GitHub、未动 Toy、未动 B 站。

## 验证结果（可观测）

- 对阵闪屏：赵横（仇家事件 context“仇家寻仇”、复仇了结 context“复仇了结”）、三杰三场（沈孤鸿 / 裴千钧 / 柳飞烟，context“华山论剑 · 第 1/2/3 阵”，名取自 `ENEMY_NAMES.boss`）逐一出现；立绘均为 600×900、屏上实测 259×388 完整显示；背景为 `combat-bg-huashan.webp`；点“出剑迎战”进战斗，`SFX.combatStart()` 计数 0→1。截图 `04/06/08-versus-*` 已目视：赵横九环刀半身完整、沈孤鸿白衣半身完整（不是旧版只剩头）、柳飞烟红衣、脸清晰可见（不是探路目录里脸发黑的版本）。
- 闪屏与战斗首条战报同为 `spec.intro`，是**刻意保留的连续性**（闪屏引文 → 开打同一句），不是重复 bug。
- 普通战斗无闪屏、无擂台底：山贼（bandit）、同门切磋（duel friendly）、押镖劫道成名高手（elite）三路均直接开打，`has-bg` 为 false。
- 章节题图：第 1 章选路屏显示（1200×600，屏上 324×144，左留白处“第 1 章 / 初入江湖”可读）；选一条路后不再出现，恢复原 h2 标题行。
- 战斗底 + 衬底：390×844 / 390×667 / 360×640 三档下，气血、架势、战报、时机条、出剑/疗伤丹/撤退按钮全部一屏内可见（`scrollHeight == viewport`，按钮 bottom 在视口内）；战报区计算背景 `rgba(244,237,218,.92)`、卡片 `rgba(244,237,218,.68)`；衬底未遮按钮。取舍结论：**背景保留**——三档均可读，无需降级为只留闪屏。
- 刷新落在闪屏上不死屏：闪屏中刷新后回到开始屏（“继续闯荡”），无闪屏残留。
- 回归：v8.7 音效——实机出剑一次，`SFX.hit` 计数 1；v8.8 BGM——手势后 `bgmPaused: false`、`bgmTime` 推进（2.27s→3.80s），开关关（paused true）再开（paused false，从当前进度继续）；v8.5 战斗一屏（三档 scrollHeight == vh）；v8.4 新篇章刷新恢复（`startEpilogue` 后刷新，`S.epilogue` 与 `screen="epilogue"` 均恢复）；v8.6 横幅——5 张旧图 HTTP 200 且字节数与本地一致（start-hero 130,278、banner-duel 102,900、banner-inn 133,620、banner-wild 154,510、banner-tomb 158,780）；6 张新图 HTTP 200 且字节数与本地一致。
- 零页面报错、零 HTTP ≥400；各改动文件 `node --check` 通过。

## 修掉的两个问题（验证中发现，已修并重测全绿）

1. **CSS 背景图相对路径写错**：初版 `style.css` 写 `url(./assets/images/combat-bg-huashan.webp)`，CSS 文件在 `css/` 下，实际解析成 `/css/assets/images/...` 404，闪屏与战斗底当时无背景（立绘 `<img>` 用 HTML 相对路径，不受影响，始终正常）。已改为 `url(../assets/images/combat-bg-huashan.webp)`，重测后计算背景 URL 为 `/assets/images/combat-bg-huashan.webp`，截图目视背景正常铺底。教训：CSS 里的相对路径以 CSS 文件为准，不是 HTML。
2. **章节题图上的版本徽章对比不足**：金字直接叠在浅色山体上，几乎看不清。已加 `.ch-banner-ver` 米色衬底 pill（深色模式对应深底），重测截图目视“版本 v8.9”清晰。

## 说明

- `requestfailed` 曾报 10 次 `guzheng-morning.mp3`，单独探针确认均为 `net::ERR_ABORTED`——Chromium 在暂停/刷新时中止进行中的媒体分段请求，文件本身可播（`bgmTime` 推进、`bgmBroken: false`、无 HTTP 错误）；属 v8.8 既有行为，与 v8.9 无关。验证脚本已把 `ERR_ABORTED` 排除在失败统计外。
- 战斗出剑按钮监听的是 `pointerdown` 不是 `click`：首轮探针只发 `click` 时出剑未触发（`hit` 计数 0），改发 `pointerdown` + `click` 后命中。这只是探针写法问题，游戏本身无改动。

## 未验证项（须如实写）

- **真机看图（用户手机验收）**：Playwright 截图已由本代理目视（见上），但手机真机上的颜色、亮度、字体渲染未验证，需用户在手机上看一遍。
- **深色模式**：深色衬底写了 `prefers-color-scheme: dark` 分支，但本次实测只跑了浅色模式；深色下战报/闪屏/题图徽章的可读性未实测。
- **真实 Boss 战全流程**：三杰闪屏与进战斗逐一实测，但未完整打赢三场论剑进天下第一篇（只验证了闪屏→开打→刷新回主界面的循环）；论剑阵间结算卡接下一阵闪屏的衔接（`handleCombatEnd` → `startCombat` → wrapper）走的是同一入口，逻辑上会出闪屏，未实打验证。
- **微信内打开**：未验证微信内置浏览器下的图片与字体表现。

## 留给 Codex 的事

- 无新增。本次未发现需 Codex 处理的 v8.9 问题；已知未修复项仍按原计划：破防后针冻结（`combat.js` 需补一次 `startNeedle()`）、`debugJumpToChapter(0)` 后路线屏误显“已走完”。
