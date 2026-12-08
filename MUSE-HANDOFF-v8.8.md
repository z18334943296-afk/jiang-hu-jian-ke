# MUSE-HANDOFF-v8.8 — 交给 Codex

- 日期：2026-12-08
- 仓库：`z18334943296-afk/jiang-hu-jian-ke`，分支 `main`
- 当前版本：**v8.8**（BGM 接入；文本 commit `43f09dbdd1b764ce74b5c9c9331b991a0f766952`，mp3 commit `893580a3e5d135ad472eda58af4db2db7387684e`）
- **Toy 仍是 v8.0**（ID `63391377128448`，已发布）。v8.2–v8.8 的全部改动（闭关练剑、新篇章、存档修复、战斗布局、图片分离、音效、BGM）**都没有**同步到 Toy；同步需预览 → 用户确认 → `--yes`，由用户定。

## Muse 已完成（v8.4–v8.8）

- v8.4：天下第一篇存档修复（篇章进度写入存档、中途刷新恢复、落幕结算当场落盘）。
- v8.5：移动端战斗布局改竖屏三段式（顶部敌我气血与架势、中间战报、底部时机条与出剑/格挡同屏；重击/变位/破防提示改浮层；属性详情与江湖见闻进底部抽屉）。
- v8.6：5 张图从代码里分离到 `assets/images/`，`render.js` 1MB → 94KB，画面与数值不变。
- v8.7：程序合成音效（`js/audio.js`，WebAudio 合成、零音频文件；27 处接线；静音开关与弱/中/强三档音量；设置在开始屏与主界面面板区；独立存档键 `jianghu-jianke-audio-v1`）。
- v8.8：接背景音乐 Guzheng Morning（Antti Luode，CC BY 3.0；`assets/audio/guzheng-morning.mp3`，3,476,352 字节）：HTMLAudioElement 循环播放，首次手势后 1.5 秒淡入；音乐开/关与音效开关独立，音量共用三档；切后台暂停、回来从当前进度继续；开始屏底部有授权小字。玩法、数值未动。

## v8.8 验证结果

Playwright 实机 390×844，零页面报错，VERIFY-V88-PASS（20 项全过），见 `PLAYTEST-v8.8.md`。可观测的：首次点按后 BGM 播放（`paused=false`、`currentTime` 在走、音量 0.6、`loop=true`）；音乐开关关→停、开→从当前进度继续；音效静音不影响音乐；三档音量 0.3/1.0/0.6 均作用于 BGM；开关状态刷新后保留；切后台暂停、回来恢复。回归：v8.7 音效、v8.6 横幅、v8.5 战斗一屏、v8.4 新篇章代码均 intact；除 `audio.js`/`render.js`/`data.js` 外其余 9 个文件与线上 v8.7 字节一致。

## 未验证项

- 真机听测：音色、响度平衡、三档音量、微信 WebView 自动播放策略、3:37 循环衔接点，均需用户在手机上实听验收；浏览器无法听声。
- 3.5MB 文件弱网加载耗时未测。

## 留给 Codex 的事（按原计划）

1. **第 4 项：关键流程回归测试**——可重复的测试（超越 `node --check`），覆盖新开一世、三章首选路、旧存档不重新选路、捷径代价与结果、押镖取消/弃镖与章节结算、章节门槛、练剑验关成绩与奖励、闭关练剑的允许阶段、清仇家解锁论剑、三场论剑进新篇章、三结局的称号/传承/墓志铭/刷新恢复。固定随机种子与构造角色可以，但要注明；正常随机游玩、调试辅助、直接结算调用、统计模拟要分开记录。保持普通脚本/全局结构，不要为加测试强行迁 ES 模块/Vite。
2. **待定决策（等用户点头再做）**：破防后指针冻结修复（`combat.js` 的 `strike()` 返回时没重启 needle，一处 `startNeedle()` 调用）；Toy 同步 v8.2–v8.8（预览 → 确认 → `--yes`）；美工试做（见下「美工提案」一节；先 1 张战斗背景 + 赵横立绘探路，通过后再补其余 4 张）。
3. **已知小现象（调试专用，真机流程碰不到）**：`debugJumpToChapter(0)` 回第 1 章后 `run.roadDone` 仍为 `true`，路线屏一直显示“已走完”；由 Codex 判断是否修。
4. 不要同时调敌强、丹价、武器价、初始银两、门派供奉收入等多项数值；先记录普通角色的资源流与卡点。

## 美工提案（已调研，2026-12-08；待用户决定先做 2 张还是一次 6 张）

**生成新图仍未获批准，不要自行生成。**以下只是调研后的建议，供用户定夺；probe 目录 `~/workspace/jianghu-art-probe/` 已建（空），尚未生成任何图。

### 风格锚（已目视现有 5 张）
- `start-hero.webp`（900×1800）与 4 张横幅（1200×600，客栈 1200×675）风格统一：水墨 + 米色旧宣纸底、单处红点缀（剑穗/红绸）、疏朗留白、远山雾气。
- 新图沿用同一风格句，生成时附一张现有横幅做风格参考图；不要另起一套。

### 清单（不变，总计 ≤1MB）
- 1 张华山论剑擂台背景 780×1040；4 张敌方半身像 赵横/沈孤鸿/裴千钧/柳飞烟 600×900 透明底；1 张通用章节题图 1200×600。
- 体积估算：人像约 60–150KB/张 + 背景约 150–200KB + 题图约 150KB ≈ 700–900KB，可行；超了就把题图缩到 1000px 宽或降 q 到 75。

