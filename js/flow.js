"use strict";
/* ================= 游戏流程 ================= */
function swordProgReward(run, amount) {
  return Math.round(Math.round(amount) * (run.talentId === "jiangu" ? 1.25 : 1));
}
function gainSwordProg(nr, amount, notes) {
  nr.swordProg += swordProgReward(nr, amount);
  while (nr.swordProg >= 100) {
    nr.swordProg -= 100;
    nr.sword += 1;
    notes.push("剑术精进——剑术已至 " + nr.sword + "！");
  }
}
function gainIntent(nr, notes) {
  if (nr.intent < 5) {
    nr.intent += 1;
    notes.push("剑意精进——「" + INTENT_NAMES[nr.intent] + "」！");
  } else {
    gainSwordProg(nr, 20, notes);
  }
}

/* ================= v10.0：青元剑诀残页 =================
   3 张集齐即习得《青元剑诀》；来源去重（escort/oldman/tourney 各 1 张）；
   已习得或已拿过该来源的残页不再重复给。返回 true 表示本次给了残页。 */
function grantQingyuanPage(nr, source, notes) {
  if (!nr || !source || nr.techLevels["qingyuan"]) return false;
  nr.qingyuanPagesGot = nr.qingyuanPagesGot || {};
  if (nr.qingyuanPagesGot[source]) return false;
  nr.qingyuanPagesGot[source] = true;
  nr.qingyuanPages = (nr.qingyuanPages || 0) + 1;
  if (nr.qingyuanPages >= 3) {
    nr.techLevels["qingyuan"] = 1;
    notes.push("青元残页集齐（3/3）——习得《青元剑诀》！");
    if (technique("qingyuan").dmg > technique(nr.equippedTech).dmg) {
      nr.equippedTech = "qingyuan";
      notes.push("已改修《青元剑诀》。");
    }
    return true;
  }
  notes.push("得《青元剑诀》残页一张（" + nr.qingyuanPages + "/3）——集齐三页，自会悟得。");
  return true;
}

/* ================= v9.0：即时反馈标签（只显示真实发生的变化） =================
   snapshotRun 在一次选择生效前拍快照，diffChips 对比前后两份快照，
   只列出真正变了的项——数值按实际到账算（含天命倍率、修为进阶、结交/结仇），
   没变的项不出现，不编、不猜。 */
