"use strict";
/* ================= 游戏数据与规则（与云存档版一致） ================= */
var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v));};
var rng = Math.random;

/* ================= 版本号（写死在游戏里，随存档一起保存，不能丢） =================
   当前版本：v10.0
   版本号规则：小改动、小 bug、小修复用小数点版本，比如 v4.1、v4.2；
   比较大的改动直接升大版本号，比如 V5、V6、V7、V8。
   每次改版必须同步改这里的 GAME_VERSION，主界面每次进入都显示。 */
var GAME_VERSION = "v10.0";
var DEBUG_MODE = false;
try { DEBUG_MODE = /[?&]debug=1/.test(location.search || "") || localStorage.getItem("jianghu-debug") === "1"; } catch (e) { DEBUG_MODE = /[?&]debug=1/.test(location.search || ""); } /* 调试模式：仅 ?debug=1 开启，正式玩家看不到 */
var VERSION_RULE = "版本号规则：小改动、小 bug、小修复用小数点版本（如 v4.1、v4.2）；比较大的改动直接升大版本号（如 V5、V6、V7、V8）。";
var VERSION_NOTES = "v10.0：剑谱与门派大版本（P0）：①门派招揽门槛 60→40，押镖送达保底、云游加权、门派面板一并改 40；②主界面加「投帖拜山」：拜帖 20 两，入门试一场（本章普通敌，点到为止），赢了入派、输了下章再试，无声望门槛，血刀门仍需侠义≤−10；③《青元剑诀》改 3 张残页集齐即得：第 1 章押镖送达、第 2 章老人请教、第 2 章小镇比武各 1 张（第 2 章主界面「茶棚访老人」「小镇比武」直达，不用靠随机撞奇遇），随机奇遇只作提前获得，剑谱面板显示残页 X/3；④第 3 章瀑布悟剑确定习得《落英剑法》（主界面「瀑布悟剑」直达）；⑤剑谱面板加「进度一览」（残页、招揽名声、剑冢链、大比状态）；⑥修两个 bug：剑谱阶级标签错位（基础显示Ⅰ阶、独孤/万剑显示入门）、招揽弹层中刷新会丢招揽（改在答复时才落盘）；⑦接水墨美工：四派横幅、九本剑谱图标、残页/剑意/轮回图标与大比擂台、万剑悟剑图。P1/P2：九本满级被动二选一、四级职位与贡献商店、三金确定突破、门派大比、叛门追杀、剑冢确定链、四项轮回继承及四派宗风。v9.5：剑谱与门派招揽修好：①主界面加「云游江湖」（体力 -10，不耗日子），奇遇不再只能靠路线节点撞；②奇遇改加权抽取——名声≥60 且无门派时招揽事件权重 ×5，授艺奇遇（神秘老人/残页秘籍/剑冢）未学时权重 ×3；③押镖正常送达、名声到账后，第一次合格送达（名声≥60、无门派、侠义>−20）保底有门派执事在镖局门口等你，只触发一次，婉拒后走云游/路线奇遇；④剑谱卡片改对出处并显示真实门槛与当前进度（落英：悟性 X/6；万剑归宗：剑意 X/4；独孤九剑：剑冢剑术 X/13 或华山剑术 X/20、贡献 X/120）。门槛数值不动（剑冢 13、万剑剑意 4、独孤 120/20 均恢复原值），玩法、数值（伤害/暴击/拦截/银两/声望）与存档不变。v9.4：战斗战报改追加式日志：每回合的播报都留在对话框里（带「第 N 回合」标记），框内滚动、最新一条自动跟随，手动往上翻时不抢滚动条，上限 60 条；单屏战斗布局不变。玩法、数值、存档不变。v9.3：开始页改 C 版（全幅水墨底 + 左侧竖排菜单）：主图铺满整屏、标题压在图上、「踏入江湖」改透明幽灵按钮、标语与天命加渐变遮罩（亮色山体上也能读清）、更新公告从右侧竖签改成菜单入口（带「新」标记，竖签彻底去掉）、历代剑客与设置改点开才展；玩法、数值、存档不变。v9.2：开始页重排版（主横幅更舒展、标题加印章、版本徽章收进右上角、传承与设置分组、授权小字弱化）；玩法、数值不变。v9.1：更新公告只留在开始页（主页面），进了剧情的主界面不再挂右侧竖签，免得遮挡观感；玩法、数值不变。v9.0：Toy 竞品调研 5 条小项：数值透明化（属性标来源、遭遇战写敌方战力区间与模拟胜算、参悟写明真实成功率）、对阵闪屏轮换机制小贴士、选择后即时反馈标签（只显示真实变化）、事件弹窗可拖动/收起、战斗暂停菜单复制反馈报告（无后端，只复制不直发）；玩法、数值、存档、音效、美工不变。v8.9：美工接入（水墨立绘 + 擂台背景 + 章节题图）：Boss 战前新增对阵闪屏（赵横、华山三杰立绘 + 引文，点「出剑迎战」开打）、Boss 战斗叠华山擂台底（战报与卡片加米色衬底保可读）、每章开局选路前顶部换章节题图横幅、开始屏底部加「部分美术由 AI 生成」；玩法、数值、存档、音效不变。接背景音乐 Guzheng Morning（Antti Luode，CC BY 3.0，assets/audio/guzheng-morning.mp3，本地文件循环播放）：首次点按后 1.5 秒淡入，音乐开/关与音效开关独立，三档音量共用，切后台暂停、回来从当前进度继续；开始屏底部有授权小字。玩法、数值不变。v8.7：新增程序合成音效（js/audio.js，WebAudio 合成、零音频文件）：命中/暴击/落空、格挡/格挡核心、破防、胜/败/脱身、开战、出关、路成、过关、回血、点击；静音开关与弱/中/强三档音量，设置在开始屏与主界面面板区，独立存档键，首次点按后出声，切后台自动暂停。玩法、数值不变。v8.6：图片从代码里分离到 assets/images/：开始页主横幅与决斗/客栈/野外/剑冢 4 张事件横幅原样落盘，只改引用；画面、大小、玩法、数值不变。v8.5：战斗布局改竖屏三段式：顶部敌我气血与架势、中间战报、底部时机条与出剑/格挡同屏；重击、变位、破防提示改浮层不顶按钮；属性详情与江湖见闻进底部抽屉。玩法、数值不变。v8.4：天下第一篇存档修复：篇章进度（选路、步数、选项结果）写入存档，中途刷新可恢复；夺魁入篇与落幕结算当场落盘，立即刷新也不丢结算；存档写失败给提示。v8.3：论剑夺魁后新增「天下第一篇」多结局分支：开宗立派 / 归隐山林 / 云游四海三条路，每条路 2–3 个剧情小节、选项只影响叙事不改数值，走完一路进入各自新结局，称号「天下第一」保留。v8.2：八章走完、论剑之前，主界面新增「闭关练剑」：瀑布练剑自由练习，只加修为、不验关、打得差也不死人，体力 -20（山村少年 -14）、过 1 日，可反复练，修满 100 升剑术等级。v8.1：代码按功能拆分成多个文件（数据/状态/流程/渲染/练剑/押镖/战斗/启动），玩法、数值、文案不变。v8.0：①章首选路：每章开局选一条路——官道稳（练剑地、书摊、茶馆、集市多）、山道险（擂台、险地多，擂台胜了名声 +12、银两 +15）、暗道快（路线少 1 步省 1 日，但全是险类节点，没有茶馆、集市、练剑地），选了不能换；②捷径：每章可走一次，跳过 2 步只耗 1 日，代价三选一——体力 -20、银两 -30、迎战比本章高一档的拦路强敌（赢了跳 2 步，输了只跳 1 步，点到为止不致命）。v7.6：①第 6 章限时 15 日 → 17 日，难度稍降；②死亡结算加显眼的「死因」栏，写清因为什么死的、死在哪一章；③加调试模式（地址加 ?debug=1）：可跳章、满状态、门槛已达成，不用一关一关打过去才能调试。v7.5：①练剑验关成绩与奖励修为分开显示，验关只看原始三剑合计；②险镖生死文案按章节统一，前三章败北只赔货主、跌名声，第 4 章起才是生死战；③途中已见过路况再取消押镖，按弃镖结算，不再退还全部体力重抽路线。v7.4：险镖单段基础拦截15%，整趟基础约47.8%，风险最高35%一段；选档与赶路显示实际概率。v7.3 修复：修为加成与到账统一、满血不耗丹、实际回血提示、同归于尽判定及后台防御计时。v7.2 小修复：战斗防御——格挡区变位提前预警（会变、往哪边变、什么时候挡都写明），防御针改左右往返，变位到针哪一侧都能等到再挡，变位后反应时间重新给满、超时不再加罚，不再出现往左移防不住、两波被带走。v7.1 小改动：①出关门槛按章节递进——第 1 章任意一档镖送达或练剑达标二选一即可出关，第 2–3 章任意档押镖＋练剑两项都过，第 4 章起才只认险镖送达；关口卡、路线页脚、步尽日志、押镖选档与结算文案全部按章节动态显示。②更新公告移入右侧边缘竖签呼出的抽屉，精简为每版一句话，主界面只留版本徽章。③主按钮统一朱红渐变印章风，选卡加「已选」徽章，全按钮加按压回弹。④出身选择新增「随机出身 · 交给天意」。⑤天赋池 6 → 10，新增轻身提纵、丹心妙手、回春体魄、行路无阻，均已接进撤退、服丹、休息、押镖体力的实际计算。";
var VERSION_LOG = [
{ v: "v10.0", items: ["门派招揽门槛 60→40（押镖送达保底、云游加权、门派面板一并改 40）。", "主界面加「投帖拜山」：拜帖 20 两，入门试一场（本章普通敌，点到为止），赢了入派、输了下章再试，无声望门槛；血刀门仍需侠义≤−10。", "《青元剑诀》改 3 张残页集齐即得：第 1 章押镖送达、第 2 章老人请教、第 2 章小镇比武各 1 张（第 2 章主界面直达）；第 3 章瀑布悟剑确定习得《落英剑法》。", "剑谱面板加「进度一览」与声望进度条；修剑谱阶级标签错位与招揽弹层刷新丢失两个 bug；接水墨美工（四派横幅、九本剑谱图标等）。"] },
{ v: "v9.5", items: ["剑谱与门派招揽修好：主界面加「云游江湖」（体力 -10，不耗日子），奇遇不再只能靠路线节点撞；奇遇改加权抽取，名声≥60 且无门派时招揽事件权重 ×5，授艺奇遇未学时权重 ×3；押镖正常送达后第一次合格送达保底招揽一次；剑谱卡片改对出处并显示真实门槛与当前进度。门槛数值不动，玩法、数值（伤害/暴击/拦截/银两/声望）与存档不变。"] },
{ v: "v9.4", items: ["战斗战报改追加式日志：每回合播报都留在对话框里（带「第 N 回合」标记），框内滚动、最新一条自动跟随，手动往上翻旧记录时不抢滚动条，上限 60 条；单屏战斗布局不变。玩法、数值、存档不变。"] },
{ v: "v9.3", items: ["开始页改 C 版：全幅水墨底 + 左侧竖排菜单，标题压在图上；「踏入江湖」改透明幽灵按钮；标语与天命加渐变遮罩，亮色山体上也能读清；更新公告从右侧竖签改成菜单入口（带「新」红点），竖签彻底去掉；历代剑客与设置改点开才展。玩法、数值、存档不变。"] },
{ v: "v9.2", items: ["开始页重排版：主横幅更舒展、标题加印章、版本徽章收进右上角、传承与设置分组、授权小字弱化；玩法、数值不变。"] },
{ v: "v9.1", items: ["更新公告只留在开始页（主页面），进了剧情的主界面不再挂右侧竖签，免得遮挡观感；玩法、数值不变。"] },
{ v: "v9.0", items: ["Toy 竞品调研 5 条小项：数值透明化（属性标来源、遭遇战写敌方战力区间与模拟胜算、参悟写明真实成功率）、对阵闪屏轮换机制小贴士、选择后即时反馈标签（只显示真实变化）、事件弹窗可拖动/收起、战斗暂停菜单复制反馈报告（无后端，只复制不直发）。玩法、数值、存档、音效、美工不变。"] },
{ v: "v8.9", items: ["Boss 战前新增对阵闪屏：赵横与华山三杰立绘 + 引文，点「出剑迎战」开打；Boss 战斗叠华山擂台底（卡片与战报加米色衬底保可读）；每章开局选路前顶部换章节题图横幅；开始屏底部加「部分美术由 AI 生成」。玩法、数值、存档、音效不变。"] },
{ v: "v8.6", items: ["图片从代码里分离：5 张水墨图原样移入 assets/images/，render.js 只改 5 处引用；画面、大小、玩法、数值不变。"] },
{ v: "v8.5", items: ["战斗布局改竖屏三段式：顶部敌我气血与架势、中间战报、底部时机条与出剑/格挡同屏；重击、变位、破防提示改浮层，不占位置；属性详情与江湖见闻进底部抽屉。玩法、数值不变。"] },
{ v: "v8.4", items: ["天下第一篇存档修复：篇章进度（选路、步数、选项结果）写入存档，中途刷新可恢复；夺魁入篇与落幕结算当场落盘，立即刷新也不丢结算；存档写失败给提示。"] },
{ v: "v8.3", items: ["论剑夺魁后新增「天下第一篇」：开宗立派 / 归隐山林 / 云游四海三条路，每条路 2–3 个剧情小节、选项只影响叙事不改数值，走完一路进入各自新结局，称号「天下第一」保留。"] },
{ v: "v8.2", items: ["八章走完、论剑之前，主界面新增「闭关练剑」：瀑布练剑自由练习，只加修为、不验关、打得差也不死人，体力 -20（山村少年 -14）、过 1 日，可反复练。"] },
{ v: "v8.1", items: ["代码按功能拆分成多个文件：数据 / 状态 / 流程 / 渲染 / 练剑 / 押镖 / 战斗 / 启动，玩法、数值、文案不变。"] },
{ v: "v8.0", items: ["章首选路：每章开局选官道 / 山道 / 暗道，路线按路生成，选了不能换。", "捷径：每章一次，跳过 2 步只耗 1 日，代价三选一（体力 -20 / 银两 -30 / 迎战高一档强敌，赢跳 2 步、输跳 1 步）。"] },
{ v: "v7.6", items: ["第 6 章限时 15 日 → 17 日，难度稍降。", "死亡结算加「死因」栏：写清死因、章节、气血与名声。", "调试模式：地址加 ?debug=1 可跳到任意章、满血满体、门槛已达成。"] },
{ v: "v7.5", items: ["练剑显示分开：验关成绩（原始三剑合计）与奖励修为（含加成）各算各的。", "险镖生死文案按章节统一：前三章败北只赔货主、跌名声，第 4 章起输了殁命、弃镖闯关失败。", "途中取消押镖堵漏：走完一段、见过抉择或打过一场后再取消，按弃镖结算，不退体力。"] },
{ v: "v7.4", items: ["诡剑每次防御60%概率变位，重击敌人每轮35%概率蓄力，均保留预警。", "修正奇遇防重复时总选池中第一项的偏置。", "险镖基础单段拦截15%，前四段各抽一次，整趟基础约47.8%；选择可调整风险，单段最高35%。", "三档选档卡标明单段与整趟基础概率；不再声称险镖必遇高手。"] },
{ v: "v7.3", items: ["剑骨天成覆盖所有剑术修为奖励，练剑预览与实际到账一致。", "满血禁用战斗服丹，回血提示按实际恢复量显示；同归于尽不再误判胜利。", "切到后台暂停时机条与防御倒计时，返回后继续。"] },
{ v: "v7.2", items: ["战斗防御修复：格挡区变位提前预警，防御针改左右往返，左右都能防住，变位后反应时间重新给满。"] },
{ v: "v7.1", items: ["出关门槛按章节递进：第 1 章任意镖或练剑二选一，第 2–3 章两项都过，第 4 章起才只认险镖。", "更新公告移入右侧竖签抽屉，主界面只留版本徽章。", "主按钮改朱红渐变印章风，选卡加「已选」徽章，按钮带按压回弹。", "出身新增「随机出身 · 交给天意」。", "天赋池扩到 10 个，新增轻身提纵、丹心妙手、回春体魄、行路无阻。"] },
{ v: "v7", items: ["押镖重做为多段镖路，镖银随抉择与货物完好度浮动。", "防御再无完美格挡，挡住核心也要吃 20% 伤害换反击。", "客栈只回体力不回血，气血只能靠疗伤丹。", "战斗与押镖战后都弹正经结算卡。", "第 8 章登华山前必须逐个了结全部仇家。"] },
{ v: "v6.1", items: ["劫镖赏银涨到险镖的 1.6 倍，护镖好手同步加强。", "金色完美区减半，破防改为按命中质量磨架势。", "休整里新增吃疗伤丹。"] },
{ v: "v6", items: ["主线改走八章线性路线图，步尽强制过关。", "跨世传承只加宽入口，不再直加核心数值。"] },
{ v: "v5", items: ["奇遇战斗回报全面下调，押镖改三档自选、风险明码标价。"] },
{ v: "v4.1", items: ["清干净已删除的开局出身，旧存档照常读档。"] },
{ v: "v4", items: ["删除终结技与整套内力系统。"] },
{ v: "v3", items: ["江湖闯荡、时机战斗与传承轮回成型。"] }
];

