# PLAYTEST-v8.7 — 程序合成音效 + 设置

- 版本：v8.7（基线 v8.6，commit `380b8f2d`）
- 日期：2026-12-08
- 改动性质：只加音效与设置；**数值、玩法、存档、篇章逻辑、战斗布局、图片均未动；不接 BGM，零音频文件**。
- 验证：Playwright 实机（390×844，Chromium headless），零页面报错。浏览器听不见声音，验的是状态与行为，**不声称听过**。

## 改了什么

- 新增 `js/audio.js`（全局 `var SFX`，普通脚本；`index.html` 在 `state.js` 之后、`flow.js` 之前引入）。
  - 一个共享 `AudioContext`（`latencyHint:"interactive"`），链路 `AudioContext → masterGain → DynamicsCompressor → destination`；预建 1 秒白噪 buffer 复用。
  - 内部 helper `tone`（滑音振荡器）+ `noise`（滤波噪声）；全部音效由两者组合。
  - 对外 API：`unlock / isReady / isMuted / toggleMute / setMuted / volume / cycleVolume / setVolume / hit / crit / miss / block / blockCore / hurt / guardBreak / win / lose / fled / combatStart / chapterClear / roadDone / gatePass / heal / click`。每个方法在静音、未解锁或 `AudioContext` 不可用时静默返回、绝不抛错。
  - 参考配方（每声 0.04–0.5s，音高抖动 ±10%）：命中 sine 180→70Hz 下滑闷响 + 带通噪声；格挡 triangle 2093/2960Hz 双音；破防 sawtooth 800→100Hz 下滑 + 噪声 + 重闷响；出关五声音阶琶音 523→587→659→784→880Hz；其余按同类配方类推。
  - 自动播放：加载时不建 `AudioContext`；首次用户手势（`pointerdown` 捕获）同步创建并 `resume()`，中间无 `await`/`setTimeout`；成功后播一个采样静音引子。每次发声前检查 `ctx.state==="running"`，否则直接返回、不事后补播。`visibilitychange` 时挂起，回来时尝试 `resume`，失败等下一次手势。并发上限 8 个节点；同音 40ms 内节流；每次发声新建节点、用完即停；每声最多 3 层；不用卷积、延迟、分析器；`AudioContext` 不可用时整个模块退化为 no-op。
- 设置：静音开关（默认开音效）+ 三档音量 弱 0.3 / 中 0.6 / 强 1.0（默认中）。独立 localStorage 键 `jianghu-jianke-audio-v1` 存 JSON，不用游戏 `SAVE_KEY`；改动立即写回。入口在开始屏（`#start-audio-mute` / `#start-audio-vol`）与主界面面板区（`#main-audio-mute` / `#main-audio-vol`），**不在战斗里**；按钮文字显示当前状态，如“音效：开 · 中”；静音时音量按钮禁用。
- 接线点（共 27 处 `SFX.` 调用，`js/audio.js` 自身除外）：
  - 战斗 `js/combat.js`：`startCombat` → `combatStart`；`strike` → 按命中质量 `crit` / `hit` / `miss`，破防 → `guardBreak`；`resolveDefend` → `blockCore`（格挡核心）/ `block` / `hurt`（没挡住、挡早、挡迟）；`finish` → `win` / `lose` / `fled`；服丹 → `heal`；撤退失败挨打 → `hurt`（致命则由 `finish` 响败音，不重复）。
  - 结局 `js/flow.js`：`endRun`（唯一结局出口）→ 胜（天下第一或新篇章结局）响 `win`，非战斗败响 `lose`；战斗败由 `finish` 响过，`endRun` 不重复（`S.combat` 存在时跳过）。`startCombat` → `combatStart`。
  - 出关 `js/render.js` `clearChapter`：非末章 → `chapterClear`；第 8 章走完 → `roadDone`。`consumeRouteStep` 路线走完翻门槛 → `roadDone`；捷径走完最后一段 → `roadDone`。
  - 练剑 `js/practice.js`：`showTap` → 按命中质量 `crit` / `hit` / `miss`；`showFinish` → 验关通过 `gatePass`，普通/闭关练完 `win`，验关失败不响（收功时 `endRun` 响败音）。
  - 押镖 `js/escort.js`：`deliverJourney` → 计入门槛 `gatePass`，否则 `win`。
  - 新篇章 `js/epilogue.js`：`startEpilogue`（夺魁入篇）→ `chapterClear`。
  - 设置按钮 → `toggleMute` / `cycleVolume` 后响 `click`。
  - 明确不接：`render()`、`applyOutcome()`、`makeNeedle()`、任何逐帧回调（静态核对：三者函数体内 `SFX.` 调用均为 0）。

## 验证结果（可观测的）