function snapshotRun(r) {
  if (!r) return null;
  return {
    hp: r.hp, maxHp: r.maxHp, stamina: r.stamina, silver: r.silver, fame: r.fame,
    sword: r.sword, swordProg: r.swordProg, body: r.body, insight: r.insight,
    pills: r.pills, karma: r.karma, intent: r.intent, sectId: r.sectId,
    sectContrib: r.sectContrib, weaponIdx: r.weaponIdx, day: r.day,
    qingyuanPages: r.qingyuanPages || 0, /* v10.0：青元残页数 */
    techLevels: Object.assign({}, r.techLevels || {}),
    enemies: Object.assign({}, r.enemies || {}),
    allies: (r.allies || []).slice(),
    bonds: Object.assign({}, r.bonds || {})
  };
}
function diffChips(before, after) {
  if (!before || !after) return [];
  var d = [];
  var sgn = function (n) { return n > 0 ? "+" + n : "" + n; };
  if (after.hp !== before.hp) d.push("气血 " + sgn(after.hp - before.hp));
  if (after.silver !== before.silver) d.push("银两 " + sgn(after.silver - before.silver));
  if (after.fame !== before.fame) d.push("名声 " + sgn(after.fame - before.fame));
  if (after.stamina !== before.stamina) d.push("体力 " + sgn(after.stamina - before.stamina));
  if (after.day !== before.day) d.push("过 " + (after.day - before.day) + " 日");
  var progDelta = (after.swordProg - before.swordProg) + (after.sword - before.sword) * 100;
  if (after.sword !== before.sword) d.push("剑术 " + before.sword + " → " + after.sword);
  if (progDelta > 0) d.push("剑术修为 +" + progDelta);
  if (after.body !== before.body) d.push("身法 " + sgn(after.body - before.body) + "（永久）");
  if (after.insight !== before.insight) d.push("悟性 " + sgn(after.insight - before.insight) + "（永久）");
  if (after.maxHp !== before.maxHp) d.push("气血上限 " + sgn(after.maxHp - before.maxHp));
  if (after.pills !== before.pills) d.push("疗伤丹 " + sgn(after.pills - before.pills));
  if (after.karma !== before.karma) d.push("侠义 " + sgn(after.karma - before.karma));
  if (after.intent !== before.intent) d.push("剑意 →「" + (INTENT_NAMES[after.intent] || "") + "」");
  if (after.sectContrib !== before.sectContrib) d.push("门派贡献 " + sgn(after.sectContrib - before.sectContrib));
  if ((after.qingyuanPages || 0) !== (before.qingyuanPages || 0)) d.push("青元残页 " + (after.qingyuanPages || 0) + "/3"); /* v10.0 */
  if (after.sectId !== before.sectId) {
    if (after.sectId) d.push("入" + sectName(after.sectId));
    else d.push("离开师门");
  }
  if (after.weaponIdx !== before.weaponIdx) d.push("佩剑 →「" + ((WEAPONS[after.weaponIdx] || {}).name || "宝剑") + "」");
  Object.keys(after.techLevels || {}).forEach(function (id) {
    if (!before.techLevels[id]) d.push("习得《" + technique(id).name + "》");
    else if (after.techLevels[id] !== before.techLevels[id]) d.push("《" + technique(id).name + "》" + before.techLevels[id] + " 层 → " + after.techLevels[id] + " 层");
  });
  (after.allies || []).forEach(function (a) {
    if (before.allies.indexOf(a) < 0) d.push("结交「" + a + "」");
    else if ((after.bonds[a] || 0) > (before.bonds[a] || 0)) d.push("与「" + a + "」交情加深");
  });
  Object.keys(after.enemies || {}).forEach(function (e) {
    if (before.enemies[e] === undefined) d.push("结下仇家「" + e + "」");
  });
  Object.keys(before.enemies || {}).forEach(function (e) {
    if (after.enemies[e] === undefined) d.push("与「" + e + "」恩怨两清");
  });
  return d;
}

function endRun(finalRun, ending, cause, partial) {
  normalizeTeamMeta(S.meta);
  Object.keys(finalRun.techLevels).forEach(function(id){if(S.meta.keptTechs.indexOf(id)<0)S.meta.keptTechs.push(id);});
  S.meta.maxIntent=Math.max(S.meta.maxIntent,finalRun.intent);
  if(finalRun.sectId&&S.meta.sectsJoined.indexOf(finalRun.sectId)<0)S.meta.sectsJoined.push(finalRun.sectId);
  var epitaph = epitaphFor(finalRun, ending, cause);
  var gained = legacyFor(finalRun, ending);
  if (partial) gained = Math.max(3, Math.floor(gained * 0.5)); /* 闯关失败：传承只结算一半 */
  S.meta.legacy += gained;
  S.meta.lives += 1;
  S.meta.bestRank = Math.max(S.meta.bestRank, rankIdx(finalRun.fame));
  if ((ending === "天下第一" || EPILOGUE_ENDINGS.indexOf(ending) >= 0) && S.meta.titles.indexOf("天下第一") < 0) S.meta.titles.push("天下第一"); /* v8.3：走天下第一篇三条路的结局也算夺过魁，称号只记一次 */
  /* v8.7：结局音效——夺魁/新结局胜；战死类败，但战斗里 finish 已响过败音的（S.combat 还在）不再重复 */
  if (ending === "天下第一" || EPILOGUE_ENDINGS.indexOf(ending) >= 0) SFX.win();
  else if (!S.combat) SFX.lose();
  S.chronicle.unshift({
    heroName: finalRun.name,
    ending: ending,
    rankTitle: ending === "天下第一" ? "天下第一" : rankTitle(finalRun.fame),
    days: finalRun.day,
    epitaph: epitaph,
    cause: cause || ""
  });
  S.chronicle = S.chronicle.slice(0, 30);
  S.endInfo = { ending: ending, epitaph: epitaph, legacy: gained, run: finalRun, partial: !!partial, cause: cause || "" };
  S.run = null;
  S.combat = null;
  S.currentEvent = null;
  S.panel = null;
  S.screen = "end";
  save(); /* v8.4：结算当场落盘，不等 300ms 防抖——落幕后立即刷新也不丢结算、不重入 */
  render();
}