function karmaTitle(karma) {
if (karma >= 40) return "侠名远播";
if (karma >= 15) return "略有侠名";
if (karma > 0) return "心存侠义";
if (karma === 0) return "亦正亦邪";
if (karma > -20) return "行事乖张";
if (karma > -45) return "恶名在外";
return "凶名赫赫";
}

var RANKS = [
{ title: "无名小卒", fame: 0},
{ title: "初露锋芒", fame: 40},
{ title: "三流好手", fame: 100},
{ title: "二流高手", fame: 200},
{ title: "一流高手", fame: 350},
{ title: "绝顶高手", fame: 550},
{ title: "一代宗师", fame: 800}
];
function rankIdx(fame) {
var idx = 0;
RANKS.forEach(function (r, i) { if (fame >= r.fame) idx = i;});
return idx;
}
function rankTitle(fame) {
var r = RANKS[rankIdx(fame)];
return r? r.title: "无名小卒";
}

var ORIGINS = [
{ id: "village", name: "山村少年", desc: "靠山吃山，身子骨结实，砍柴的斧子换成了剑。", sword: 5, body: 7, insight: 4, silver: 12, maxHp: 115, fame: 0, weapon: "木剑", passive: "山野体魄", passiveDesc: "瀑布练剑体力消耗降低（20 → 14）"},
{ id: "escort", name: "镖局子弟", desc: "自幼随父走镖，剑术有模有样，盘缠也足。", sword: 7, body: 6, insight: 4, silver: 45, maxHp: 105, fame: 5, weapon: "铁剑", passive: "走镖老手", passiveDesc: "押镖镖银 +25%"},
{ id: "scholar", name: "落魄书生", desc: "弃笔从剑，书卷气未脱，悟性却高得吓人。", sword: 4, body: 4, insight: 9, silver: 18, maxHp: 95, fame: 0, weapon: "木剑", passive: "过目不忘", passiveDesc: "所有奇遇判定 +8%"},
{ id: "street", name: "市井游侠", desc: "街头巷尾打出来的名气，身法滑溜，出手够狠。", sword: 6, body: 8, insight: 5, silver: 25, maxHp: 100, fame: 15, weapon: "铁剑", passive: "街头身法", passiveDesc: "战斗撤退成功率 +25%"},
{ id: "hunter", name: "猎户之子", desc: "自小在山里追野猪，眼睛尖，手更稳。", sword: 6, body: 8, insight: 5, silver: 20, maxHp: 108, fame: 0, weapon: "猎刀改剑", passive: "猎手直觉", passiveDesc: "对山贼、镖师（重剑路步战）伤害 +15%"},
{ id: "herbalist", name: "药师学徒", desc: "在药铺里抓了三年药，认得每一味救命的草。", sword: 4, body: 5, insight: 8, silver: 30, maxHp: 98, fame: 0, weapon: "木剑", passive: "识药配丹", passiveDesc: "开局多带 1 颗疗伤丹，服丹回血 35% → 50%"},
{ id: "smith", name: "铁匠学徒", desc: "抡了五年的大锤，臂力惊人，也最懂剑。", sword: 6, body: 7, insight: 4, silver: 35, maxHp: 110, fame: 0, weapon: "自锻铁剑", passive: "铸剑手", passiveDesc: "开局佩铁剑，铁匠铺换剑便宜 30%"}
];
function originName(id) {
var o = ORIGINS.find(function (x) { return x.id === id;});
return o? o.name: "江湖浪子";
}

/* ---------- 天赋（开局 3 选 1） ---------- */
var TALENTS = [
{ id: "shenli", name: "天生神力", desc: "出剑伤害 +12%"},
{ id: "jifeng", name: "疾风之体", desc: "时机条指针慢 15%，更好命中破绽"},
{ id: "jiangu", name: "剑骨天成", desc: "剑术修为获取 +25%"},
{ id: "tiebu", name: "铁布衫", desc: "受到的伤害 -15%"},
{ id: "fuxing", name: "福星高照", desc: "所有奇遇判定 +8%"},
{ id: "caoyun", name: "财运亨通", desc: "押镖与战斗赏银 +20%"},
{ id: "qingshen", name: "轻身提纵", desc: "战斗撤退成功率 +20%"},
{ id: "danxin", name: "丹心妙手", desc: "服疗伤丹回血 +15%（35% → 50%）"},
{ id: "huichun", name: "回春体魄", desc: "住店调息与歇脚恢复的体力 +25"},
{ id: "xinglu", name: "行路无阻", desc: "押镖体力消耗 -30%"}
];
function talent(id) {
return TALENTS.find(function (t) { return t.id === id;});
}

var NAME_POOL = ["顾长风", "沈听澜", "楚行云", "白藏锋", "江雪眠", "裴照夜", "温如玉", "洛千山"];

