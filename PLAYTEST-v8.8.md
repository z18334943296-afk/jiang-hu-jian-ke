# PLAYTEST-v8.8 — 背景音乐 Guzheng Morning

- 日期：2026-12-08
- 版本：v8.8（`GAME_VERSION = "v8.8"`）
- 背景：v8.7 程序合成音效已上线，用户在手机上实听确认音效是有的，但没有 BGM——v8.7 本来就没接 BGM，本版补上。
- 曲子：Guzheng Morning，Antti Luode，CC BY 3.0，via Wikimedia Commons；3,476,352 字节，3:37，128 kbps，44.1kHz，约 63 BPM，首尾近静音、适合循环。
- 授权文字：`Music: "Guzheng Morning" by Antti Luode, CC BY 3.0, via Wikimedia Commons.`——开始屏底部小字（中文呈现）+ 本文件。

## 改了什么

- 新增 `assets/audio/guzheng-morning.mp3`（本地文件，相对路径引用，绝不 base64 内联进 JS；与线上核对：大小 3,476,352 字节，md5 `be8f343f7ce95de441d63bfeee458360`）。
- `js/audio.js`（BGM 部分）：HTMLAudioElement 循环播放，`loop` 开启；只在首次用户手势之后启动（复用 v8.7 的 SFX 解锁路径），启动时 1.5 秒淡入；新增独立的“音乐：开/关”开关，默认开，与音效开关分开；音量与音效共用弱 0.3 / 中 0.6 / 强 1.0 三档；开关状态存进已有独立键 `jianghu-jianke-audio-v1`（加 `musicOn` 字段，v8.7 旧存档无此字段时默认开），不动游戏 SAVE_KEY；切后台（visibilitychange hidden）时暂停，回来时若音乐开着且已解锁则从当前进度继续、淡入 0.8 秒，恢复失败等下一次手势，不报错；关音乐立即停，不留尾音；开音乐时从当前进度继续（不从头），淡入 1.2 秒。
- `js/render.js`：设置行由两个按钮变三个——音效开/关、音量、音乐开/关（开始屏与主界面面板区共用，不放战斗里）；音量按钮只在音效关且音乐也关时才禁用，否则音量还管着音乐；开始屏底部加授权小字。
- `js/data.js`：版本号 → v8.8，一句话版本记录。
- 玩法、数值、存档、篇章、战斗布局、图片一律未动：除 `audio.js`、`render.js`、`data.js` 外，其余 9 个文件（index.html、css/style.css、combat/epilogue/escort/flow/main/practice/state.js）与线上 v8.7 字节一致（md5 核对）。

## 验证（Playwright 实机 390×844，零页面报错，VERIFY-V88-PASS，20 项全过）

脚本：`~/workspace/jianghu-video/verify_v88.py`；截图/日志：`~/workspace/jianghu-video/verify-v88/`。

可观测的：

- 版本徽章 v8.8；开始屏授权小字与三个设置按钮（音效：开 / 音量：中 / 音乐：开）齐全，三按钮一行无溢出、无裁切（实测各宽 114px，行宽 358px）。
- 手势前：`unlocked=false`，无 audio 元素，静默。
- 首次点按后：AudioContext running，BGM 元素创建、`paused=false`、`currentTime` 在走（3 秒时约 2.95 秒）、音量 0.6、`loop=true`、src 为 `./assets/audio/guzheng-morning.mp3`、时长 217.2 秒。
- 音乐关 → 立即停，`currentTime` 冻结（0.6 秒内只走 0.002 秒）；音乐开 → 从冻结处继续，2.5 秒后走到 5.73 秒。
- 音效静音后 BGM 继续播（两开关独立）；音量弱/强/中三档对应 BGM 音量 0.3 / 1.0 / 0.6。
- 音乐关的状态刷新后保留（按钮显示“音乐：关”）；再开后下一次手势即恢复播放。
- 切后台暂停、回来恢复（用 visibilitychange 事件模拟）。
- 回归：v8.7 音效方法（hit/block/chapterClear）仍触发无报错；v8.6 开始页横幅 900×1800 正常加载；v8.5 战斗三段式一屏（shell 高 844 = 视口高，无页面滚动，出剑按钮与时机条在）；v8.4 新篇章代码 intact（`validateEpilogue` 与 `startEpilogue` 均为 function，state.js 仍持久化 epilogue）。
- 本地 mp3 返回 200，Content-Length 3,476,352。

一个核查说明：首轮验证里 `zero_failed_requests` 曾报 mp3 一条失败，复查是翻页刷新时浏览器取消了进行中的 mp3 请求（`net::ERR_ABORTED`，导航取消的正常现象），mp3 本身始终 200 且正常播放；脚本已排除这类取消项后重跑全过。

## 未验证（需用户在手机上实听验收）

- 浏览器听不见声音：音色、响度平衡、三档音量在手机扬声器上是否合适、微信 WebView 的自动播放策略均未验证。
- 循环衔接点（约 3:37 处首尾衔接是否平滑）未实测——曲子首尾近静音是按元数据与波形判断的。
- 3.5MB 文件在弱网下的首次加载耗时未测。

## 发版记录

- 二进制先行：`assets/audio/guzheng-morning.mp3` 经 GitHub 网页上传（push-files 只收文本，推不上去），commit `893580a3e5d135ad472eda58af4db2db7387684e`，远端大小与本地 3,476,352 字节一致后，再推文本文件。
- 文本推送：`js/audio.js`、`js/render.js`、`js/data.js`、`PLAYTEST-v8.8.md`（commit `43f09dbdd1b764ce74b5c9c9331b991a0f766952`）。
- Pages 验证通过：`GAME_VERSION = "v8.8"`，`assets/audio/guzheng-morning.mp3` 返回 200 且大小 3,476,352 字节，`js/data.js`/`js/audio.js`/`js/render.js` 与本地 md5 字节一致，`PLAYTEST-v8.8.md` 返回 200。