function applyOutcome(o, advanceDay, baseStamina) {
  if (!S.run) return false;
  baseStamina = baseStamina || 0;
  var nr = Object.assign({}, S.run, { techLevels: Object.assign({}, S.run.techLevels) });
  var notes = [];
  if (o.hp) nr.hp = clamp(nr.hp + o.hp, 0, nr.maxHp);
  if (o.silver) nr.silver = Math.max(0, nr.silver + (o.silver > 0 ? Math.round(o.silver * fate.silverMult) : o.silver));
  if (o.fame) nr.fame = Math.max(0, nr.fame + (o.fame > 0 ? Math.round(o.fame * fate.fameMult) : o.fame));
  if (o.pills) nr.pills = clamp(nr.pills + o.pills, 0, 9);
  if (o.body) nr.body += o.body; /* 永久增益：身法 */
  if (o.insight) nr.insight += o.insight; /* 永久增益：悟性 */
  if (o.maxHp) { nr.maxHp += o.maxHp; nr.hp = clamp(nr.hp + o.maxHp, 0, nr.maxHp); }
  if (o.contrib) addSectContrib(nr,o.contrib);
  if (o.swordProg) gainSwordProg(nr, o.swordProg, notes);
  if (o.intentUp) gainIntent(nr, notes);
  if (o.weaponUp) {
    if (nr.weaponIdx < WEAPONS.length - 1) {
      nr.weaponIdx += 1;
      notes.push("佩剑换作「" + (WEAPONS[nr.weaponIdx] ? WEAPONS[nr.weaponIdx].name : "宝剑") + "」。");
    } else nr.silver += 80;
  }
  if (o.learnTech && !nr.techLevels[o.learnTech]) {
    nr.techLevels[o.learnTech] = 1;
    notes.push("习得《" + technique(o.learnTech).name + "》！");
    if (technique(o.learnTech).dmg > technique(nr.equippedTech).dmg) {
      nr.equippedTech = o.learnTech;
      notes.push("已改修《" + technique(o.learnTech).name + "》。");
    }
  }
  if(o.tombMap)nr.tombMap=true;
  if (o.qingyuanPage) grantQingyuanPage(nr, o.qingyuanPage, notes); /* v10.0：青元残页（集齐 3 张习得） */
  if (o.joinSect) {
    if(!sectCanJoin(nr,o.joinSect))return false;
    nr.sectId = o.joinSect;
    if(S.meta.sectsJoined.indexOf(o.joinSect)<0)S.meta.sectsJoined.push(o.joinSect);
    nr.sectContrib = 0;
    nr.sectContribTotal=0;nr.sectRank=0;nr.sectTrainingChapter=-1;
    if(o.joinSect==="xuedao")nr.bloodSectJoined=true;
    notes.push("入" + sectName(o.joinSect) + "门下。");
  }
  if (o.karma) {
    nr.karma = clamp(nr.karma + o.karma, -100, 100);
    notes.push(o.karma > 0 ? "侠义 +" + o.karma + "。" : "侠义 " + o.karma + "。");
  }
  if (o.addEnemy && nr.enemies[o.addEnemy] === undefined) {
    nr.enemies = Object.assign({}, nr.enemies);
    nr.enemies[o.addEnemy] = rankIdx(nr.fame) + 1;
    notes.push("结下仇家：「" + o.addEnemy + "」——这段恩怨，早晚要了。");
  }
  if (o.addAlly && nr.allies.indexOf(o.addAlly) < 0) {
    nr.allies = nr.allies.concat([o.addAlly]);
    if(nr.sectId==="emei"){nr.fame+=2;notes.push("峨眉宗风：结交新友，名声 +2。");}
    nr.bonds = Object.assign({}, nr.bonds || {});
    nr.bonds[o.addAlly] = Math.min(5, (nr.bonds[o.addAlly] || 0) + 1);
    notes.push("结交「" + o.addAlly + "」——多条朋友多条路。");
  } else if (o.addAlly) {
    nr.bonds = Object.assign({}, nr.bonds || {});
    nr.bonds[o.addAlly] = Math.min(5, (nr.bonds[o.addAlly] || 0) + 1);
    notes.push("与「" + o.addAlly + "」的交情又深了一层。");
  }
  if (o.clearEnemy && nr.enemies[o.clearEnemy] !== undefined) {
    var restE = Object.assign({}, nr.enemies);
    delete restE[o.clearEnemy];
    nr.enemies = restE;
    notes.push("与「" + o.clearEnemy + "」的恩怨两清。");
  }
  if (o.strengthenEnemy && nr.enemies[o.strengthenEnemy] !== undefined) {
    nr.enemies = Object.assign({}, nr.enemies);
    nr.enemies[o.strengthenEnemy] = (nr.enemies[o.strengthenEnemy] || 0) + 1;
  }
  if (o.leaveSect) {
    nr.formerSect=nr.sectId;nr.sectLeftChapter=nr.chapter;
    nr.enemies=Object.assign({},nr.enemies);nr.enemies[sectName(nr.sectId)+"执法长老"]=rankIdx(nr.fame)+1;
    nr.sectId = null;
    nr.sectContrib = 0;
    nr.sectContribTotal=0;nr.sectRank=0;
    notes.push("你已不在师门名册之上，从此自立门户。");
  }
  if (o.setContrib !== undefined) nr.sectContrib = o.setContrib;
  nr.stamina = clamp(nr.stamina + baseStamina + (o.stamina || 0), 0, 100);
  if (advanceDay) {
    nr.day += 1;
    /* v7：日子过去不会自己长好伤——每日自动回血已删除，气血只能靠疗伤丹回 */
  }
  nr.log = [o.text].concat(notes, nr.log).slice(0, 40);
  if (nr.hp <= 0) {
    endRun(nr, "战死", o.death || "重伤不治，倒在了江湖路上。");
    return false;
  }
  S.run = nr;
  saveSoon();
  return true;
}