var WEAPONS = [
{ name: "木剑", dmg: 1.0},
{ name: "铁剑", dmg: 1.12},
{ name: "精钢剑", dmg: 1.25},
{ name: "青锋剑", dmg: 1.4},
{ name: "寒霜剑", dmg: 1.58},
{ name: "龙泉剑", dmg: 1.8}
];
var WEAPON_UPGRADE_COST = [60, 120, 220, 380, 600];

var TECHNIQUES = [
{ id: "basic", name: "基础剑法", tier: 0, dmg: 1.0, crit: 0, block: 0, style: "平", desc: "江湖人人会的两下子，胜在扎实。", source: "出身自带"},
{ id: "qingyuan", name: "青元剑诀", tier: 1, dmg: 1.15, crit: 1, block: 0, style: "柔", desc: "剑光分化，青光湛然，进退有度。", source: "奇遇：神秘老人"},
{ id: "kuangfeng", name: "狂风快剑", tier: 2, dmg: 1.28, crit: 2, block: 0, style: "快", desc: "一百零八式快剑如狂风骤雨，压得人喘不过气。", sectId: "huashan", source: "华山派"},
{ id: "taiji", name: "太极剑法", tier: 2, dmg: 1.18, crit: 0, block: 5, style: "柔", desc: "圆转如意，守得滴水不漏，后发制人。", sectId: "wudang", source: "武当派"},
{ id: "emei", name: "金顶剑法", tier: 2, dmg: 1.24, crit: 3, block: 1, style: "诡", desc: "剑走轻灵，专取要害，一剑封喉。", sectId: "emei", source: "峨眉派"},
{ id: "luoying", name: "落英剑法", tier: 2, dmg: 1.26, crit: 2, block: 1, style: "诡", desc: "剑光如落英缤纷，虚实难辨。", source: "奇遇：残页秘籍（需悟性 6）"},
{ id: "xueying", name: "血影剑法", tier: 2, dmg: 1.27, crit: 3, block: 0, style: "诡", desc: "血刀门绝学，剑影重重，出手必见血。", sectId: "xuedao", source: "血刀门"},
{ id: "dugu", name: "独孤九剑", tier: 3, dmg: 1.5, crit: 5, block: 2, style: "破", desc: "料敌机先，无招胜有招，专破天下武功的破绽。", sectId: "huashan", source: "华山剑宗传承、剑冢"},
{ id: "wanjian", name: "万剑归宗", tier: 3, dmg: 1.65, crit: 3, block: 2, style: "重", desc: "剑意大成之作，万剑如仆见主。需剑意四层方可参悟。", source: "剑意四层后参悟"}
];
var STYLE_BEATS = { "快": "诡", "诡": "重", "重": "柔", "柔": "快"};
function counterInfo(player, enemy) {
if (player === "破") return { mult: 1.15, label: "独孤九剑料敌机先，克制一切剑路", good: true};
if (player === "平" || enemy === "平") return { mult: 1, label: "剑路无克制，各凭真本事", good: null};
if (STYLE_BEATS[player] === enemy) return { mult: 1.25, label: "你的剑路【" + player + "】克制对方【" + enemy + "】，伤害 +25%", good: true};
if (STYLE_BEATS[enemy] === player) return { mult: 0.8, label: "对方剑路【" + enemy + "】克制你的【" + player + "】，伤害 -20%、对方更凶——可回主界面换剑谱再来", good: false};
return { mult: 1, label: "剑路互不相克，各凭真本事", good: null};
}
function technique(id) {
return TECHNIQUES.find(function (t) { return t.id === id;}) || TECHNIQUES[0];
}
function techDmgMult(r) {
var t = technique(r.equippedTech);
var lvl = r.techLevels[r.equippedTech]!= null? r.techLevels[r.equippedTech]: 1;
return t.dmg * (1 + (lvl - 1) * 0.06);
}

var INTENT_NAMES = ["未悟剑意", "剑气初生", "剑势如虹", "剑心通明", "剑域初成", "人剑合一"];

var SECTS = [
{ id: "huashan", name: "华山派", desc: "以剑立派，奇险天下。剑宗一脉，藏着江湖最快的剑。", master: "掌门·岳青山"},
{ id: "wudang", name: "武当派", desc: "内家正宗，太极剑法圆转如意，守中带攻。", master: "掌门·张云鹤"},
{ id: "emei", name: "峨眉派", desc: "剑法轻灵狠辣，金顶一脉不让须眉。", master: "掌门·静玄师太"},
{ id: "xuedao", name: "血刀门", desc: "绿林黑道巨擘，行事不择手段。只收「有故事」的人。", master: "门主·丁残血"}
];
function sectName(id) {
if (!id) return "无门无派";
var s = SECTS.find(function (x) { return x.id === id;});
return s? s.name: "无门无派";
}

/* ---------- 今日天命 ---------- */
var FATE_BASE = { trainMult: 1, fameMult: 1, silverMult: 1, enemyAtkMult: 1, luck: 0};
var FATES = [
Object.assign({}, FATE_BASE, { id: "jianqi", name: "剑气冲霄", desc: "今日剑气纵横，瀑布练剑所得翻倍。", trainMult: 2}),
Object.assign({}, FATE_BASE, { id: "yibi", name: "宜比武", desc: "今日宜与人交手，胜后名声 +50%。", fameMult: 1.5}),
Object.assign({}, FATE_BASE, { id: "caiyun", name: "财星高照", desc: "今日财运亨通，押镖与赏银 +50%。", silverMult: 1.5}),
Object.assign({}, FATE_BASE, { id: "jiyuan", name: "机缘暗藏", desc: "今日福缘深厚，奇遇判定处处占先。", luck: 0.15}),
Object.assign({}, FATE_BASE, { id: "xueluo", name: "血光隐现", desc: "今日杀气重：对手攻击 +20%，但胜后名声涨得更多。", enemyAtkMult: 1.2, fameMult: 1.3}),
Object.assign({}, FATE_BASE, { id: "pinghe", name: "平平无奇", desc: "今日无风无浪，宜稳扎稳打。"})
];
function todayStr(d) {
d = d || new Date();
var m = String(d.getMonth() + 1).padStart(2, "0");
var day = String(d.getDate()).padStart(2, "0");
return d.getFullYear() + "-" + m + "-" + day;
}
function fateForDate(dateStr) {
var h = 0;
for (var i = 0; i < dateStr.length; i++) h = (h * 31 + dateStr.charCodeAt(i)) >>> 0;
return FATES[h % FATES.length] || FATES[5];
}

/* ================= v9.0：机制小贴士（对阵闪屏轮换） =================
   每条都须是游戏里真实存在的机制，措辞与代码里的数值一致；
   新增机制时同步加一条，删机制时同步删一条。 */
var MECHANIC_TIPS = [
"格挡没有完美挡：红针进绿区再点格挡，挡住核心也要吃 20% 伤害，才能换一次反击。",
"破防：把对方架势磨空，他就门户大开，下一剑必中破绽，伤害翻倍。",
"重击预警：敌人沉腰蓄力，下一招是重击——伤害大增，但格挡区会变宽，挡住核心能重创他的架势。",
"诡剑变位：格挡区会在红针过半时变位一次，变位后反应时间重新给满，左右两边都防得住。",
"剑路克制：快克诡、诡克重、重克柔、柔克快；独孤九剑料敌机先，克一切剑路。",
"练剑验关：瀑布下三剑合计才是验关成绩；三剑都劈出 30 分，收功时有 50% 概率剑意精进一级。",
"押镖风险：险镖单段基础拦截 15%，整趟至少遇一次约 47.8%；第 4 章起，败北或弃镖就是闯关失败。",
"疗伤要靠丹：客栈只回体力不回血，身上的伤，只能靠疗伤丹一点点养回来。",
"捷径：每章一次，跳过 2 步只耗 1 日，代价是体力 20、银两 30，或迎战一位高一档的拦路强敌。",
"传承：每一世结束都留下传承点，下一世起步更高；闯关失败的传承只结算一半。",
"撤退：打不过可以撤，身法越高越容易跑掉；街头身法与轻身提纵都加撤退成功率。",
"剑意：暴击打得多了，偶尔能悟剑意；剑意越高，出剑越狠，暴击区也越宽。"
];

/* ---------- 敌人 ---------- */
var ENEMY_NAMES = {
bandit: ["坐山虎·赵莽", "黑心豹·钱通", "独眼狼·孙奎", "草上飞·刘三", "拦路虎·周八"],
duel: ["青衫剑客·陆九", "快剑门弟子·何冲", "江南游侠·沈砚", "铁剑帮香主·罗平", "白衣秀士·唐文"],
disciple: ["华山弟子·林平舟", "武当弟子·宋青云", "峨眉弟子·纪晓棠", "崆峒弟子·唐文轩"],
elite: ["魔教护法·阴无咎", "塞北刀王·呼延烈", "江南剑魁·苏幕遮", "五毒掌门·蓝凤仙"],
boss: ["「快剑」沈孤鸿", "「铁掌」裴千钧", "「无影剑」柳飞烟"],
guard: ["龙门镖师·赵铁枪", "镇远镖师·孙老镖头", "镖师头领·马行空"]
};
var STYLE_POOL = ["快", "重", "柔", "诡"];
function pick(arr, r) { return arr[Math.floor(r() * arr.length)] || arr[0];}
function styleFor(kind, name, r, bossIdx) {
if (kind === "boss") return ["快", "重", "诡"][bossIdx!= null? bossIdx: 0] || "快";
if (kind === "bandit" || kind === "guard") return "重";
if (kind === "disciple") {
if (name.indexOf("华山") === 0) return "快";
if (name.indexOf("武当") === 0) return "柔";
if (name.indexOf("峨眉") === 0) return "诡";
return pick(STYLE_POOL, r);
}
return pick(STYLE_POOL, r);
}
function makeEnemy(kind, tier, r, bossIdx, nameOverride) {
var t = Math.max(0, tier);
var hp = Math.round((55 + t * 23) * (0.9 + r() * 0.25));
var atk = Math.round((7 + t * 2.3) * (0.9 + r() * 0.2) * 10) / 10;
var speed = Math.max(760, 1360 - t * 75 - r() * 150);
var name = nameOverride || pick(ENEMY_NAMES[kind], r);
if (kind === "boss") {
var b = bossIdx!= null? bossIdx: 0;
name = nameOverride || ENEMY_NAMES.boss[b] || name;
if (b === 0) { hp = 195; atk = 17; speed = 860;}
if (b === 1) { hp = 245; atk = 22; speed = 1080;}
if (b === 2) { hp = 280; atk = 24; speed = 920;}
}
if (kind === "elite") { hp = Math.round(hp * 1.3); atk *= 1.18;}
var style = styleFor(kind, name, r, bossIdx);
if (style === "快") speed = Math.max(700, Math.round(speed * 0.78));
if (style === "重") { atk *= 1.2; speed = Math.round(speed * 1.15);}
var guardMax = kind === "boss" ? 130 : kind === "elite" ? 105 : kind === "disciple" ? 75 : kind === "duel" ? 80 : 65;
return {
name: name, style: style, hp: hp, maxHp: hp, atk: atk, speed: speed, guardMax: guardMax,
rewardSilver: kind === "bandit"? 14 + t * 4: kind === "elite"? 35: 8,
rewardFame: kind === "duel"? 6 + t: kind === "elite"? 12: 5 + t
};
}
/* ---------- 奇遇事件 ---------- */
var rk = function (r) { return rankIdx(r.fame); };

