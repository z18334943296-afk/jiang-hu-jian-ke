"use strict";
/* ================= v7：押镖（多段镖路） =================
   一趟镖分多段路：安稳 3 段、寻常 4 段、险镖 5 段。每段按住赶路走完，
   段与段之间会遇岔路 / 探子 / 涨水 / 地头蛇四类抉择，或劫道者拦路。
   镖银随抉择与货物完好度动态浮动，送达按「当前镖银 × 货物完好度」结算。
   山贼可打、可谈判买路、可凭名声威慑；成名高手只能生死战或弃镖。
   失败要被抢、赔货主（60~80 两）、跌名声。出关门槛按章节递进，见 gateMode / gateProgressText。 */
var ESCORT_TIERS = [
  { id: "safe", name: "安稳镖", mult: 0.7, stamina: 18, segs: 3, tierDelta: -1, ambushBase: 0.3, desc: "走官道大路，共 3 段路，镖银薄些，胜在稳当。", risk: "劫道的多是毛贼 · 输了被抢、赔货主、跌名声", journeyNote: "官道平坦，往来人多，顶多遇上几个毛贼。" },
  { id: "normal", name: "寻常镖", mult: 1.0, stamina: 24, segs: 4, tierDelta: 0, ambushBase: 0.5, desc: "穿山过林的寻常镖路，共 4 段路，镖银公道。", risk: "山贼劫道 · 输了被抢、赔货主、跌名声", journeyNote: "山道两侧林深草密，留神劫镖的。" },
  { id: "risky", name: "险镖", mult: 2.0, stamina: 32, segs: 5, tierDelta: 1, ambushBase: 0.15, desc: "贵重镖货，共 5 段路，镖银翻倍——消息早走漏出去了。", risk: "成名高手劫道（结算险镖段位 +2，带蓄力重击）· 第 4 章起生死战：输了殁命、弃镖 = 闯关失败；前三章败北只赔货主、跌名声", journeyNote: "这趟货太扎眼，途中可能遇到成名高手，并非每趟必遇——留神！" }
];
function escortTierDef(id) {
  return ESCORT_TIERS.find(function (x) { return x.id === id; }) || ESCORT_TIERS[1];
}
/* v7.1：天赋「行路无阻」——押镖体力消耗 -30%，选档显示、够不够、实扣、退还都按这个数算 */
function escortStaminaCost(run, tier) {
  if (!tier) return 0;
  return run && run.talentId === "xinglu" ? Math.max(1, Math.round(tier.stamina * 0.7)) : tier.stamina;
}
function journeyAmbushChance(tier, riskPlus) {
  return clamp(tier.ambushBase + (riskPlus || 0), 0.05, tier.id === "risky" ? 0.35 : 0.95);
}
function escortOddsText(tier) {
  var total = (1 - Math.pow(1 - tier.ambushBase, tier.segs - 1)) * 100;
  return "每段基础拦截 " + Math.round(tier.ambushBase * 100) + "% · 前 " + (tier.segs - 1) + " 段独立抽取 · 整趟至少一次约 " + total.toFixed(1) + "%（基础值）；岔路和探子选择会调整后续风险" + (tier.id === "risky" ? "，单段范围5%–35%" : "，单段范围5%–95%") + "。";
}
function startJourney(tier) {
  S.escortJourney = {
    tierId: tier.id, tierName: tier.name, seg: 1, segs: tier.segs,
    pay: escortPay(tier.mult), cargo: 100, phase: "travel",
    choiceType: "", ambushKind: "", riskPlus: 0, lastChoice: "", departed: false,
    msg: "镖车出镇，" + tier.journeyNote + "按住按钮催马赶路，走完一段是一段。"
  };
}
function journeyChips(j) {
  return '<div style="margin-top:.75rem;display:flex;flex-wrap:wrap;gap:.375rem">' +
    '<span style="border:1px solid var(--gold);border-radius:999px;background:var(--surface-2);padding:2px .6rem;font-size:13px">当前镖银 <b>' + j.pay + ' 两</b></span>' +
    '<span style="border:1px solid var(--border);border-radius:999px;background:var(--surface-2);padding:2px .6rem;font-size:13px">货物完好 <b>' + j.cargo + '%</b></span>' +
    '<span style="border:1px solid var(--border);border-radius:999px;background:var(--surface-2);padding:2px .6rem;font-size:13px">后续单段拦截 ' + Math.round(journeyAmbushChance(escortTierDef(j.tierId), j.riskPlus) * 100) + '%</span>' +
    '<span style="border:1px solid var(--border);border-radius:999px;background:var(--surface-2);padding:2px .6rem;font-size:13px">第 <b>' + Math.min(j.seg, j.segs) + ' / ' + j.segs + ' 段</b></span></div>';
}
function journeyNextSegment(note, feedback) {
  var j = S.escortJourney;
  if (!j) { S.screen = "main"; render(); return; }
  j.departed = true; /* 走完一段 / 见过抉择 / 打过一场：再取消就是途中弃镖，不再退体力 */
  j.seg += 1;
  j.phase = "travel";
  j.choiceType = "";
  j.ambushKind = "";
  if (note) j.msg = note;
  S.journeyFeedback = feedback || null; /* v9.0：抉择后的即时反馈（真实变化），无抉择时清空 */
  S.screen = "escort";
  saveSoon();
  render();
}
/* v9.0：押镖抉择前拍快照，抉择后对比——只显示真正变了的镖银/货物/银两/气血/名声/日子 */
function journeyBefore() {
  var jj = S.escortJourney, rr = S.run;
  if (!jj || !rr) return null;
  return { pay: jj.pay, cargo: jj.cargo, silver: rr.silver, hp: rr.hp, fame: rr.fame, day: rr.day };
}
function journeyDeltaText(before) {
  var jj = S.escortJourney, rr = S.run;
  if (!jj || !rr || !before) return "无变化";
  var parts = [];
  var sgn = function (n) { return n > 0 ? "+" + n : "" + n; };
  if (jj.pay !== before.pay) parts.push("镖银 " + sgn(jj.pay - before.pay) + " 两");
  if (jj.cargo !== before.cargo) parts.push("货物完好 " + sgn(jj.cargo - before.cargo) + "%");
  if (rr.silver !== before.silver) parts.push("银两 " + sgn(rr.silver - before.silver));
  if (rr.hp !== before.hp) parts.push("气血 " + sgn(rr.hp - before.hp));
  if (rr.fame !== before.fame) parts.push("名声 " + sgn(rr.fame - before.fame));
  if (rr.day !== before.day) parts.push("过 " + (rr.day - before.day) + " 日");
  return parts.length > 0 ? parts.join(" · ") : "无变化";
}
function advanceJourneyAfterFight() {
  var j = S.escortJourney;
  if (!j) { S.screen = "main"; render(); return; }
  if (j.seg >= j.segs) { deliverJourney(); return; }
  journeyNextSegment("劫道者退了，镖车无恙。喘口气，继续赶路——还剩 " + (j.segs - j.seg) + " 段。");
}
function journeyTravelDone() {
  var j = S.escortJourney;
  if (!j) return;
  if (j.seg >= j.segs) { deliverJourney(); return; }
  var tier = escortTierDef(j.tierId);
  var ambushP = journeyAmbushChance(tier, j.riskPlus);
  var roll = rng();
  if (roll < ambushP) {
    j.phase = "ambush";
    j.ambushKind = j.tierId === "risky" ? "elite" : "bandit";
    j.msg = j.ambushKind === "elite"
      ? "前方山道上，一人横剑而立，气度森然——是冲着这趟镖来的成名高手。这一关，躲不过去。"
      : "两侧林中喊杀声起——劫镖的来了！为首的拎着鬼头刀，眼睛直往镖车上瞟。";
    render();
    return;
  }
  if (roll < ambushP + 0.45) {
    var types = ["fork", "scout", "flood", "toll"].filter(function (t) { return t !== j.lastChoice; });
    j.choiceType = types[Math.floor(rng() * types.length)] || "fork";
    j.lastChoice = j.choiceType;
    j.phase = "choice";
    render();
    return;
  }
  journeyNextSegment("这一段平平安安，连风都顺着镖车吹。");
}
function deliverJourney() {
  var j = S.escortJourney;
  var run = S.run;
  if (!j || !run) { S.screen = "main"; render(); return; }
  var before = { silver: run.silver, fame: run.fame };
  var pagesBefore = run.qingyuanPages || 0; /* v10.0：送达前残页数，用于结算卡提示 */
  var qyBefore = !!run.techLevels["qingyuan"];
  var finalPay = Math.max(1, Math.round(j.pay * j.cargo / 100));
  var isRisky = j.tierId === "risky";
  var wasGate = S.gateEscort;
  var ok = applyOutcome({
    text: "镖车稳稳当当送到地头。货主验货结账——这一趟" + j.tierName + "，走完了。",
    silver: finalPay, fame: 2,
    qingyuanPage: (run.chapter || 0) === 0 ? "escort" : undefined /* v10.0：第 1 章押镖送达得 1 张青元残页 */
  }, true);
  S.escortJourney = null;
  S.escortTier = null;
  if (!ok) return;
  var nr = S.run;
  var gained = nr.silver - before.silver;
  nr.escortsAny = (nr.escortsAny || 0) + 1;
  if (isRisky) nr.escortsDone = (nr.escortsDone || 0) + 1;
  var counts = gateTierCounts(nr, j.tierId);
  var gateClear = wasGate && gateMet(nr);
  S.gateEscort = false;
  saveSoon();
  if (gateClear) SFX.gatePass(); else SFX.win(); /* v8.7：送达音效——计入门槛响过关音，否则响小胜音 */
  showSummary({
    heading: "押镖送达",
    title: "押镖 · " + j.tierName,
    text: "镖车送达，货主当面验货：货物完好 " + j.cargo + "%，按约结清镖银 " + gained + " 两。这一趟 " + j.segs + " 段路，总算没白走。",
    deltas: summaryDeltas(before, nr),
    notes: [counts
      ? "这一趟计入本章出关门槛——" + gateProgressText(nr) + "。" + (gateClear ? "门槛已全部达成，点「继续」回关口，「出关」按钮已经点亮。" : gateMode(nr) === "and" ? "还差练剑达标一项。" : "")
      : "这是" + j.tierName + "：只结镖银，不计出关趟数——" + gateProgressText(nr) + "。"].concat(
      (nr.qingyuanPages || 0) > pagesBefore
        ? ["得《青元剑诀》残页一张（" + nr.qingyuanPages + "/3）——集齐三页，自会悟得。" + (nr.techLevels["qingyuan"] && !qyBefore ? "残页已集齐，习得《青元剑诀》！" : "")]
        : [])
  }, function () {
    /* v9.5（Runable 独立诊断复核，代码为准）：押镖流程原来根本不抽招揽池，
       押镖型玩家八章撞不见门派是必然。改法：正常送达、名声已到账后，第一
       次合格送达（名声≥40、无门派、侠义>−20）保底安排一次招揽——不是再加
       一个低概率。sectInviteOffered 只触发一次，避免重复送达或重复点击连
       续弹邀请；婉拒后想入派就走云游/路线奇遇（招揽权重 ×5）。
       v10.0 F2：招揽已发出的标记改在玩家答复时才置位（见 renderEvent），
       这里不再提前置位——否则弹层中刷新会把招揽丢了。
       回关口行为不变（wasGate 时回路线图），本章限时结算不变。 */
    var nr2 = S.run;
    if (nr2 && sectCanJoin(nr2,"huashan") && !nr2.sectInviteOffered && nr2.fame >= 40 && nr2.karma > -20) {
      var inv = EVENTS.find(function (e) { return e.id === "sect_invite"; });
      if (inv) {
        S.lastEventId = "sect_invite";
        S.currentEvent = inv;
        S.pickedChoice = null;
        S.eventResult = null;
        S.eventReturn = wasGate ? "route" : "main";
        S.screen = "event";
        render();
        return;
      }
    }
    if (gateClear) S.chapterMsg = "押镖送达——本章门槛已全部达成，「出关」按钮点亮了，点它进下一章。";
    S.screen = wasGate ? "route" : "main";
    render();
  });
}
function abandonJourney() {
  var j = S.escortJourney;
  var run = S.run;
  if (!j || !run) { S.screen = "main"; render(); return; }
  if (j.tierId === "risky" && S.gateEscort && gateMode(run) === "risky") {
    S.escortJourney = null;
    S.escortTier = null;
    S.gateEscort = false;
    endRun(run, "闯关失败", "面对成名高手，你弃镖脱身——结算险镖丢了，这一关，没过去。", true);
    return;
  }
  var before = { silver: run.silver, fame: run.fame };
  var fine = Math.min(run.silver, 60 + Math.floor(rng() * 21));
  var nr = Object.assign({}, run, { silver: run.silver - fine, fame: Math.max(0, run.fame - 5), day: run.day + 1 });
  nr.log = ["押镖半路弃镖脱身，镖车丢在了山道上。回镇赔了货主 " + fine + " 两，名声也跌了——这一趟，人财两伤。"].concat(nr.log).slice(0, 40);
  S.run = nr;
  S.escortJourney = null;
  S.escortTier = null;
  var wasGate = S.gateEscort;
  S.gateEscort = false;
  saveSoon();
  showSummary({
    heading: "押镖失败",
    title: "押镖 · " + j.tierName,
    text: "你弃下镖车抽身退走。回镇之后，镖局按规矩让你赔货主 " + fine + " 两，江湖上也传你护镖不力——名声 -5。",
    deltas: summaryDeltas(before, nr),
    notes: ["丢镖不计出关趟数。伤只能靠疗伤丹养——客栈睡不好伤。"]
  }, function () { S.screen = wasGate ? "route" : "main"; render(); });
}
function journeyBanditCombat(introSuffix) {
  var j = S.escortJourney;
  var run = S.run;
  if (!j || !run) return;
  var tier = escortTierDef(j.tierId);
  startCombat({
    kind: "bandit",
    tier: Math.max(0, rankIdx(run.fame) + tier.tierDelta),
    stakes: "normal",
    title: "押镖 · 劫道",
    intro: "山贼拎着鬼头刀围住镖车——护住镖车！" + (introSuffix || ""),
    winText: "劫匪被杀散，镖车安然无恙。"
  }, "escort", { escortTier: j.tierId });
}
function journeyEliteCombat() {
  var j = S.escortJourney;
  var run = S.run;
  if (!j || !run) return;
  /* v7：结算险镖的劫道者段位 +2——比寻常险镖的成名高手还要高两段 */
  startCombat({
    kind: "elite",
    tier: rankIdx(run.fame) + 1 + 2,
    stakes: "deadly",
    bossRush: true,
    title: "押镖 · 成名高手劫道",
    intro: "成名高手横剑拦道，气度森然——他出手前总先沉腰蓄势，看清那一下再挡。" + (gateMode(run) === "risky" ? "这一战没有退路：赢了送镖过关，输了就是死。" : "前三章不取性命：赢了送镖过关，输了只赔货主、跌名声，养好伤还能再来；第 4 章起才是生死战。"),
    winText: "高手被你逼退，镖车安然无恙。这一趟险镖，走通了。"
  }, "escort", { escortTier: j.tierId });
}
var JOURNEY_CHOICES = {
  fork: {
    title: "岔路口",
    text: "前面分出两条路：一条是穿山近道，能省下大把脚程，镖局愿为赶时间加钱；一条是绕远的大路，平坦稳当。",
    options: [
      { label: "抄近道赶时间", hint: "镖银 +15%；但近道难走，往后更不太平", act: function (j) {
        j.pay = Math.round(j.pay * 1.15);
        j.riskPlus += 0.25;
        if (rng() < 0.35) { j.cargo = Math.max(40, j.cargo - 10); return "近道颠簸，车上几只箱子磕碰受损（货物完好 -10%）——好在镖银涨到了 " + j.pay + " 两。"; }
        return "近道省了大把脚程，货主听说能提前送达，痛快加钱——镖银涨到 " + j.pay + " 两。";
      } },
      { label: "走大路求稳", hint: "稳妥，镖银与货物都不变", act: function () { return "大路绕是绕了些，胜在平坦。镖车稳稳当当，继续向前。"; } }
    ]
  },
  scout: {
    title: "探子拦路",
    text: "一个獐头鼠目的汉子在路边探头探脑，见你看他，陪着笑凑上来：「爷，前面路不好走……」——是劫道者放出来的探子。",
    options: [
      { label: "赏他十两茶钱", hint: "银两 -10；探子指条太平路，往后太平些", lock: function (r) { return r.silver >= 10 ? null : "需要银两 10 两"; }, act: function (j, r) {
        j.riskPlus -= 0.3;
        return "十两茶钱递过去，探子掂了掂，笑着指了条太平路：「爷，走这边，包您没事。」";
      }, silver: -10 },
      { label: "拔剑吓退他", hint: "五五开：吓退了无事；吓不退就得打一场", act: function (j) {
        if (rng() < 0.55) return "你剑一出鞘，探子脸都白了，连滚带爬钻进林子——这条路上，暂时没人敢动你的镖。";
        return null; /* 吓不退 → 开打 */
      }, combatOnFail: true },
      { label: "袖手不管，继续赶路", hint: "探子回去报信，往后更不太平", act: function (j) { j.riskPlus += 0.3; return "你理都不理，催车便走。身后那探子盯着镖车看了半晌，转身钻进林子——报信去了。"; } }
    ]
  },
  flood: {
    title: "山溪涨水",
    text: "连日大雨，山溪涨水漫过了石桥，水声轰轰。镖车沉重，硬过怕要出事。",
    options: [
      { label: "等水退了再过", hint: "耗一日，稳妥无损", act: function (j, r) { return "DAY1"; } },
      { label: "涉水硬过", hint: "货物完好 -12~22%，还可能挂彩", act: function (j) {
        var dmg = 12 + Math.floor(rng() * 11);
        j.cargo = Math.max(40, j.cargo - dmg);
        if (rng() < 0.3) return "HURT:" + dmg;
        return "你牵着马、推着车，咬着牙蹚过齐腰深的水。上了岸清点货物——水浸了几箱，货物完好 -" + dmg + "%。";
      } }
    ]
  },
  toll: {
    title: "地头蛇买路",
    text: "山口设了道木栅，几个挎刀汉子懒洋洋地拦住去路：「这山是我们寨子的。过山，留买路钱——不多，镖银的两成。」",
    options: [
      { label: "谈判买路", hint: "付镖银的两成，破财免灾，不动刀兵", lock: function (r) { var jj = S.escortJourney; var t = jj ? Math.max(5, Math.round(jj.pay * 0.2)) : 5; return r.silver >= t ? null : "需要银两 " + t + " 两"; }, act: function (j, r) {
        var toll = Math.max(5, Math.round(j.pay * 0.2));
        if (r.silver < toll) return null;
        return "TOLL:" + toll;
      } },
      { label: "亮名号威慑", hint: "看名声：吓退了无事，吓不退就得打", act: function (j, r) {
        if (rng() < 0.35 + r.fame / 600) return "FAMEOK";
        return null; /* 吓不退 → 开打 */
      }, combatOnFail: true },
      { label: "硬闯过去", hint: "直接开打——打赢了不用花钱", act: function () { return "FIGHT"; } }
    ]
  }
};
function resolveJourneyChoice(idx) {
  var j = S.escortJourney;
  var run = S.run;
  if (!j || !run) return;
  var def = JOURNEY_CHOICES[j.choiceType];
  if (!def) { journeyNextSegment("你整了整行囊，继续赶路。"); return; }
  var opt = def.options[idx];
  if (!opt) return;
  if (opt.lock && opt.lock(run)) return;
  if (j.choiceType === "toll" && idx === 0 && run.silver < Math.max(5, Math.round(j.pay * 0.2))) return; /* 买路钱不够，谈不成 */
  var before = journeyBefore();
  if (opt.silver) {
    S.run = Object.assign({}, run, { silver: Math.max(0, run.silver + opt.silver) });
    run = S.run;
  }
  var res = opt.act(j, run);
  if (res === null || res === "FIGHT") { journeyBanditCombat(opt.combatOnFail ? "——没吓住，反倒激得他们先动了手！" : ""); return; }
  if (typeof res === "string" && res.indexOf("TOLL:") === 0) {
    var toll = Number(res.slice(5));
    S.run = Object.assign({}, S.run, { silver: Math.max(0, S.run.silver - toll) });
    journeyNextSegment("你让出 " + toll + " 两买路钱。地头蛇掂了掂，挥手放行：「爷，爽快。下回还走这条道。」", journeyDeltaText(before));
    return;
  }
  if (res === "DAY1") {
    S.run = Object.assign({}, S.run, { day: S.run.day + 1, log: ["押镖途中遇山溪涨水，你在岸边扎营等了一日，水退才过。（本章限时照走）"].concat(S.run.log).slice(0, 40) });
    journeyNextSegment("等了一日，水势退了，镖车稳稳过桥——耽误的这一日，算进本章限时里了。", journeyDeltaText(before));
    return;
  }
  if (typeof res === "string" && res.indexOf("HURT:") === 0) {
    var dmgF = Number(res.slice(5));
    var nr2 = Object.assign({}, S.run, { hp: Math.max(1, S.run.hp - 10) });
    S.run = nr2;
    journeyNextSegment("你牵着马蹚过齐腰深的水，腿上被水下石头划开一道口子（气血 -10）。清点货物——水浸了几箱，货物完好 -" + dmgF + "%。", journeyDeltaText(before));
    return;
  }
  if (res === "FAMEOK") {
    S.run = Object.assign({}, S.run, { fame: S.run.fame + 2 });
    journeyNextSegment("你报上名号，剑尖轻挑。几个汉子脸色大变，忙不迭搬开木栅：「不知是您老的镖，冲撞了！」（名声 +2）", journeyDeltaText(before));
    return;
  }
  journeyNextSegment(res || "你整了整行囊，继续赶路。", journeyDeltaText(before));
}
function resolveJourneyAmbush(idx) {
  var j = S.escortJourney;
  var run = S.run;
  if (!j || !run) return;
  if (j.ambushKind === "elite") {
    if (idx === 0) { journeyEliteCombat(); return; }
    abandonJourney();
    return;
  }
  /* 山贼：打 / 谈判买路 / 威慑 */
  if (idx === 0) { journeyBanditCombat(""); return; }
  var beforeA = journeyBefore();
  if (idx === 1) {
    var toll = Math.max(5, Math.round(j.pay * 0.2));
    if (run.silver < toll) return;
    S.run = Object.assign({}, run, { silver: run.silver - toll });
    journeyNextSegment("你让出 " + toll + " 两买路钱。为首的山贼掂了掂，咧嘴让开道：「爷，懂规矩。这趟镖，我们不动。」", journeyDeltaText(beforeA));
    return;
  }
  if (rng() < 0.35 + run.fame / 600) {
    S.run = Object.assign({}, run, { fame: run.fame + 2 });
    journeyNextSegment("你按剑报上名号。山贼们脸色大变，作鸟兽散——你的名号，如今在道上也算块招牌了。（名声 +2）", journeyDeltaText(beforeA));
    return;
  }
  journeyBanditCombat("——虚张声势被识破了，山贼狞笑着围了上来！");
}
function renderEscort() {
  var run = S.run;
  if (!run) { S.screen = "start"; return render(); }
  var j = S.escortJourney;
  if (!j) {
    /* 选档：三档的镖银、体力、段数、劫道者全部明码标价 */
    var hs = '<section class="wrap" style="padding-top:1rem"><div class="card">' +
      '<h2 class="font-cal" style="margin:0;font-size:24px">押镖上路</h2>' +
      '<p style="margin:.5rem 0 0;font-size:15px;line-height:1.7">龙门镖局有三趟镖等着人接。一趟镖分几段路走，路上全是抉择——镖银越厚，半路越凶险。接哪趟，你自己掂量。</p>' +
      (S.gateEscort ? '<p style="margin:.5rem 0 0;border-radius:6px;background:color-mix(in srgb, var(--accent) 10%, transparent);padding:.5rem;font-size:13px;line-height:1.7;color:var(--accent-ink)">这是过关押镖：<b>' + gateProgressText(run) + '</b>。' + (gateMode(run) === "risky" ? "结算险镖的劫道者段位 +2，半路败北或弃镖 = 闯关失败，本世结束，传承只结算一半。" : "任意一档送达都计入趟数；前三章押镖败北只赔货主、跌名声，养好伤还能再来。") + '</p>' : '') +
      '<div style="margin-top:1rem;display:flex;flex-direction:column;gap:.5rem">';
    ESCORT_TIERS.forEach(function (t) {
      var cost = escortStaminaCost(run, t);
      var afford = run.stamina >= cost;
      var counts = gateTierCounts(run, t.id);
      hs += '<button type="button" class="choice-btn" data-tier="' + t.id + '"' + (afford ? "" : " disabled") + ' style="' + (afford ? "" : "opacity:.45;") + '">' +
        '<span style="font-size:16px;font-weight:600">' + t.name + '</span><span style="margin-left:.5rem;font-size:12px;color:var(--gold)">镖银约 ' + escortPay(t.mult) + ' 两 · 体力 -' + cost + (cost !== t.stamina ? '（行路无阻 -30%）' : '') + ' · 共 ' + t.segs + ' 段路</span>' +
        '<span style="display:block;margin-top:2px;font-size:12px;line-height:1.6;color:' + (counts ? "#3f6b3e" : "var(--dim)") + '">' + (S.gateEscort ? (counts ? "这一档送达计入本章出关门槛。" : "这一档送达不计入本章出关门槛，只结镖银。") : "") + '</span>' +
        '<span style="display:block;margin-top:2px;font-size:12px;line-height:1.6;color:var(--dim)">' + escortOddsText(t) + '</span>' +
        '<span style="display:block;margin-top:2px;font-size:12px;line-height:1.6;color:var(--dim)">' + t.desc + '</span>' +
        '<span style="display:block;margin-top:2px;font-size:12px;line-height:1.6;color:var(--accent-ink)">' + ((t.id === "risky" && S.gateEscort && gateMode(run) !== "risky") ? "成名高手劫道（带蓄力重击）· 前三章：败北或弃镖只赔货主、跌名声，不结束本世" : t.risk) + (afford ? "" : " · 体力不足") + '</span></button>';
    });
    hs += '</div>' +
      '<button type="button" id="esc-cancel" class="btn-plain" style="margin-top:.5rem;min-height:2.5rem;font-size:12px">这趟不走了，回去</button>' +
      '</div></section>';
    app.innerHTML = hs;
    app.querySelectorAll("[data-tier]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t2 = escortTierDef(b.getAttribute("data-tier"));
        var cost2 = escortStaminaCost(S.run, t2);
        if (!t2 || !S.run || S.run.stamina < cost2) return;
        S.escortTier = t2.id;
        S.run = Object.assign({}, S.run, { stamina: clamp(S.run.stamina - cost2, 0, 100) });
        startJourney(t2);
        saveSoon();
        render();
      });
    });
    document.getElementById("esc-cancel").addEventListener("click", function () {
      if (S.gateEscort) { S.gateEscort = false; S.screen = "route"; render(); return; }
      S.screen = "main";
      render();
    });
    return;
  }
  /* 镖路进行中 */
  var h = '<section class="wrap" style="padding-top:1rem"><div class="card">' +
    '<h2 class="font-cal" style="margin:0;font-size:24px">押镖上路 · ' + esc(j.tierName) + '</h2>' +
    journeyChips(j) +
    '<p style="margin:.75rem 0 0;font-size:15px;line-height:1.7">' + esc(j.msg) + '</p>' +
    (S.journeyFeedback ? '<p style="margin:.5rem 0 0;font-size:13px;line-height:1.7;color:var(--dim)" role="status">变化：' + esc(S.journeyFeedback) + '</p>' : '');
  if (j.phase === "travel") {
    h += '<div style="position:relative;margin-top:1.25rem;height:1.5rem;overflow:hidden;border-radius:999px;background:rgba(0,0,0,.15)" aria-hidden="true">' +
      '<div id="esc-fill" style="height:100%;background:var(--gold);width:0%"></div>' +
      '<span id="esc-cart" class="font-cal" style="position:absolute;top:50%;transform:translateY(-50%);font-size:18px;color:var(--accent-ink);left:-10px">镖</span></div>' +
      '<p id="esc-pct" style="margin:.375rem 0 0;text-align:center;font-size:12px;color:var(--dim)">本段路程 0%</p>' +
      '<button type="button" id="esc-hold" class="big-btn" style="margin-top:.75rem;min-height:5rem" aria-label="按住赶路">按 住 赶 路</button>' +
      '<p style="margin:.5rem 0 0;text-align:center;font-size:12px;color:var(--dim)">按住走完这一段（约 2 秒）；松手镖车就会停下。前方是岔路、探子、涨水，还是劫道者，谁也说不准。</p>' +
      '<button type="button" id="esc-cancel" class="btn-plain" style="margin-top:.5rem;min-height:2.5rem;font-size:12px">' + (j.departed ? (S.gateEscort && gateMode(run) === "risky" ? "途中弃镖，回去（弃镖 = 闯关失败，本世结束）" : "途中弃镖，回去（赔货主 60~80 两、名声 -5）") : "这趟不走了，回去（退还体力）") + '</button>';
  } else if (j.phase === "choice") {
    var def = JOURNEY_CHOICES[j.choiceType] || JOURNEY_CHOICES.fork;
    h += '<div style="margin-top:1rem;border:1px solid var(--gold);border-radius:var(--radius);background:var(--surface-2);padding:1rem">' +
      '<p class="font-cal" style="margin:0;font-size:20px">' + esc(def.title) + '</p>' +
      '<p style="margin:.5rem 0 0;font-size:14px;line-height:1.7">' + esc(def.text) + '</p>' +
      '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.5rem">';
    def.options.forEach(function (opt, i) {
      var lockReason = opt.lock ? opt.lock(run) : null;
      var extra = "";
      if (j.choiceType === "toll" && i === 0) extra = "（" + Math.max(5, Math.round(j.pay * 0.2)) + " 两）";
      if (j.choiceType === "scout" && i === 0) extra = "";
      h += '<button type="button" class="choice-btn" data-jchoice="' + i + '"' + (lockReason ? " disabled" : "") + ' style="' + (lockReason ? "opacity:.45;" : "") + '">' +
        '<span style="font-size:16px;font-weight:600">' + esc(opt.label) + extra + '</span>' +
        (lockReason
          ? '<span style="display:block;margin-top:2px;font-size:12px;color:var(--accent-ink)">条件不足：' + esc(lockReason) + '</span>'
          : '<span style="display:block;margin-top:2px;font-size:12px;color:var(--dim)">' + esc(opt.hint) + '</span>') +
        '</button>';
    });
    h += '</div></div>';
  } else if (j.phase === "ambush") {
    var ambushTier = escortTierDef(j.tierId);
    var ambushSpec = j.ambushKind === "elite"
      ? { kind: "elite", tier: rankIdx(run.fame) + 3, stakes: "deadly", bossRush: true }
      : { kind: "bandit", tier: Math.max(0, rankIdx(run.fame) + ambushTier.tierDelta), stakes: "normal" };
    h += '<div style="margin-top:1rem;border:1px solid var(--accent);border-radius:var(--radius);background:var(--surface-2);padding:1rem">' +
      '<p class="font-cal" style="margin:0;font-size:20px;color:var(--accent-ink)">' + (j.ambushKind === "elite" ? "成名高手劫道" : "山贼劫道") + '</p>' +
      '<p style="margin:.5rem 0 0;font-size:12px;line-height:1.6;color:var(--gold)">⚔ ' + esc(combatPreviewText(ambushSpec, run)) + '</p>' +
      '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.5rem">';
    if (j.ambushKind === "elite") {
      h += '<button type="button" class="choice-btn" data-jambush="0"><span style="font-size:16px;font-weight:600">拔剑，' + (gateMode(run) === "risky" ? "生死一战" : "迎战") + '</span><span style="display:block;margin-top:2px;font-size:12px;color:var(--dim)">成名高手不谈买卖——赢了继续送镖，' + (gateMode(run) === "risky" ? "输了就是死" : "前三章输了只赔货主、跌名声") + '</span></button>' +
        '<button type="button" class="choice-btn" data-jambush="1"><span style="font-size:16px;font-weight:600">弃镖脱身</span><span style="display:block;margin-top:2px;font-size:12px;color:var(--accent-ink)">' + (S.gateEscort && gateMode(run) === "risky" ? "这是结算险镖：弃镖 = 闯关失败，本世结束" : "丢镖赔货主（60~80 两）、名声 -5") + '</span></button>';
    } else {
      var tollB = Math.max(5, Math.round(j.pay * 0.2));
      h += '<button type="button" class="choice-btn" data-jambush="0"><span style="font-size:16px;font-weight:600">拔剑迎战</span><span style="display:block;margin-top:2px;font-size:12px;color:var(--dim)">打赢了不用花钱；输了被抢、赔货主、跌名声</span></button>' +
        '<button type="button" class="choice-btn" data-jambush="1"' + (run.silver < tollB ? " disabled" : "") + ' style="' + (run.silver < tollB ? "opacity:.45;" : "") + '"><span style="font-size:16px;font-weight:600">谈判买路（' + tollB + ' 两）</span><span style="display:block;margin-top:2px;font-size:12px;color:var(--dim)">' + (run.silver < tollB ? "银两不足" : "从镖银里让出两成，破财免灾，不动刀兵") + '</span></button>' +
        '<button type="button" class="choice-btn" data-jambush="2"><span style="font-size:16px;font-weight:600">亮名号威慑</span><span style="display:block;margin-top:2px;font-size:12px;color:var(--dim)">看名声：吓退了无事，吓不退就得打</span></button>';
    }
    h += '</div></div>';
  }
  h += '</div></section>';
  app.innerHTML = h;
  app.querySelectorAll("[data-jchoice]").forEach(function (b) {
    b.addEventListener("click", function () { resolveJourneyChoice(Number(b.getAttribute("data-jchoice"))); });
  });
  app.querySelectorAll("[data-jambush]").forEach(function (b) {
    b.addEventListener("click", function () { resolveJourneyAmbush(Number(b.getAttribute("data-jambush"))); });
  });
  if (j.phase !== "travel") return;
  var progress = 0, holding = false, fired = false;
  var fillEl = document.getElementById("esc-fill");
  var cartEl = document.getElementById("esc-cart");
  var pctEl = document.getElementById("esc-pct");
  var holdBtn = document.getElementById("esc-hold");
  var anim = trackAnim({
    raf: 0, stopped: false,
    stop: function () { this.stopped = true; cancelAnimationFrame(this.raf); }
  });
  var last = performance.now();
  var step = function (now) {
    if (anim.stopped) return;
    var dt = Math.min(64, now - last);
    last = now;
    if (!fired) {
      if (holding) progress = Math.min(100, progress + (dt * 100) / 1900);
      else progress = Math.max(0, progress - (dt * 100) / 9000);
      fillEl.style.width = progress + "%";
      cartEl.style.left = "calc(" + progress + "% - 10px)";
      pctEl.textContent = "本段路程 " + Math.floor(progress) + "%";
      if (progress >= 100) {
        fired = true;
        anim.stop();
        journeyTravelDone();
        return;
      }
    }
    anim.raf = requestAnimationFrame(step);
  };
  anim.raf = requestAnimationFrame(step);
  function setHold(v) {
    holding = v;
    holdBtn.textContent = v ? "疾 驰 中…" : "按 住 赶 路";
    holdBtn.style.filter = v ? "brightness(.85)" : "";
  }
  holdBtn.addEventListener("pointerdown", function (e) { e.preventDefault(); setHold(true); });
  ["pointerup", "pointerleave", "pointercancel"].forEach(function (evName) {
    holdBtn.addEventListener(evName, function () { setHold(false); });
  });
  holdBtn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  document.getElementById("esc-cancel").addEventListener("click", function () {
    if (j.departed) { abandonJourney(); return; } /* 已见过路况：按弃镖结算，不退体力、不重抽路线 */
    var tier = escortTierDef(j.tierId);
    S.run = Object.assign({}, S.run, { stamina: clamp(S.run.stamina + escortStaminaCost(S.run, tier), 0, 100) });
    S.escortJourney = null;
    S.escortTier = null;
    saveSoon();
    if (S.gateEscort) { S.gateEscort = false; S.screen = "route"; render(); return; }
    S.screen = "main";
    render();
  });
}