function startCombat(spec, source, extra) {
  extra = extra || {};
  /* v8.9：有立绘的 Boss 战先出对阵闪屏（静默），点「出剑迎战」才进战斗；无立绘直接开打 */
  var portrait = (typeof versusPortraitFor === "function") ? versusPortraitFor(spec, source, extra) : null;
  if (portrait) {
    S.versus = { spec: spec, source: source, extra: extra, portrait: portrait };
    S.screen = "versus";
    render();
    return;
  }
  startCombatNow(spec, source, extra);
}

function startCombatNow(spec, source, extra) {
  extra = extra || {};
  SFX.combatStart(); /* v8.7：开战音效（点按进战斗时响，闪屏本身静默） */
  var enemy = makeEnemy(spec.kind, spec.tier, rng, extra.tourneyIdx, spec.enemyName);
  if (spec.enemyStyle) enemy.style = spec.enemyStyle;
  enemy.atk = Math.round(enemy.atk * fate.enemyAtkMult * 10) / 10;
  S.combat = { spec: spec, enemy: enemy, source: source, tourneyIdx: extra.tourneyIdx, winContrib: extra.winContrib, escortPay: extra.escortPay, escortTier: extra.escortTier, baishanSect: extra.baishanSect };
  S.screen = "combat";
  render();
}