var EVENTS = [
{
  id: "shanzei",
  title: "山贼劫道",
  banner: "wild",
  text: "官道转角处，几个提刀汉子从林子里钻出来，为首的把刀往肩上一扛：「留下买路财，爷爷饶你不死！」",
  choices: [
    {
      label: "拔剑迎战",
      hint: "打赢有赏银，输了会被抢",
      resolve: function (r) {
        return {
          text: "你长剑出鞘，寒光一闪——战！",
          combat: { kind: "bandit", tier: rk(r), stakes: "normal", intro: "山贼使的是势大力沉的重刀，一拥而上，你迎着刀光踏前一步。", winText: "山贼抱头鼠窜，丢下的包袱里有不少碎银。但有个逃走的回头死死盯了你一眼——梁子，结下了。", winSilver: 14, winFame: 6, winAddEnemy: { name: "黑风寨二当家·韩厉", chance: 0.4 } }
        };
      }
    },
    {
      label: "掏钱买路（15 两）",
      hint: "破财免灾",
      lock: function (r) { return r.silver >= 15 ? null : "需要银两 15 两（现 " + r.silver + " 两）"; },
      resolve: function (r) {
        return r.silver >= 15
          ? { text: "你摸出十五两银子抛过去。山贼掂了掂，咧嘴让开了道。", silver: -15 }
          : { text: "你摸遍全身也凑不齐十五两，山贼的脸沉了下来——只能打了！", combat: { kind: "bandit", tier: rk(r), stakes: "normal", intro: "没钱？那就留下命来！", winText: "山贼被你打散，仓皇逃进林子。", winSilver: 10, winFame: 6 } };
      }
    },
    {
      label: "虚张声势",
      hint: "名气够大或许能吓退他们",
      resolve: function (r, luck, r2) {
        return r2() < 0.35 + r.fame / 400 + luck
          ? { text: "你报上名号，剑尖轻挑。山贼们脸色大变，作鸟兽散。", check: "判定：名声 " + r.fame + " + 福缘 → 吓退成功", fame: 3 }
          : { text: "「哪来的野小子！」——被识破了，只能动手。", check: "判定：名声 " + r.fame + " 不足以震慑 → 被识破", combat: { kind: "bandit", tier: rk(r), stakes: "normal", intro: "山贼狞笑着围了上来。", winText: "一番苦战，山贼终究退了。", winSilver: 12, winFame: 6 } };
      }
    }
  ]
},
{
  id: "bully",
  title: "恶霸欺压",
  banner: "inn",
  followup: "茶馆里有人绘声绘色地讲你教训恶霸的事，末了压低声音：听说他兄长赵横放出话来，这事没完。",
  text: "镇口，一个恶霸正揪着卖菜老农的衣领，菜筐翻了一地。围观的人不少，没一个敢上前。",
  choices: [
    {
      label: "出手教训",
      hint: "侠义 +6；但恶霸的兄长不会善罢甘休",
      resolve: function (r) {
        return {
          text: "你按剑上前：「光天化日，欺负老人算什么本事？」",
          combat: { kind: "duel", tier: Math.max(0, rk(r) - 1), stakes: "normal", intro: "恶霸啐了一口，抡起拳头就砸。", winText: "恶霸连滚带爬地跑了，临走撂下狠话：「我兄长赵横不会放过你！」老农千恩万谢，围观百姓齐声叫好。", winFame: 7, winKarma: 6, winAddEnemy: { name: "恶霸之兄·赵横", chance: 1 } }
        };
      }
    },
    {
      label: "出言劝阻",
      hint: "看悟性与口才",
      resolve: function (r, luck, r2) {
        return r2() < 0.35 + r.insight * 0.04 + luck
          ? { text: "你一番话说得恶霸面红耳赤，悻悻松手。老农拉着你直作揖。", fame: 8, karma: 4 }
          : { text: "恶霸根本不吃这套，一把推开你——只能动手了。", combat: { kind: "duel", tier: Math.max(0, rk(r) - 1), stakes: "normal", intro: "恶霸抡拳便打。", winText: "恶霸被打趴在地，百姓拍手称快。", winFame: 7, winKarma: 5 } };
      }
    },
    { label: "默默离开", hint: "名声 -3，侠义 -2", resolve: function () { return { text: "你低下头走开了。身后老农的哭声，堵得你心里发慌。", fame: -3, karma: -2 }; } }
  ]
},
{
  id: "waterfall",
  title: "瀑布悟剑",
  banner: "wild",
  text: "深山里一道瀑布如白练垂空，水声轰鸣。前人石刻上写着八个字：「剑如流水，连绵不绝。」",
  choices: [
    {
      label: "在瀑布下练剑一日",
      hint: "剑术大涨；悟剑意概率 25%",
      resolve: function (r, luck, r2) {
        return { text: "你顶着水流出剑千次，剑锋渐渐能劈开水幕。", swordProg: 30 + r.insight * 2, stamina: -15, intentUp: r2() < 0.25 };
      }
    },
    {
      label: "静坐观瀑",
      hint: "看悟性",
      resolve: function (r, luck, r2) {
        return r2() < 0.35 + r.insight * 0.04 + luck
          ? { text: "看那瀑布至柔又至刚，你忽然明白了剑势的道理。", check: "判定：悟性 " + r.insight + " → 有所悟", swordProg: 18, intentUp: r2() < 0.4 }
          : { text: "你坐了半日，只觉得水声吵闹，什么也没悟出来。", check: "判定：悟性 " + r.insight + " → 未能入境", swordProg: 8 };
      }
    },
    {
      label: "观瀑悟落英",
      hint: "第 3 章限定：落英缤纷，确定习得《落英剑法》",
      when: function (r) { return (r.chapter || 0) === 2 && !r.techLevels["luoying"]; },
      resolve: function () { return { text: "你坐在瀑布前，看落英随水流飘落、又随剑势飞起——花瓣落处，剑意自生。这一日，《落英剑法》，成了！", learnTech: "luoying" }; }
    }
  ]
},
{
  id: "oldman",
  title: "神秘老人",
  banner: "inn",
  text: "茶棚里一位白发老人独坐，面前放着一柄无鞘长剑。他上下打量你：「小子，骨骼……倒有点意思。讨教两招？」",
  when: function (r) { return !r.techLevels["qingyuan"]; },
  choices: [
    {
      label: "恭敬请教",
      hint: "看剑术根基",
      resolve: function (r, luck, r2) {
        return r2() < 0.4 + r.sword * 0.015 + luck
          ? { text: "老人随手折了根竹枝，喂了你三十招。临走留下一句：「青元一脉，后会有期。」——你竟记下了整套《青元剑诀》！", learnTech: "qingyuan" }
          : (r.chapter || 0) === 1
            ? { text: "竹枝点到即止，你连他的衣角都没碰到。但这一课，抵得上苦练半月。临走老人塞给你一页《青元剑诀》残页：「集齐三页，自会悟得。」", swordProg: 22, qingyuanPage: "oldman" }
            : { text: "竹枝点到即止，你连他的衣角都没碰到。但这一课，抵得上苦练半月。", swordProg: 22 };
      }
    },
    {
      label: "请他喝一壶酒（8 两）",
      hint: "或许有回报",
      lock: function (r) { return r.silver >= 8 ? null : "需要银两 8 两（现 " + r.silver + " 两）"; },
      resolve: function (r, luck, r2) {
        return r.silver >= 8
          ? (r2() < 0.5
            ? { text: "老人喝得高兴，从怀里摸出一页剑谱残篇塞给你，飘然而去。", silver: -8, swordProg: 35 }
            : { text: "老人喝完酒拍拍屁股走了。倒是茶棚掌柜逢人便说你敬老，名声传了出去。", silver: -8, fame: 3 })
          : { text: "你囊中羞涩，老人也不介意，笑着自斟自饮去了。" };
      }
    },
    { label: "拱手告辞", resolve: function () { return { text: "江湖路人，各走一边。你总觉得错过了什么。" }; } }
  ]
},
{
  id: "sect_invite",
  title: "门派招揽",
  banner: "inn",
  text: "你的名声传到了各大派耳中。这一日，华山、武当、峨眉三派的执事竟在同一间客栈等你——江湖中人梦寐以求的机会。",
  when: function (r) { return r.fame >= 40 && sectCanJoin(r,"huashan") && r.karma > -20; },
  choices: [
    { label: "投华山派", hint: "学狂风、独孤；华山宗风：论剑名声+50%，同门挑战不得拒战", resolve: function () { return { text: "你随华山执事上山。奇峰之上，剑气森森——从今日起，你是华山弟子了。", joinSect: "huashan", fame: 5 }; } },
    { label: "投武当派", hint: "学太极；武当宗风：格挡承伤再减5%；侠义低于-20不得晋升、领传功", resolve: function () { return { text: "你随武当执事登山。云雾缭绕处道观钟声悠远——从今日起，你是武当弟子了。", joinSect: "wudang", fame: 5 }; } },
    { label: "投峨眉派", hint: "学金顶；峨眉宗风：新友名声+2；侠义低于-20不得晋升、领传功", resolve: function () { return { text: "你随峨眉执事入川。金顶佛光之下剑影翩翩——从今日起，你是峨眉弟子了。", joinSect: "emei", fame: 5 }; } },
    { label: "婉拒，独行江湖", hint: "名声 +2", resolve: function () { return { text: "你一一谢过。无门无派，一剑走天涯，也是一种痛快。", fame: 2 }; } }
  ]
},
{
  id: "blackinn",
  title: "黑店",
  banner: "inn",
  text: "前不着村后不着店，只有一家客栈。掌柜的笑得太热情了，伙计切肉时刀工熟练得不像切肉的。",
  when: function (r) { return r.silver >= 10; },
  choices: [
    {
      label: "拍桌质问",
      hint: "先下手为强",
      resolve: function (r) {
        return {
          text: "你一掌拍碎桌角：「蒙汗药的味儿，当爷爷闻不出来？」后堂瞬间冲出三个提刀伙计。",
          combat: { kind: "bandit", tier: rk(r), stakes: "normal", intro: "黑店伙计提刀围上。", winText: "黑店被你挑了，柜台暗格里搜出些不义之财。", winSilver: 16, winFame: 5 }
        };
      }
    },
    {
      label: "将计就计，吃",
      hint: "赌一把体质",
      resolve: function (r, luck, r2) {
        return r2() < 0.45
          ? { text: "饭菜里果然有蒙汗药！你强撑着冲出客栈，在草丛里吐了个天昏地暗。", hp: -25 }
          : { text: "你吃得满嘴流油，掌柜的脸都绿了——今儿个的蒙汗药，好像过期了。掌柜赔笑免了饭钱，还倒找你几两压惊银。", silver: 8 };
      }
    },
    { label: "连夜离开", hint: "体力 -20", resolve: function () { return { text: "你牵马出店，连夜赶路。身后客栈的灯笼，像一双不甘心的眼睛。", stamina: -20 }; } }
  ]
},
{
  id: "jianzhong",
  title: "剑冢",
  banner: "tomb",
  text: "荒山深处插满了断剑残锋——是千百年来剑客葬剑之地。冢中剑气未散，隐隐有龙吟之声。",
  when: function (r) { return r.sword >= 13; },
  choices: [
    {
      label: "深入剑冢",
      hint: "未得图：首探必得残图；持图未习独孤：挑战传人，胜后必得。其余探索保留宝剑、修为或受伤。",
      resolve: function (r, luck, r2) {
        if(r.tombMap&&!r.techLevels.dugu)return {text:"你循图找到剑宗传人顾寒山。他横剑相邀：胜过这一剑，总诀便归你。",stamina:-25,combat:{kind:"disciple",tier:rankIdx(r.fame)+2,stakes:"deadly",enemyName:"剑宗传人·顾寒山",intro:"循图而至，顾寒山请你以生死一战证剑。",winText:"顾寒山递来九剑总诀：你已明白无招之意。",winSilver:0,winFame:10,learnTechOnWin:"dugu"}};
        var first=!r.tombMap;
        function explored(o){if(first){o.tombMap=true;o.text="你必定找到剑冢残图，再探击败传人可得九剑。"+o.text;}return o;}
        var roll = r2();
        if(first&&roll<0.18)return explored({text:"青石上只留一行指路小字。",stamina:-25});
        if (roll < 0.48) return r.weaponIdx < WEAPONS.length - 1
          ? explored({ text: "你在一堆断剑中拔出一柄寒光不灭的好剑——前任主人，是个了不起的人物。", weaponUp: true, stamina: -25 })
          : explored({ text: "冢中陪葬的金银器物不少，你只取了该取的。", silver: 80, stamina: -25 });
        if (roll < 0.8) return explored({ text: "你在冢中与残存剑气对练了一日，剑术大进。", swordProg: 45, stamina: -25 });
        return explored({ text: "一道残存剑气暴起，你虽避开要害，肩头仍被划开一道血口。", hp: -25, stamina: -25 });
      }
    },
    { label: "在冢外练剑", hint: "稳妥", resolve: function () { return { text: "你对着满山断剑练了一日，每一剑都像在与前人对话。", swordProg: 18, stamina: -10 }; } }
  ]
},
{
  id: "local_tourney",
  title: "小镇比武",
  banner: "duel",
  text: "镇上搭起擂台，红绸高挂：「以武会友，胜者赏银二十五两。」台下已围了里三层外三层。",
  when: function (r) { return r.fame >= 30; },
  choices: [
    {
      label: "登台参赛",
      hint: "点到为止，不伤性命",
      resolve: function (r) {
        return {
          text: "你纵身上台，抱拳环视：「在下讨教了。」",
          combat: { kind: "duel", tier: rk(r), stakes: "friendly", qingyuanPage: "tourney", intro: "对手是本地有名的好手，台下喝彩声起。", winText: "你连胜三阵，摘下红绸！镇人把你抛起来又接住。", winSilver: 25, winFame: 10 }
        };
      }
    },
    { label: "台下观战", hint: "偷师", resolve: function (r) { return { text: "你看了一日擂台，各家剑路在心里过了一遍。", swordProg: 10 + r.insight }; } }
  ]
},
{
  id: "rain_temple",
  title: "雨夜破庙",
  banner: "wild",
  text: "暴雨如注，你躲进一间破庙。庙里已有个白发剑客在烤火，剑横在膝上，看了你一眼，让出半边干草。",
  choices: [
    {
      label: "与他论剑",
      hint: "看剑术",
      resolve: function (r, luck, r2) {
        return r2() < 0.4 + r.sword * 0.012 + luck
          ? { text: "从起手式聊到剑意，越聊越投机。他临别赠言：「剑是直的，人心也别弯。」", swordProg: 25, fame: 4 }
          : { text: "你说十句他应一句，多半在摇头。但他摇过头的地方，你都记下了。", swordProg: 12 };
      }
    },
    {
      label: "帮他补屋顶",
      hint: "看身法，换疗伤丹",
      resolve: function (r, luck, r2) {
        return r2() < 0.4 + r.body * 0.03 + luck
          ? { text: "你蹿上房梁补好漏雨处。老剑客丢给你一颗疗伤丹：「江湖上，肯搭手的人不多了。我叫莫问——日后若有难处，江湖上提我的名字。」", pills: 1, addAlly: "白发剑客·莫问" }
          : { text: "瓦片太滑，你摔了个屁股墩。老剑客笑出了声，火堆都暖和了些。", hp: -5 };
      }
    },
    { label: "倒头就睡", hint: "恢复体力（睡一觉不疗伤，伤靠丹养）", resolve: function (r) { return { text: "听着雨声和火堆的噼啪声，你睡了穿越江湖以来最沉的一觉。体力是缓过来了，身上的伤却一点没见好——伤，只能靠疗伤丹养。", stamina: 30 + (r.talentId === "huichun" ? 25 : 0) }; } }
  ]
},
{
  id: "nemesis",
  title: "仇家寻仇",
  banner: "duel",
  text: "茶楼下忽然安静——你结下的仇家堵住了门口，眼睛血红：「你我之间的账，今日该了了。」江湖恩怨，从来不是点了头就能翻篇的。",
  when: function (r) { return Object.keys(r.enemies).length > 0; },
  choices: [
    {
      label: "应战",
      hint: "生死战！了结这段恩怨",
      resolve: function (r) {
        var name = nemesisName(r);
        var tier = r.enemies[name] != null ? r.enemies[name] : rk(r);
        var isZhao = name.indexOf("赵横") >= 0;
        return {
          text: "来人是「" + name + "」。你放下茶盏，缓缓起身：「请。」",
          combat: isZhao
            ? { kind: "boss", tier: tier, stakes: "deadly", enemyName: name, enemyStyle: "重", bossRush: true, intro: "赵横抡起九环大刀，刀风压得烛火乱晃。他招式不快，但每一刀都先蓄足了势——看清他抬刀的那一下，再挡不迟。", winText: "最后一刀落下，赵横的大刀脱手飞出。他怔了半晌，忽然抱拳：「我弟弟的事……是我没管教好。你的剑，我服。」江湖恩怨，到此为止。", winSilver: 26, winFame: 10, clearEnemyOnWin: name }
            : { kind: "duel", tier: tier, stakes: "deadly", enemyName: name, intro: name + "兵刃出鞘，恨意如火。这一战，不是你死就是我活。", winText: "刀光落定。你扶起重伤的他，留下一瓶金疮药——江湖恩怨，到此为止。围观者无不动容。", winSilver: 22, winFame: 9, clearEnemyOnWin: name }
        };
      }
    },
    {
      label: "赔礼化解（60 两）",
      hint: "破财消灾，恩怨两清",
      lock: function (r) { return r.silver >= 60 ? null : "需要银两 60 两（现 " + r.silver + " 两）"; },
      resolve: function (r) {
        var name = nemesisName(r);
        return r.silver >= 60
          ? { text: "你摆了一桌酒，又奉上六十两银子赔罪。" + name + "盯着你看了半晌，终究端起酒杯一饮而尽：「账，清了。」", silver: -60, karma: 3, clearEnemy: name }
          : { text: "你囊中羞涩，凑不齐赔礼的银子——这梁子，今天怕是解不开。" };
      }
    },
    {
      label: "破窗遁走",
      hint: "看身法；跑得了一时，仇家只会更强",
      resolve: function (r, luck, r2) {
        var name = nemesisName(r);
        var tier = r.enemies[name] != null ? r.enemies[name] : rk(r);
        return r2() < 0.4 + r.body * 0.02 + luck + (r.talentId === "qingshen" ? 0.2 : 0)
          ? { text: "你撞碎窗棂翻上屋顶，几个起落甩掉了追兵。狼狈是狼狈了点，命要紧——但这笔账，下次只会更难还。", stamina: -30, strengthenEnemy: name }
          : { text: "没跑出两条街就被堵在死巷里——只能打了！", hp: -12, combat: { kind: "duel", tier: tier, stakes: "deadly", enemyName: name, intro: "死巷之中，退无可退。", winText: "你浑身是血地走出巷子，身后无人再追。", winSilver: 20, winFame: 9, clearEnemyOnWin: name } };
      }
    }
  ]
},
{
  id: "cliff_herb",
  title: "悬崖灵芝",
  banner: "wild",
  text: "峭壁半腰生着一株赤红灵芝，药铺里能卖大价钱，做成疗伤丹更是救命的东西。崖壁光滑，只有些许藤蔓。",
  choices: [
    {
      label: "攀崖采摘",
      hint: "看身法",
      resolve: function (r, luck, r2) {
        return r2() < 0.42 + r.body * 0.03 + luck
          ? { text: "你如壁虎般贴崖而上，稳稳摘下灵芝，当场配成两颗疗伤丹。", check: "判定：身法 " + r.body + " → 攀崖成功", pills: 2 }
          : { text: "藤蔓忽然断裂！你坠下数丈，幸被斜松挂住，浑身擦伤。", check: "判定：身法 " + r.body + " → 失手坠落", hp: -30 };
      }
    },
    { label: "记下位置，离开", resolve: function () { return { text: "命比药金贵。你把位置记在心里，绕路而行。" }; } }
  ]
},
{
  id: "gambler",
  title: "赌坊赌剑",
  banner: "inn",
  text: "赌坊里有个使剑的庄家，拿剑尖挑着骰子：「押二十两，猜大小。剑客的手，稳不稳？」",
  when: function (r) { return r.silver >= 20; },
  choices: [
    {
      label: "押 20 两赌一局",
      hint: "看悟性与手气",
      resolve: function (r, luck, r2) {
        return r2() < 0.45 + r.insight * 0.01 + luck
          ? { text: "骰盅揭开——你赢了！庄家黑着脸推出三十两。", silver: 30 }
          : { text: "骰子差了一点。庄家笑眯眯收走你的银子：「承让。」", silver: -20 };
      }
    },
    { label: "借故离开", resolve: function () { return { text: "十赌九输，这是你娘（或师父）说的。你转身出门。" }; } }
  ]
},
{
  id: "escort_help",
  title: "镖队求援",
  banner: "wild",
  followup: "龙门镖局的趟子手逢人便夸你仗义，你的名字在镖师圈里传开了。",
  text: "一支镖队被山贼围在山坳里，镖头肩头中箭，眼看撑不住了。趟子手扯着嗓子喊：「路过的朋友，搭把手啊！」",
  choices: [
    {
      label: "拔剑助拳",
      hint: "侠义 +8，镖头会记你这个人情",
      resolve: function (r) {
        return {
          text: "你长啸一声跃入战圈，剑光到处，山贼阵脚大乱。",
          combat: { kind: "bandit", tier: rk(r), stakes: "normal", intro: "山贼使的是重刀，分出大半人手扑向你。", winText: "镖队脱险！镖头王铁山包了二十两银子硬塞给你，抱拳道：「这个人情，龙门镖局记下了。」", winSilver: 20, winFame: 7, winKarma: 8, winAddAlly: "龙门镖头·王铁山" }
        };
      }
    },
    { label: "婉言拒绝", hint: "名声 -2，侠义 -3", resolve: function () { return { text: "你别过头加快脚步。身后的喊杀声，渐渐听不见了。", fame: -2, karma: -3 }; } }
  ]
},
{
  id: "manual",
  title: "残页秘籍",
  banner: "inn",
  text: "旧书摊上，一页泛黄的纸被压在镇纸下，上面画着小人持剑的图谱，剑势如花瓣纷飞——是剑谱残页！",
  when: function (r) { return r.insight >= 6; },
  choices: [
    {
      label: "买下参悟（10 两）",
      hint: "看悟性",
      lock: function (r) { return r.silver >= 10 ? null : "需要银两 10 两（现 " + r.silver + " 两）"; },
      resolve: function (r, luck, r2) {
        if (r.silver < 10) return { text: "你摸了摸钱袋——不够。书商把残页收了起来，缘分未到。" };
        if (r2() < 0.35 + r.insight * 0.04 + luck) {
          return !r.techLevels["luoying"]
            ? { text: "你盘膝坐了三日，剑光忽然如落英缤纷——《落英剑法》成了！", silver: -10, learnTech: "luoying" }
            : { text: "残页上的剑路与你所学互相印证，剑术再进一步。", silver: -10, swordProg: 50 };
        }
        return { text: "图谱残缺太甚，你强行参悟，气血翻涌，只悟出些皮毛。", silver: -10, swordProg: 15, hp: -5 };
      }
    },
    { label: "只是看看", resolve: function () { return { text: "你把图谱记在心里，可惜缺了关键几页，终究拼不全。" }; } }
  ]
},
{
  id: "lady_duel",
  title: "女侠邀剑",
  banner: "duel",
  text: "溪边浣剑的青衣女侠抬头看你：「你的剑不错。切磋三招，点到为止——敢不敢？」",
  when: function (r) { return r.fame >= 50; },
  choices: [
    {
      label: "应邀切磋",
      hint: "点到为止",
      resolve: function (r) {
        return {
          text: "你拔剑三寸：「请赐教。」",
          combat: { kind: "duel", tier: rk(r), stakes: "friendly", intro: "青衣女侠剑光流转，路数难辨，先看清她的剑路再说。", winText: "三招过后她收剑而笑：「好剑法。」转身没入竹林，只留一缕剑香。你的名号，又多了一人传颂。", winFame: 8 }
        };
      }
    },
    { label: "以茶代酒，论剑谈心", hint: "小有所得", resolve: function () { return { text: "你们在溪边茶棚论了半日剑，彼此都觉受益。她说江湖再见，你说一定。", swordProg: 8, fame: 3 }; } }
  ]
},
{
  id: "bandit_camp",
  title: "夜探贼寨",
  banner: "wild",
  text: "黑风寨盘踞此地多年，官府悬赏五十两。月黑风高，你摸到了寨墙下——寨中灯火通明，守卫却比想象中松懈。",
  when: function (r) { return rankIdx(r.fame) >= 2; },
  choices: [
    {
      label: "夜探贼寨",
      hint: "生死战！赏银丰厚",
      resolve: function (r) {
        return {
          text: "你翻墙而入，直取中军大帐。",
          combat: { kind: "elite", tier: rk(r), stakes: "deadly", intro: "寨主披衣而起，鬼头刀带着风声劈来。", winText: "天亮时，你提着寨主的刀走出寨门。黑风寨自此除名，官府的赏银与百姓的万民伞，一并送到。", winSilver: 55, winFame: 12 }
        };
      }
    },
    { label: "绕道而行", resolve: function () { return { text: "不是怕，是时机未到。你记下寨子布防，悄然退走。" }; } }
  ]
},
{
  id: "night_escort",
  title: "夜遇镖队",
  banner: "wild",
  followup: "不出三日，龙门镖局放出话来：谁动了那趟镖，就是与整个镖局为敌。",
  text: "月黑风高，一支镖队打此经过，车上蒙着油布，看绳结的勒痕，压车的货轻不了。镖师们连日的疲态都写在脸上——这一票，你是帮，还是抢？",
  when: function (r) { return r.fame >= 40; },
  choices: [
    {
      label: "蒙面劫镖！",
      hint: "大银子（险镖镖银的 1.6 倍）；但护镖的清一色是镖局好手，极难得手，且从此与龙门镖局结仇，侠义大跌",
      resolve: function (r) {
        return {
          text: "你扯块黑布蒙脸，提剑拦住去路：「车留下，人可以走。」",
          combat: { kind: "guard", tier: rk(r) + 2, stakes: "deadly", raidEscort: true, intro: "镖师头领的重枪已挺了过来——这趟镖压着重货，护镖的都是镖局里数得着的好手，比寻常镖师难缠得多。劫镖，就要见血。", winText: "镖车到手！车上是整箱的银锭，沉得压手。但这事瞒不住——龙门镖局的梁子，算是结死了。", winSilver: Math.round(escortPay(2.0) * 1.6), winFame: 5, winKarma: -15, winAddEnemy: { name: "龙门总镖头·龙在天", chance: 1 } }
        };
      }
    },
    {
      label: "护送一程",
      hint: "侠义 +5，结份善缘",
      resolve: function () { return { text: "你亮明身份，与镖队同行了一夜。分别时镖头塞给你二十两程仪：「青山不改，绿水长流。」", silver: 20, karma: 5 }; }
    },
    { label: "擦肩而过", resolve: function () { return { text: "你侧身让开山道。镖轮声渐渐远了，月亮又钻回云里。" }; } }
  ]
},
{
  id: "sect_expulsion",
  title: "师门问罪",
  banner: "inn",
  text: "你近来的行事传回了师门。执法长老连夜下山，脸色铁青：「门规森严，你做的那些事，师门容不下了。给你两条路——认错受罚，或者，叛出师门！」",
  when: function (r) { return (r.sectId === "huashan" || r.sectId === "wudang" || r.sectId === "emei") && r.karma <= -15; },
  choices: [
    {
      label: "认错受罚",
      hint: "贡献清零，侠义回升，留在师门",
      resolve: function () { return { text: "你在祖师像前跪了三天三夜，贡献簿被一笔勾销。师父最后来看你：「剑是直的，人，别走弯路。」", karma: 8, setContrib: 0 }; }
    },
    {
      label: "叛出师门！",
      hint: "杀出山门，从此自立门户",
      resolve: function (r) {
        return {
          text: "你拔剑指着山门牌匾：「此处不留爷——」话音未落，执法长老已出手。",
          leaveSect: true,
          karma: -8,
          combat: { kind: "disciple", tier: rk(r) + 1, stakes: "deadly", intro: "执法长老的剑又快又狠——这一战，是为了自由。", winText: "你杀出山门，身后骂声渐远。从今往后，你的剑，只听你自己的。", winFame: 10 }
        };
      }
    }
  ]
},
{
  id: "blood_invite",
  title: "血刀门招揽",
  banner: "inn",
  text: "酒楼角落，一个红衣汉子盯着你看了很久，忽然把酒杯推过来：「正派那帮伪君子容不下你，我们门主却很欣赏你。血刀门的大门，为你开着。」",
  when: function (r) { return sectCanJoin(r,"xuedao"); },
  choices: [
    { label: "投血刀门", hint: "学血影；劫镖赏银+30%，入派侠义-3，关闭正派招揽、正派奇遇减半", resolve: function () { return { text: "你端起酒一饮而尽。当夜，你在血刀门祠堂里磕了头——门主丁残血笑得很满意。", joinSect: "xuedao", fame: 5, karma: -3 }; } },
    {
      label: "掀桌拒绝",
      hint: "我行我素，谁也不投",
      resolve: function (r) {
        return {
          text: "你把酒杯扣在桌上：「我的剑，不听任何人的。」红衣汉子脸色一沉，袖中短刀已滑到掌心。",
          combat: { kind: "duel", tier: rk(r), stakes: "normal", intro: "血刀门使者短刀如毒蛇吐信。", winText: "使者捂着伤口退走，撂下一句「你会后悔的」。后不后悔另说，今晚的酒钱省了。", winFame: 6 }
        };
      }
    }
  ]
},
{
  id: "sword_friend",
  title: "溪边结友",
  banner: "wild",
  text: "溪边有个青年剑客在练剑，剑势绵密如雨。你驻足看了半炷香，他收剑回头，眼睛一亮：「看得懂我的剑？同道中人！在下秦烈。」",
  when: function (r) { return r.fame >= 20 && r.allies.indexOf("雨剑·秦烈") < 0; },
  choices: [
    {
      label: "与他切磋三招",
      hint: "点到为止；投缘便结为剑友",
      resolve: function (r) {
        return {
          text: "你拔剑出鞘：「请。」",
          combat: { kind: "duel", tier: Math.max(0, rk(r) - 1), stakes: "friendly", intro: "秦烈的剑如春雨绵绵，先看清路数再说。", winText: "三招过后，两人同时收剑大笑。秦烈拍着你的肩：「痛快！往后江湖路上，算我一个。」", winFame: 8, winAddAlly: "雨剑·秦烈" }
        };
      }
    },
    {
      label: "对坐论剑",
      hint: "看悟性；投机也能成友",
      resolve: function (r, luck, r2) {
        return r2() < 0.4 + r.insight * 0.03 + luck
          ? { text: "从剑路聊到剑意，越聊越投机，竟在溪边坐了一下午。临别互通名姓——这个朋友，交下了。", check: "判定：悟性 " + r.insight + " → 相谈甚欢", swordProg: 15, addAlly: "雨剑·秦烈" }
          : { text: "你说东他说西，话不投机半句多。他拱拱手，自顾自练剑去了。", swordProg: 6 };
      }
    },
    { label: "拱手告辞", resolve: function () { return { text: "江湖之大，有缘再会。你背起剑，继续赶路。" }; } }
  ]
},
{
  id: "wounded",
  title: "路遇伤者",
  banner: "wild",
  text: "山道旁的草丛里躺着个浑身是血的中年剑客，左臂齐肘而断，伤口只用布条草草扎着。他听见脚步声，费力地睁开眼：「别……别管我，追兵……就要到了。」",
  when: function (r) { return r.pills >= 1; },
  choices: [
    {
      label: "喂他一颗疗伤丹，背他下山",
      hint: "耗疗伤丹 1 颗；侠义 +8，或结下一位生死之交",
      resolve: function (r, luck, r2) {
        return r2() < 0.6
          ? { text: "丹药下肚，他的气息稳住了。你背着他翻过两座山头，送到山下医馆。他攥住你的袖子：「我秦啸天这条命，是你的了。日后有用得着独臂人的地方，言语一声。」", pills: -1, karma: 8, addAlly: "独臂剑客·秦啸天" }
          : { text: "丹药下肚，他的气息稳住了。你背着他送到山下医馆，他昏睡前含糊说了句多谢。救人一命，这一天没白过。", pills: -1, karma: 8 };
      }
    },
    {
      label: "留下些银两与干粮",
      hint: "银两 -10，侠义 +3",
      lock: function (r) { return r.silver >= 10 ? null : "需要银两 10 两（现 " + r.silver + " 两）"; },
      resolve: function () { return { text: "你把水囊和干粮放在他手边，又留下十两银子。他望着你的背影，嘴唇动了动，终究没喊出声。", silver: -10, karma: 3 }; }
    },
    { label: "绕道而行", hint: "侠义 -3", resolve: function () { return { text: "追兵将至，你不敢多留。走出老远，身后那声呻吟还像在耳边。", karma: -3 }; } }
  ]
},
{
  id: "master_test",
  title: "前辈考较",
  banner: "duel",
  text: "茶楼上，一位独臂老者忽然把筷子往桌上一拍：「小子，你的剑，老夫看了三天了。有三招家传剑法，你若接得下，老夫便指点你一二；接不下——剑留下。」",
  when: function (r) { return r.sword >= 16; },
  choices: [
    {
      label: "抱拳应考",
      hint: "点到为止；胜了得前辈指点",
      resolve: function (r) {
        return {
          text: "你起身把剑横在身前：「前辈请。」",
          combat: { kind: "disciple", tier: rk(r) + 1, stakes: "friendly", intro: "老者单手持剑，招式古朴，却招招落在你最难受的地方。", winText: "三招接完，老者哈哈大笑，把一壶酒推给你：「好根骨！记住——剑快，不如心定。」这一课，抵得上闭关一月。", winFame: 10 }
        };
      }
    },
    {
      label: "自承不及，敬他一壶酒（8 两）",
      hint: "花钱买个平安，也买句真话",
      lock: function (r) { return r.silver >= 8 ? null : "需要银两 8 两（现 " + r.silver + " 两）"; },
      resolve: function (r, luck, r2) {
        return r2() < 0.4 + r.insight * 0.03 + luck
          ? { text: "老者喝了酒，话匣子也开了，絮絮说了半个时辰的剑理。你字字记在心里。", check: "判定：悟性 " + r.insight + " → 受教", silver: -8, swordProg: 20 }
          : { text: "老者喝完酒，摇摇头走了，只留下一句：「剑客的酒，烈；剑客的话，你还没听懂。」", silver: -8, swordProg: 6 };
      }
    },
    { label: "不理会，继续赶路", resolve: function () { return { text: "你结了茶钱起身出门。身后传来一声冷哼，渐渐远了。" }; } }
  ]
}
];