### 生成路线（调研结论）
- **主用 Gemini Nano Banana 2.1（Google AI Studio 免费层，用户 2026-12-08 刚领到）**：一致性最强，支持多张参考图（官方称最多 14 张）；做法是先定一张“主肖像”，之后每张附主肖像 + 现有横幅做参考 + 一段固定身份描述（只写面部、发型、发色、体型，不写背景衣服），一次只改一个变量，定期回锚到主肖像，忌逐帧改图（会漂移）。免费额度口径有冲突：Gemini App 约 20 张/天，AI Studio API 免费层另有称约 500 张/天——6 张需求两种口径都够，以 AI Studio 里实际显示为准；超额约 $0.034/张。
- **备选 fal.ai Seedream 5.5**：原生支持 `background=transparent` 输出真 alpha PNG（含发丝、烟雾半透明边缘），无需抠图，$0.03/张；账号上 12 张是余额不是月供，用完即按量付费。FLUX LoRA 锁定角色最强（花约 $2 训一个触发词即出同一人），但 Flux Dev 权重是非商业许可，慎用；Schnell 为 Apache 2.0。
- Runable 不是生图工具，不用。

### 透明底流程（Gemini 无原生透明输出）
- 生成时用纯色浅底（米白/浅灰），不要复杂背景——抠图质量七成取决于原图背景干净。
- `rembg`（开源 MIT，本地免费无限量）：人像用 `u2net_human_seg` 模型，最高质量用 `birefnet-general`；输出 RGBA PNG/WebP，支持批量。
- 转 WebP 保 alpha：`cwebp -q 80 -alpha_q 90 -m 6`（或 Pillow `quality=80`，alpha 自动保留）；同像素比 PNG 小 60–90%。
- 弱点在发丝/松散笔触边缘（rembg 会切成“头盔状”）：生成时让人像头发束紧、边缘干净；抠不干净的单张改走 Seedream 原生透明。

### 放置（已纠正调研初稿）
- **不要把 40–50% 屏高的大立绘塞进 v8.5 三段式战斗壳**：顶部区已 169–172px，用户已定可读性优先，再加立绘会挤掉战报区。
- 推荐：擂台背景 + 敌方半身像放在战前“对阵”闪屏（全尺寸展示，进战斗后回到现有干净战斗壳）；章节题图放在章节引言。战斗内叠加为备选，代价是顶部区再增高，需用户另定。
- 加载：章节加载时预载（`new Image()` 后台预载下一场敌像）、战斗时取缓存；首屏不全量下；整站图片（含已有 5 张）控制在 2MB 内。

### 授权
- Gemini 不主张生成内容所有权，可商用（免费网页游戏没问题）；每张带不可见 SynthID 水印（**不要试图去除**）；免费层提示词与输出可能被 Google 用于改进模型；鸣谢加一行“部分美术由 AI 生成”即可，无需署名。
- fal/Seedream 输出归用户，无署名要求。AI 生成图在多数司法辖区不能由提示者主张版权——对免费游戏无实际影响；真正的风险是撞脸/撞已有作品，4 张敌方人像用虚构古风造型，避免点名真实历史人物肖像。

### 执行顺序（待批准后）
1. 风格锚定：选 1 张现有横幅 + 写一段固定水墨风格句，作为以后每张图的固定前缀。
2. 先试 1 背景 + 1 赵横（与已启动的 probe 一致），人工看风格是否与现有 5 张搭；只改一处再试。
3. 风格落地后再做其余 4 张。
4. 抠图转码逐张核对大小与发丝边缘；超预算的单张降 q 或改 Seedream 原生透明。
5. 按对阵闪屏接入 + 鸣谢。预估成本 0 元（Gemini 免费额度内；Seedream 备用 1–2 张在 12 张免费额度内）。

### 决策点
- 先做 2 张（推荐，风格落地再做其余）还是一次 6 张。
- 放置：对阵闪屏（推荐）还是战斗内叠加。

### 主要来源
- Nano Banana 一致性流程：https://persenia.com/guides/nano-banana-prompts-for-consistent-ai-persona ；角色表：https://caspelle.com/guides/nano-banana-character-sheet
- Gemini 免费额度：https://www.gptnest.com/best-ai-image-generation-2026/ ；https://dev.to/kawsarlog/google-ai-studio-free-tier-everything-you-get-without-paying-a-single-dollar-31jd
- fal.ai 角色一致性 + 免费层核查：https://fal.ai/learn/tools/ai-character-consistency ；https://www.anchorterminal.com/tools/fal-image
- Seedream 5.5 透明底：https://www.krea.ai/models/seedream-5-5 ；https://www.mitpo.io/blog/seedream-5-5-image-generation-edits-transparent-png-guide
- 透明背景横评：https://kongchang.com/en/articles/do-ai-image-generators-support-transparent-pngs-testing-gemini-and-chatgpt
- rembg 指南：https://blog.lalatendu.info/@lalatenduswain/rembg-u2net-background-removal-guide ；WebP 转码：https://pixozip.com/blog/png-to-webp-conversion-guide
- HTML5 加载预算：https://coderlegion.com/25321/the-load-time-budget-that-decides-whether-anyone-plays-your-web-game
- Gemini 商用条款：https://www.rightshold.com/answers/can-i-use-gemini-output-commercially