脚本：`~/workspace/jianghu-video/verify_v87.py`（主流程）+ `verify-v87-supp.py`（落空/挨打/撤退补测）。方法：给 `SFX` 方法加探针计数 + 给 `AudioContext.prototype.createOscillator` 加计数（振荡器创建数 = 真正发声的证明，不只是方法被调用）；`SFX._state()` 读内部状态。**主流程 VERIFY-V87-PASS，补测 VERIFY-V87-SUPP-PASS，零页面报错。**

| 检查 | 结果 |
|---|---|
| `GAME_VERSION = "v8.7"`，`SFX` 对象存在，无 `<audio>` 元素 | 通过 |
| 未解锁前：全部 17 个方法逐一调用，不抛错；`unlocked=false`，`ctxState="none"` | 通过 |
| 首次点按后：`unlocked=true`，`ctxState="running"` | 通过 |
| 静音：调用 `hit/win/chapterClear`，振荡器创建数 0（0 → 0），即确实没发声；静音开关文字变“音效：关”，音量按钮禁用 | 通过 |
| 取消静音后恢复“音效：开” | 通过 |
| 音量循环 中 → 强 → 弱 → 中；`localStorage["jianghu-jianke-audio-v1"] = {"muted":false,"vol":2}`（强档时）；刷新后仍为“音量：强” | 通过 |
| 同音节流：5 次快速 `hit()` 只创建 1 个振荡器；隔 300ms 再调创建 1 个 | 通过 |
| 开始屏与主界面均有设置按钮，默认“音效：开 / 音量：中” | 通过 |
| `roadDone`：第 8 章出关（`clearChapter`）1 次；`consumeRouteStep` 路线走完 1 次 | 通过（计数 roadDone=2） |
| `chapterClear`：调试跳章（经 `clearChapter`）1 次；第 1 章出关按钮 1 次 | 通过（计数 chapterClear=2） |
| 练剑：3 次出剑 `crit`×3；收功 `win`；验关练剑（成绩 90 ≥ 达标线 56）`gatePass` | 通过 |
| 战斗：`combatStart`×1；出剑 `crit`×8、`hit`×4；`blockCore`×4、`block`×1、`guardBreak`×1；服丹 `heal`×1；打赢 `win` | 通过（真实对局，`fight_py` 驱动） |
| 押镖送达（构造 journey 状态，`seg=segs` 后调 `journeyTravelDone`）：`win` | 通过 |
| 战斗死亡（构造 HP=5 挨一击致死）：`lose` 恰好 +1（`finish` 响过，`endRun` 不重复） | 通过 |
| 非战斗死亡（`applyOutcome({hp:-99999})`）：`lose` 恰好 +1 | 通过 |
| 落空/挨打/撤退（补测）：`miss`×1、`hurt`×1、`fled`×1 | 通过 |
| `visibilitychange`（桩 `document.hidden` + 派发事件）：切后台 `ctxState="suspended"`，回来恢复 `"running"` | 通过 |
| 回归 v8.6：开始页横幅 `start-hero` 图片 `naturalWidth > 0` | 通过 |
| 回归 v8.4：构造含 `epilogue {path:"sect", beat:1}` 的存档并刷新，恢复到新篇章屏（开宗立派） | 通过 |
| 回归 v8.5：战斗布局三段式，顶部区 172px，无页面滚动，抽屉按钮在 | 通过 |

## 未验证项（需用户在真机上验收）

- **听测**：浏览器无法听声。音色、响度平衡、各声之间是否协调、弱/中/强三档在手机上是否合适、iPhone 与安卓及微信内 WebView 的自动播放策略，都**没有**数值验证。请用户发版后在手机上实听验收。
- `fled` 的逃跑成功率（代码 45% + 身法/出身/天赋加成）只测了触发，未做统计。
- 并发上限 8 节点、每声最多 3 层是代码上限，未做压力实测（正常玩法同时发声远不到 8 个）。
- `AudioContext` 不可用环境的退化（no-op）是代码路径，未在无音频设备/禁用 WebAudio 的浏览器里实测（headless Chromium 有 `AudioContext`，`hasAudioContext=true`）。

## 备注（给 Codex）

- 验证中发现一个**与 v8.7 无关**的调试路径现象：`debugJumpToChapter(0)` 经 `clearChapter()` 回第 1 章后，`run.roadDone` 仍为 `true`（`clearChapter` 的非末章分支不复位它；真机流程不会回跳，只有调试跳章会遇到）。当时路线屏会一直显示“已走完”而不出关口卡。验证脚本里按第 1 章正常不变量把 `roadDone` 复位后继续。是否要在 `clearChapter` 非末章分支里加 `run.roadDone = false`，留给 Codex 判断（不属于本次任务，不改玩法）。
- `verify_v87.py` 里 `to_road_done` 后的练剑/验关、战斗、押镖、死亡探针有少量构造状态（HP=5、押镖 journey 对象、`stepsLeft=1`），日志里已注明；其余均为真实 UI 流程。
- `js/audio.js` 用了 `AudioContext` 原型探测的 `_state()` 只供调试/验证，游戏逻辑不依赖它。