/* ---------- 传承 / 新一世 / 碑文 ---------- */
/* v6：跨世传承只加宽入口——加限时、行囊、盘缠、福缘、达标线，
   不再直接加剑术 / 气血 / 剑意这些本关核心数值，逼玩家靠当世路线规划过关。 */
var UPGRADES = [
  { id: "mingshi", name: "江湖人脉", desc: "每级：每章限时 +2 日（过关窗口更宽）", costs: [30, 70, 150] },
  { id: "tipu", name: "行囊充实", desc: "每级：新一世多带 1 颗疗伤丹", costs: [25, 55, 110, 200] },
  { id: "fugui", name: "锦衣玉食", desc: "每级：新一世盘缠 +30 两", costs: [20, 45, 90] },
  { id: "fuyuan", name: "福缘深厚", desc: "每级：奇遇判定 +5%", costs: [40, 90, 180] },
  { id: "jianxin", name: "过关诀窍", desc: "每级：练剑达标线 -8 修为（门槛更好过）", costs: [160, 320] }
];

/* ================= v6：八章线性江湖路 =================
   每章 = 一段固定步数的邻接路线图（步数 = 奇遇上限）+ 押镖 / 练剑硬门槛。
   steps：路线步数；days：本章限时（日），耗尽未过关即本世结束。 */