function handleCombatEnd(res) {
  if (!S.run || !S.combat) return;
  var c = S.combat;
  var run = S.run;
  var before = { silver: run.silver, fame: run.fame };
  var nr = Object.assign({}, run, { hp: res.hp, pills: res.pills, techLevels: Object.assign({}, run.techLevels) });
  var notes = [];
  var journey = c.source === "escort" ? S.escortJourney : null;
  if(c.source==="sect_tourney"){sectTourneyEnd(res,c,nr);return;}
  var sumTitle = c.source === "escort" ? "押镖 · " + (journey ? journey.tierName : "镖路")
    : c.source === "tournament" ? "华山论剑"
    : c.source === "revenge" ? "复仇了结 · " + c.enemy.name
    : (c.spec.title || c.enemy.name);
  function destScreen() {
    if (c.source === "route") return "route";
    if (c.source === "revenge") return "revenge";
    if (c.source === "event" && S.routePending) { consumeRouteStep(S.routePending); S.routePending = null; return "route"; }
    return "main";
  }
  if (res.type === "win") {
    var winHeal=Math.min(nr.maxHp-nr.hp,techPassiveMod(run,"winHeal")||0);
    nr.hp+=winHeal;if(winHeal)notes.push("回春：胜后恢复 "+winHeal+" 气血。");
    if(c.spec.learnTechOnWin&&!nr.techLevels[c.spec.learnTechOnWin]){nr.techLevels[c.spec.learnTechOnWin]=1;notes.push("习得《"+technique(c.spec.learnTechOnWin).name+"》！");}
    nr.duelsWon += 1;
    if (c.spec.stakes !== "friendly") nr.kills += 1;
    var silver = Math.round((c.spec.winSilver != null ? c.spec.winSilver : c.enemy.rewardSilver) * fate.silverMult * (run.talentId === "caoyun" ? 1.2 : 1));
    var fame = Math.round((c.spec.winFame != null ? c.spec.winFame : c.enemy.rewardFame) * fate.fameMult);
    if(run.sectId==="huashan"&&c.source==="tournament")fame=Math.round(fame*1.5);
    if(run.sectId==="xuedao"&&c.spec.raidEscort)silver=Math.round(silver*1.3);
    nr.silver += silver;
    nr.fame += fame;
    if (c.winContrib) { addSectContrib(nr,c.winContrib); notes.push("门派贡献 +" + c.winContrib + "。"); }
    if (c.spec.winKarma) {
      nr.karma = clamp(nr.karma + c.spec.winKarma, -100, 100);
      notes.push(c.spec.winKarma > 0 ? "侠义 +" + c.spec.winKarma + "——江湖上又多了一个记你好的人。" : "侠义 " + c.spec.winKarma + "——这事传出去，正派人士怕是要皱眉了。");
    }
    if (c.spec.winAddEnemy && rng() < c.spec.winAddEnemy.chance && nr.enemies[c.spec.winAddEnemy.name] === undefined) {
      nr.enemies = Object.assign({}, nr.enemies);
      nr.enemies[c.spec.winAddEnemy.name] = rankIdx(nr.fame) + 1;
      notes.push("结下仇家：「" + c.spec.winAddEnemy.name + "」——这段恩怨，早晚要了。");
    }
    if (c.spec.winAddAlly && nr.allies.indexOf(c.spec.winAddAlly) < 0) {
      nr.allies = nr.allies.concat([c.spec.winAddAlly]);
      if(nr.sectId==="emei"){nr.fame+=2;notes.push("峨眉宗风：结交新友，名声 +2。");}
      nr.bonds = Object.assign({}, nr.bonds || {});
      nr.bonds[c.spec.winAddAlly] = Math.min(5, (nr.bonds[c.spec.winAddAlly] || 0) + 1);
      notes.push("结交「" + c.spec.winAddAlly + "」——多条朋友多条路。");
    }
    if (c.spec.clearEnemyOnWin && nr.enemies[c.spec.clearEnemyOnWin] !== undefined) {
      var rest = Object.assign({}, nr.enemies);
      delete rest[c.spec.clearEnemyOnWin];
      nr.enemies = rest;
      notes.push("与「" + c.spec.clearEnemyOnWin + "」的恩怨，就此了结。");
    }
    if (res.crits >= 2 && rng() < 0.3) gainIntent(nr, notes);
    if (c.spec.qingyuanPage && (nr.chapter || 0) === 1) grantQingyuanPage(nr, c.spec.qingyuanPage, notes); /* v10.0：第 2 章小镇比武胜了得 1 张青元残页 */
    nr.day += 1;
    nr.log = [c.spec.winText + "（银两 +" + silver + "，名声 +" + fame + "）"].concat(notes, nr.log).slice(0, 40);
    S.run = nr;
    S.combat = null;
    if (c.source === "baishan") {
      /* v10.0：拜山入门试赢了——当场入派（无声望门槛，拜帖已在开打前扣过） */
      nr.sectId = c.baishanSect;
      if(S.meta.sectsJoined.indexOf(nr.sectId)<0)S.meta.sectsJoined.push(nr.sectId);
      nr.sectContrib = 0;
      nr.sectRank=0;nr.sectContribTotal=0;nr.sectTrainingChapter=-1;
      if(nr.sectId==="xuedao"){nr.bloodSectJoined=true;nr.karma=clamp(nr.karma-3,-100,100);}
      nr.log = ["投帖拜山，入门一试你胜了——从今日起，你是" + sectName(c.baishanSect) + "弟子了。"].concat(nr.log).slice(0, 40);
      S.run = nr;
      saveSoon();
      showSummary({
        heading: "拜山入门",
        title: "投帖拜山 · " + sectName(c.baishanSect),
        text: c.spec.winText,
        deltas: summaryDeltas(before, nr),
        notes: notes.concat(["已入" + sectName(c.baishanSect) + "门下，藏经阁已为你打开（参修本派剑法需贡献）。"])
      }, function () { S.screen = "main"; render(); });
      return;
    }
    if (c.source === "tournament") {
      var idx = c.tourneyIdx || 0;
      if (idx >= 2) { saveSoon(); startEpilogue(); return; } /* v8.3：夺魁后先进「天下第一篇」，走完一路再结算 */
      /* v7：论剑阵间不再回血——伤只能靠疗伤丹养，喘口气就得迎下一阵 */
      nr.log = ["论剑间隙，你喘了口气，按住伤口——伤不会自己好。下一阵——" + (idx === 0 ? "「铁掌」裴千钧" : "「无影剑」柳飞烟") + "。"].concat(nr.log).slice(0, 40);
      S.run = nr;
      saveSoon();
      showSummary({
        heading: "论剑 · 第 " + (idx + 1) + " 阵胜",
        title: sumTitle,
        text: c.spec.winText,
        deltas: summaryDeltas(before, nr),
        notes: notes.concat(["阵间不疗伤：气血不会自己回，囊中疗伤丹可以在下一阵出剑前服下。"])
      }, function () {
        startCombat(
          {
            kind: "boss", tier: 6, stakes: "deadly", bossRush: true,
            intro: idx === 0 ? "裴千钧双掌一错，劲风扑面——铁掌无情，只能硬碰硬！他的重掌都先蓄势再发，看清抬掌的那一下。" : "柳飞烟的剑看不见影子。最后一战，定天下第一！",
            winText: idx === 0 ? "铁掌败了。第二阵，胜！" : ""
          },
          "tournament",
          { tourneyIdx: idx + 1 }
        );
      });
      return;
    }
    if (journey) {
      saveSoon();
      showSummary({
        heading: "押镖 · 退敌",
        title: sumTitle,
        text: c.spec.winText,
        deltas: summaryDeltas(before, nr),
        notes: notes.concat(["镖车无恙：当前镖银 " + journey.pay + " 两 · 货物完好 " + journey.cargo + "% · 已走 " + journey.seg + " / " + journey.segs + " 段。"])
      }, function () { advanceJourneyAfterFight(); });
      return;
    }
    saveSoon();
    var destW = destScreen();
    showSummary({
      heading: "胜利 · 结算",
      title: sumTitle,
      text: c.spec.winText,
      deltas: summaryDeltas(before, nr),
      notes: notes
    }, function () { if (c.spec.shortcut) applyShortcutSkip(2); S.screen = destW; render(); });
    return;
  }
  if (res.type === "fled") {
    nr.day += 1;
    if (journey) {
      /* 押镖半路抽身 = 弃镖：第 4 章起的结算险镖在关口弃镖即闯关失败；前三章与非结算镖只赔货主、跌名声，还能再来 */
      if (journey.tierId === "risky" && S.gateEscort && gateMode(nr) === "risky") {
        S.escortJourney = null;
        S.gateEscort = false;
        S.run = nr;
        endRun(nr, "闯关失败", "结算险镖半路弃镖脱身——门槛就是门槛，这一关，没过去。", true);
        return;
      }
      var fineF = Math.min(nr.silver, 60 + Math.floor(rng() * 21));
      nr.silver -= fineF;
      nr.fame = Math.max(0, nr.fame - 5);
      nr.log = ["押镖半路弃镖脱身，镖车丢在了山道上。回镇赔了货主 " + fineF + " 两，名声也跌了——这一趟，人财两伤。"].concat(nr.log).slice(0, 40);
      S.run = nr;
      S.combat = null;
      S.escortJourney = null;
      var wasGateF = S.gateEscort;
      S.gateEscort = false;
      saveSoon();
      showSummary({
        heading: "押镖失败",
        title: sumTitle,
        text: "你虚晃一剑抽身退走，镖车却留在了山道上。回镇之后，镖局按规矩让你赔货主 " + fineF + " 两，江湖上也传你护镖不力——名声 -5。",
        deltas: summaryDeltas(before, nr),
        notes: ["丢镖不计出关趟数。伤只能靠疗伤丹养——客栈睡不好伤。"]
      }, function () { S.screen = wasGateF ? "route" : "main"; render(); });
      return;
    }
    nr.log = [(c.source === "baishan" ? "拜山入门试中途脱身——这一试，算你输了。下章再来投帖。" : "你虚晃一剑抽身退走。")].concat(nr.log).slice(0, 40);
    if (c.source === "baishan") nr.baishanFailedChapter = nr.chapter; /* v10.0：拜山试剑中途脱身也算败了，本章不再试 */
    S.run = nr;
    S.combat = null;
    saveSoon();
    var destF = destScreen();
    showSummary({
      heading: "脱身",
      title: sumTitle,
      text: c.source === "baishan"
        ? "入门一试打到一半，你抽身退走——这一试，算你输了。师兄也不追赶，只说：「回去再练练，下章再来投帖。」"
        : "你虚晃一剑，借势抽身退走——打不过，先走为上。这一阵不分胜负，恩怨与交情，都留到下次见面再算。",
      deltas: summaryDeltas(before, nr),
      notes: notes
    }, function () { S.screen = destF; render(); });
    return;
  }
  /* lose */
  if (journey && c.spec.stakes !== "deadly") {
    /* 押镖败给山贼：被抢、赔货主、跌名声 */
    nr.hp = Math.max(1, Math.round(nr.maxHp * 0.2));
    var lostJ = Math.floor(nr.silver / 2);
    nr.silver -= lostJ;
    var fineJ = Math.min(nr.silver, 60 + Math.floor(rng() * 21));
    nr.silver -= fineJ;
    nr.fame = Math.max(0, nr.fame - 5);
    nr.day += 1;
    nr.log = ["押镖败北：你被打翻在地，劫匪摸走你 " + lostJ + " 两银子，镖车也丢了。回镇之后还赔了货主 " + fineJ + " 两，名声 -5——这一趟，人财两伤。"].concat(nr.log).slice(0, 40);
    S.run = nr;
    S.combat = null;
    S.escortJourney = null;
    var wasGateJ = S.gateEscort;
    S.gateEscort = false;
    saveSoon();
    showSummary({
      heading: "押镖失败",
      title: sumTitle,
      text: "你被打翻在地，劫匪摸走你 " + lostJ + " 两银子，镖车也丢了。回镇之后还得赔货主 " + fineJ + " 两，江湖上都说你护镖不力——名声 -5。",
      deltas: summaryDeltas(before, nr),
      notes: ["丢镖不计出关趟数。伤只能靠疗伤丹养——客栈睡不好伤。"]
    }, function () { S.screen = wasGateJ ? "route" : "main"; render(); });
    return;
  }
  if ((journey || (c.source === "escort" && S.gateEscort)) && gateMode(nr) !== "risky") {
    /* v7.1：前三章押镖败北不直接结束本世——按押镖失败结算（重伤、赔货主、跌名声），养好伤还能再送或改走练剑 */
    nr.hp = Math.max(1, Math.round(nr.maxHp * 0.2));
    var fineE = Math.min(nr.silver, 60 + Math.floor(rng() * 21));
    nr.silver -= fineE;
    nr.fame = Math.max(0, nr.fame - 5);
    nr.day += 1;
    nr.log = ["押镖败北：你被「" + c.enemy.name + "」打翻在地，镖车丢了。回镇赔了货主 " + fineE + " 两，名声 -5——前三章不跟你计较性命，养好伤，还能再送一趟，或改走练剑。"].concat(nr.log).slice(0, 40);
    S.run = nr;
    S.combat = null;
    S.escortJourney = null;
    var wasGateE = S.gateEscort;
    S.gateEscort = false;
    saveSoon();
    showSummary({
      heading: "押镖失败",
      title: sumTitle,
      text: "你被「" + c.enemy.name + "」打翻在地，镖车丢在了山道上。回镇之后赔了货主 " + fineE + " 两，名声 -5。前三章的门槛不取人性命——养好伤，还能再送一趟，或改走练剑达标。",
      deltas: summaryDeltas(before, nr),
      notes: ["丢镖不计出关趟数。伤只能靠疗伤丹养——客栈睡不好伤。"]
    }, function () { S.screen = wasGateE ? "route" : "main"; render(); });
    return;
  }
  if (journey || (c.source === "escort" && S.gateEscort)) {
    /* 第 4 章起：结算险镖半路败北（生死战）= 闯关失败，本世结束 */
    S.escortJourney = null;
    S.gateEscort = false;
    S.run = nr;
    endRun(Object.assign({}, nr, { hp: 0 }), "闯关失败", "押镖半路殁于「" + c.enemy.name + "」之手，镖毁人亡——这一关，没过去。", true);
    return;
  }
  if (c.source === "revenge") {
    /* v7：复仇战败——本世止步华山之前，传承只结算一半 */
    S.run = nr;
    endRun(Object.assign({}, nr, { hp: 0 }), "止步华山", "复仇了结恩怨，却殁于「" + c.enemy.name + "」之手——华山就在眼前，这一世，过不去了。", true);
    return;
  }
  if (c.source === "tournament") {
    nr.hp = Math.max(1, Math.round(nr.maxHp * 0.2));
    nr.day += 1;
    nr.log = ["华山论剑，你败在「" + c.enemy.name + "」手下，被抬下去调息了半日——养好伤，还能再战。"].concat(nr.log).slice(0, 40);
    S.run = nr;
    S.combat = null;
    saveSoon();
    showSummary({
      heading: "论剑落败",
      title: sumTitle,
      text: "华山论剑，你败在「" + c.enemy.name + "」手下，被抬下去调息了半日。天下第一还不是你的——养好伤，还能再战。",
      deltas: summaryDeltas(before, nr),
      notes: notes
    }, function () { S.screen = "main"; render(); });
    return;
  }
  if (c.spec.stakes === "deadly") {
    S.run = nr;
    endRun(Object.assign({}, nr, { hp: 0 }), "战死", "殁于「" + c.enemy.name + "」之手。剑断人亡，江湖从此少了一位剑客。");
    return;
  }
  var destL = destScreen();
  if (c.spec.stakes === "friendly") {
    nr.hp = Math.max(1, Math.round(nr.maxHp * 0.45));
    nr.fame += 2;
    nr.day += 1;
    if (c.source === "baishan") nr.baishanFailedChapter = nr.chapter; /* v10.0：入门试败了，本章不再试，下章再来 */
    nr.log = [(c.source === "baishan"
      ? "拜山入门试败了——" + sectName(c.baishanSect) + "的师兄扶你起来：「回去再练练，下章再来。」（名声 +2）"
      : "切磋落败，你抱拳认输，对方回了一礼：「承让。」（名声 +2）")].concat(nr.log).slice(0, 40);
    S.run = nr;
    S.combat = null;
    saveSoon();
    showSummary({
      heading: "落败 · 结算",
      title: sumTitle,
      text: c.source === "baishan"
        ? "入门一试，你败在了" + sectName(c.baishanSect) + "弟子手下。师兄扶你起来：「回去再练练，下章再来投帖。」——拜山败了不死人，输了下章再试。"
        : "切磋落败，你抱拳认输，对方回了一礼：「承让。」点到为止，没伤和气——倒是你的名号，又被人多念了两遍。",
      deltas: summaryDeltas(before, nr),
      notes: notes
    }, function () { if (c.spec.shortcut) applyShortcutSkip(1); S.screen = destL; render(); });
    return;
  }
  nr.hp = Math.max(1, Math.round(nr.maxHp * 0.2));
  var lost = Math.floor(nr.silver / 2);
  nr.silver -= lost;
  nr.day += 1;
  nr.log = ["你被打翻在地，对方摸走你 " + lost + " 两银子扬长而去。养伤要紧。"].concat(nr.log).slice(0, 40);
  S.run = nr;
  S.combat = null;
  saveSoon();
  showSummary({
    heading: "落败 · 结算",
    title: sumTitle,
    text: "你被打翻在地，对方摸走你 " + lost + " 两银子扬长而去。养伤要紧——记住，伤只能靠疗伤丹养，客栈睡不好。",
    deltas: summaryDeltas(before, nr),
    notes: notes
  }, function () { S.screen = destL; render(); });
}