var CHAPTERS = [
  { name: "初入江湖", steps: 3, days: 9, intro: "离开故土，第一段江湖路。先把脚下的路走完，才谈得上扬名。" },
  { name: "小镇扬名", steps: 4, days: 11, intro: "镇子不大，眼睛不少。这一段路走完，你的名字得让人记住。" },
  { name: "镖路风波", steps: 4, days: 12, intro: "镖路之上，风波不断。步步都要踩稳。" },
  { name: "门派试炼", steps: 5, days: 13, intro: "各派都在看着你。这一关，考的是真功夫。" },
  { name: "恩怨了结", steps: 5, days: 14, intro: "旧账新仇，都在这一段路上等你。" },
  { name: "塞北江南", steps: 6, days: 17, intro: "从塞北的风沙走到江南的烟雨，路越长，心越定。" },
  { name: "武林大会", steps: 6, days: 16, intro: "群雄毕至。走到这里的人，已经没有弱者。" },
  { name: "华山之巅", steps: 7, days: 18, intro: "最后一段路，通向华山之巅。走完它，论剑台上见。" }
];
var ROUTE_NODE_NAMES = { start: "起点", fight: "擂台", train: "练剑地", study: "旧书摊", elder: "白发老人", market: "集市", forest: "山林", danger: "险地", inn: "茶馆", sect: "门派差事", event: "奇遇" };
var ROUTE_NODE_POOL = ["fight", "train", "study", "elder", "market", "forest", "danger", "inn", "event", "event"];
/* v8：章首选路——每章开局选一条，路线按路生成，选了不能换 */
var ROADS = [
  { id: "guan", name: "官道", tag: "稳", desc: "大路朝天，人多眼杂也最安稳。", hint: "节点多为练剑地、旧书摊、茶馆、集市——少有战斗，奖励中规中矩。" },
  { id: "shan", name: "山道", tag: "险", desc: "翻山越岭，强人出没，收获也大。", hint: "节点多为擂台、险地、山林——战斗多，擂台胜了名声 +12、银两 +15。" },
  { id: "an", name: "暗道", tag: "快", desc: "小路穿林，少走一步，但处处是险。", hint: "路线少 1 步（省 1 日），节点全是擂台、险地、山林与奇遇——没有茶馆、集市、练剑地。" }
];
function roadName(run) { var r = ROADS.filter(function (x) { return x.id === ((run && run.road) || "guan"); })[0]; return r ? r.name : "官道"; }
function genRoute(chapterIdx, hasSect, road) {
  var ch = CHAPTERS[chapterIdx] || CHAPTERS[0];
  var steps = ch.steps;
  var pool;
  if (road === "guan") pool = ["train", "train", "study", "elder", "market", "inn", "inn", "event", "fight", "study"];
  else if (road === "shan") pool = ["fight", "fight", "danger", "danger", "forest", "train", "event", "fight", "danger"];
  else if (road === "an") { steps = Math.max(2, ch.steps - 1); pool = ["fight", "danger", "forest", "event", "fight", "danger", "forest", "event"]; }
  else pool = ROUTE_NODE_POOL.slice();
  if (hasSect && road !== "an") pool.push("sect", "sect");
  var layers = [[{ id: "start", type: "start" }]];
  var uid = 0;
  for (var li = 0; li < steps; li++) {
    var count = 2 + (rng() < 0.45 ? 1 : 0);
    var layer = [];
    var usedTypes = {};
    for (var ni = 0; ni < count; ni++) {
      var type = pool[Math.floor(rng() * pool.length)];
      var guard = 0;
      while (usedTypes[type] && guard < 6) { type = pool[Math.floor(rng() * pool.length)]; guard++; }
      usedTypes[type] = true;
      uid++;
      layer.push({ id: "n" + uid, type: type });
    }
    layers.push(layer);
  }
  var edges = {};
  for (var ei = 0; ei < layers.length - 1; ei++) {
    var cur = layers[ei], nxt = layers[ei + 1];
    cur.forEach(function (nd) {
      var outs = [];
      var k = cur.length === 1 ? nxt.length : (rng() < 0.55 ? 1 : 2);
      var cp = nxt.slice();
      while (outs.length < Math.min(k, nxt.length) && cp.length > 0) {
        var j = Math.floor(rng() * cp.length);
        outs.push(cp[j].id);
        cp.splice(j, 1);
      }
      edges[nd.id] = outs;
    });
    nxt.forEach(function (nd) {
      var has = cur.some(function (c) { return (edges[c.id] || []).indexOf(nd.id) >= 0; });
      if (!has) { var c0 = cur[Math.floor(rng() * cur.length)]; edges[c0.id].push(nd.id); }
    });
  }
  return { layers: layers, edges: edges, current: "start", visited: ["start"], stepsLeft: steps, road: road || "guan" };
}
/* 路线节点：每个节点一个二选一事件，选项明码标价，奖励多为永久增益 */
function routeNodeChoices(type, run) {
  var tier = Math.max(0, Math.min(6, run.chapter || 0));
  switch (type) {
    case "fight": var shan = run.road === "shan"; return [
      { label: "登台切磋", hint: shan ? "山道多强人，胜了扬名（名声 +12、银两 +15）" : "点到为止，胜了扬名（名声 +8、银两 +10）", resolve: function () { return { text: "你纵身上台，抱拳道：「讨教了。」", combat: { kind: "duel", tier: tier, stakes: "friendly", intro: "台下好手应声而上，剑光乍起。", winText: "你胜下这一阵，台下喝彩四起。", winFame: shan ? 12 : 8, winSilver: shan ? 15 : 10 } }; } },
      { label: "台下观摩", hint: "稳妥，剑术修为 +14", resolve: function () { return { text: "你看了一日擂台，各家剑路都在心里过了一遍。", swordProg: 14 }; } }
    ];
    case "train": return [
      { label: "苦练剑法", hint: "剑术修为大涨（永久）", resolve: function (r) { return { text: "寻一处瀑布水潭，你练了整整一日剑，剑锋渐渐能劈开水幕。", swordProg: 26 + r.insight }; } },
      { label: "静坐观势", hint: "悟剑意概率约 " + Math.round((0.35 + luckBonus()) * 100) + "%（已计福缘）", resolve: function (r, luck, r2) { return r2() < 0.35 + luck ? { text: "水势至柔又至刚，你忽然明白了剑势的道理。", swordProg: 12, intentUp: true } : { text: "你坐了半日，只悟出些皮毛。", swordProg: 12 }; } }
    ];
    case "study": return [
      { label: "买下剑谱研读（10 两）", hint: "悟性永久 +1", lock: function (r) { return r.silver >= 10 ? null : "需要银两 10 两（现 " + r.silver + " 两）"; }, resolve: function (r) { return r.silver >= 10 ? { text: "你把这本旧剑谱读了三遍，字字句句都嚼透了——悟性这东西，是一点点磨出来的。", silver: -10, insight: 1 } : { text: "囊中羞涩，缘分未到。" }; } },
      { label: "抄录残页", hint: "剑术修为 +18", resolve: function () { return { text: "你借了纸笔，把残页上的剑路一一抄下，边抄边比划。", swordProg: 18 }; } }
    ];
    case "elder": return [
      { label: "恭敬请教", hint: "悟剑意概率约 " + Math.round((0.45 + luckBonus()) * 100) + "%（已计福缘）", resolve: function (r, luck, r2) { return r2() < 0.45 + luck ? { text: "老人折了根竹枝喂你三十招，临走一句「剑是直的」——你记了整整一夜。", swordProg: 16, intentUp: true } : { text: "老人只摇头，但他摇头的地方，你都记下了。", swordProg: 16 }; } },
      { label: "请他喝一壶酒（8 两）", hint: "名声 +4", lock: function (r) { return r.silver >= 8 ? null : "需要银两 8 两（现 " + r.silver + " 两）"; }, resolve: function (r) { return r.silver >= 8 ? { text: "老人喝得高兴，拍着你的肩说后生可畏。话传出去，你的名声涨了些。", silver: -8, fame: 4 } : { text: "囊中羞涩，老人也不介意，笑着自斟自饮去了。" }; } }
    ];
    case "market": return [
      { label: "帮工搬货", hint: "银两 +16", resolve: function () { return { text: "你在集市上帮商队搬了一日货，肩膀酸了，钱袋鼓了。", silver: 16 }; } },
      { label: "逛药铺（12 两）", hint: "疗伤丹 +1", lock: function (r) { return r.silver >= 12 ? null : "需要银两 12 两（现 " + r.silver + " 两）"; }, resolve: function (r) { return r.silver >= 12 ? { text: "你在药铺配了一颗疗伤丹，仔细揣进怀里。", silver: -12, pills: 1 } : { text: "囊中羞涩，药铺掌柜把丹药收了回去。" }; } }
    ];
    case "forest": return [
      { label: "进山狩猎", hint: "身法永久 +1", resolve: function () { return { text: "你在山林里追了一日野猪，脚步比来时轻快了许多——身法这东西，是跑出来的。", body: 1 }; } },
      { label: "采药歇脚", hint: "疗伤丹 +1", resolve: function () { return { text: "你认出几味止血的草药，就地配了一颗疗伤丹，仔细揣进怀里，又歇了半日。", pills: 1 }; } }
    ];
    case "danger": return [
      { label: "深入探险", hint: "五五开：剑术修为 +42，或重伤气血 -28", resolve: function (r, luck, r2) { return r2() < 0.5 ? { text: "险地深处竟有一处前人练剑的石窟，壁上剑痕纵横——你照着练了一日，大有所得。", swordProg: 42 } : { text: "落石毫无征兆地砸下来，你虽避开要害，仍被砸得头破血流。", hp: -28 }; } },
      { label: "绕道而行", hint: "稳妥，剑术修为 +8", resolve: function () { return { text: "不是怕，是时机未到。你绕开险地，顺路练了几式剑。", swordProg: 8 }; } }
    ];
    case "inn": return [
      { label: "听江湖消息", hint: "名声 +5", resolve: function () { return { text: "茶馆里说书人正讲到你前些日子的事迹，满堂喝彩——你的名号，又响了几分。", fame: 5 }; } },
      { label: "替茶客出头", hint: "侠义 +4，名声 +3", resolve: function () { return { text: "几个泼皮在茶馆里讹诈茶客，你按剑起身，他们立刻作鸟兽散。", karma: 4, fame: 3 }; } }
    ];
    case "sect": return [
      { label: "办门派差事", hint: "门派贡献 +14", resolve: function () { return { text: "你替师门办了一桩差事，办得干净利落，贡献簿上记了一笔。", contrib: 14 }; } },
      { label: "向师兄讨教", hint: "剑术修为 +16", resolve: function () { return { text: "师兄把压箱底的两式剑招拆开揉碎讲给你听，受益匪浅。", swordProg: 16 }; } }
    ];
    case "event": return [
      { label: "凑近看个究竟", hint: "约 " + Math.round((0.5 + luckBonus()) * 100) + "% 捡便宜银两 +18（已计福缘），余下撞上麻烦气血 -16", resolve: function (r, luck, r2) { return r2() < 0.5 + luck ? { text: "路边一辆翻倒的货车，车主正愁没人搭手。你帮着扶正了车，车主塞给你一包碎银，连声道谢。", silver: 18 } : { text: "你刚凑近，一伙泼皮便围了上来讹钱，你虽脱身，还是挂了彩。", hp: -16 }; } },
      { label: "远远绕开", hint: "稳妥，名声 +3、剑术修为 +8", resolve: function () { return { text: "多一事不如少一事。你绕开那处热闹，顺路把剑式又温习了一遍。", fame: 3, swordProg: 8 }; } }
    ];
  }
  return [
    { label: "继续赶路", hint: "剑术修为 +10", resolve: function () { return { text: "你整了整行囊，继续向前。", swordProg: 10 }; } }
  ];
}

function defaultMeta() {
  return { legacy: 0, upgrades: {}, lives: 0, bestRank: 0, titles: [], notesSeen: "", keptTechs:[], maxIntent:0, sectsJoined:[] };
}

function newRun(name, originId, meta, talentId) {
  var o = ORIGINS.find(function (x) { return x.id === originId; }) || ORIGINS[0];
  var up = function (id) { return meta.upgrades[id] || 0; };
  var startWeaponIdx = (o.id === "escort" || o.id === "street" || o.id === "smith") ? 1 : 0;
  return {
    name: name,
    originId: originId,
    talentId: talentId || "",
    day: 1,
    hp: o.maxHp,
    maxHp: o.maxHp,
    stamina: 100,
    silver: o.silver + up("fugui") * 30,
    fame: o.fame,
    sword: o.sword,
    body: o.body,
    insight: o.insight,
    swordProg: 0,
    intent: 0,
    weaponIdx: startWeaponIdx,
    techLevels: { basic: 1 },
    equippedTech: "basic",
    sectId: null,
    sectContrib: 0,
    qingyuanPages: 0, /* v10.0：已集齐的《青元剑诀》残页数（3 张集齐即习得） */
    qingyuanPagesGot: {}, /* v10.0：残页来源去重（escort/oldman/tourney 各 1 张） */
    baishanFailedChapter: null, /* v10.0：拜山入门试失败的章节（本章已试过，下章再试） */
    pills: (o.id === "herbalist" ? 2 : 1) + up("tipu"),
    duelsWon: 0,
    kills: 0,
    karma: 0,
    enemies: {},
    allies: [],
    bonds: {},
    chapter: 0,
    chapterDay0: 1,
    chapterDays: CHAPTERS[0].days + up("mingshi") * 2,
    escortsDone: 0, /* 本章已送达的险镖趟数（第 4 章起的出关门槛只认它） */
    escortsAny: 0, /* v7.1：本章已送达的任意档镖趟数（第 1–3 章门槛认它） */
    gateTrainDone: false, /* v7.1：本章过关练剑是否已达标 */
    road: null, /* v8：本章选的路（官道/山道/暗道），选了才生成路线 */
    route: null,
    shortcutUsed: false, /* v8：本章是否已走过捷径 */
    gatePhase: false,
    roadDone: false,
    log: [name + "背起" + (WEAPONS[startWeaponIdx] ? WEAPONS[startWeaponIdx].name : "剑") + "，推开" + (o.name === "山村少年" ? "柴门" : "大门") + "——江湖，我来了。"]
  };
}

function legacyFor(r, ending) {
  var v = Math.floor(r.fame / 8) + rankIdx(r.fame) * 12 + r.duelsWon * 2 + r.intent * 8 + Math.floor(r.day / 3);
  var bondSum = 0;
  Object.keys(r.bonds || {}).forEach(function (k) { bondSum += r.bonds[k] || 0; });
  v += bondSum * 2;
  if (ending === "天下第一") v += 150;
  if (ending === "开宗立派" || ending === "归隐山林" || ending === "云游四海") v += 150 + 40; /* v8.3：天下第一篇三条路——夺魁的 150 照算（成就是实打实赢来的），走完一路另加 40 */
  if (ending === "金盆洗手" || ending === "绿林枭雄") v += 40;
  if (r.karma >= 40) v += 20;
  if (r.karma <= -40) v += 15;
  return Math.max(5, v);
}

function epitaphFor(r, ending, cause) {
  var tech = technique(r.equippedTech);
  var lines = [
    "【江湖碑文】",
    r.name + "，" + originName(r.originId) + "出身，仗剑江湖 " + r.day + " 日。",
    "位列「" + rankTitle(r.fame) + "」，佩" + (WEAPONS[r.weaponIdx] ? WEAPONS[r.weaponIdx].name : "剑") + "，主修《" + tech.name + "》，剑意至「" + (INTENT_NAMES[r.intent] || "") + "」。",
    "一生胜 " + r.duelsWon + " 阵，斩敌 " + r.kills + " 人，" + (r.sectId ? "曾入" + sectName(r.sectId) + "门下" : "无门无派，独行江湖") + "。"
  ];
  var closeFriends = Object.keys(r.bonds || {}).filter(function (k) { return (r.bonds[k] || 0) >= 2; });
  if (closeFriends.length > 0) lines.push("江湖故人：" + closeFriends.join("、") + "——这一世，他不是一个人走完的。");
  else if (r.allies.length > 0) lines.push("途中结识 " + r.allies.join("、") + "，萍水相逢，各自珍重。");
  if(r.sectTourneyChampion)lines.push("曾夺门派大比魁首，三战全胜，同门共证。");
  if (r.karma >= 30) lines.push("一生行侠仗义，救人于水火——江湖提起他的名字，无不竖起大拇指。");
  else if (r.karma <= -30) lines.push("行事狠辣，亦正亦邪——绿林道上提起他的名字，无不压低声音。");
  else if (Object.keys(r.enemies).length > 0) lines.push("身后还留着 " + Object.keys(r.enemies).length + " 段没了的恩怨，江湖的账，从来算不清。");
  if (ending === "天下第一") lines.push(r.karma <= -30 ? "华山之巅，连胜三杰，群雄敢怒不敢言——魔道至尊，自此始。" : "华山之巅，连胜三杰，剑压群雄——天下第一，实至名归。");
  else if (ending === "开宗立派") lines.push(r.karma <= -30 ? "华山夺魁之后，于山下开宗立派，门规森严、剑出无情——江湖人敬他三分，也怕他七分。" : "华山夺魁之后，于山下开宗立派，桃李满天下——一代宗师，剑法与规矩，一并传了下去。");
  else if (ending === "归隐山林") lines.push("华山夺魁之后，卸剑归山，结庐竹林——江湖从此少了一位剑客，多了一段‘天下第一住在山里’的传说。");
  else if (ending === "云游四海") lines.push("华山夺魁之后，仗剑远游，大漠、东海、海外皆有他的足迹——传说越传越远，而他，还在路上。");
  else if (ending === "金盆洗手") lines.push("功成身退，金盆洗手，归隐山林。江湖从此少了一位剑客，多了一段传说。");
  else if (ending === "绿林枭雄") lines.push("金盆洗手那日，来的全是绿林朋友。官府的海捕文书，还在城门口贴着——这就算归隐了。");
  else lines.push(cause || "葬于江湖。剑在，人不在。");
  lines.push("—— 江湖路远，剑心不灭。");
  return lines.join("\n");
}
