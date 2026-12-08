"use strict";
/* ================= 战斗（时机决斗） ================= */
/* v9.0：出剑基础伤害（战斗内与胜算推演共用同一公式，改数值只改这里） */
function playerBaseDmg(run, spec, enemyStyle) {
  var tech = technique(run.equippedTech);
  var weapon = WEAPONS[run.weaponIdx] || WEAPONS[0];
  var counter = counterInfo(tech.style, enemyStyle);
  var b = (6 + run.sword * 0.9) * weapon.dmg * techDmgMult(run) * (1 + run.intent * 0.08) * counter.mult;
  if (run.talentId === "shenli") b *= 1.12;
  if (run.originId === "hunter" && spec && (spec.kind === "bandit" || spec.kind === "guard")) b *= 1.15;
  return b;
}

/* ================= v9.0：遭遇战预览（数值透明化） =================
   敌方战力区间：按当前段位抽样 makeEnemy（真实生成函数）取气血/攻击的 min–max；
   模拟胜算：用与战斗内相同的伤害/暴击/格挡/破防公式做 200 局蒙特卡洛推演，
   假设玩家每次在随机位置点按（中等水平），不计疗伤丹与撤退。
   这是按真实数值算出来的估算，不是拍脑袋的数，但也不是必胜保证——实战仍看玩家的手。 */
function enemyStatRange(spec, run, bossIdx) {
  var minHp = Infinity, maxHp = 0, minAtk = Infinity, maxAtk = 0;
  for (var i = 0; i < 40; i++) {
    var e = makeEnemy(spec.kind, spec.tier || 0, Math.random, bossIdx, spec.enemyName);
    if (spec.enemyStyle) e.style = spec.enemyStyle;
    var atk = Math.round(e.atk * fate.enemyAtkMult * 10) / 10;
    if (e.hp < minHp) minHp = e.hp;
    if (e.hp > maxHp) maxHp = e.hp;
    if (atk < minAtk) minAtk = atk;
    if (atk > maxAtk) maxAtk = atk;
  }
  return { minHp: minHp, maxHp: maxHp, minAtk: minAtk, maxAtk: maxAtk, fixed: minHp === maxHp && minAtk === maxAtk };
}
function estimateCombatOdds(spec, run, bossIdx) {
  var TRIALS = 200;
  var tech = technique(run.equippedTech);
  var weapon = WEAPONS[run.weaponIdx] || WEAPONS[0];
  var critHalfBase = 3.4 + tech.crit + run.intent * 0.7;
  var critHalf = critHalfBase / 2;
  var hitHalf = critHalfBase + 7 + run.body * 0.15;
  var wins = 0;
  for (var t = 0; t < TRIALS; t++) {
    var enemy = makeEnemy(spec.kind, spec.tier || 0, Math.random, bossIdx, spec.enemyName);
    if (spec.enemyStyle) enemy.style = spec.enemyStyle;
    enemy.atk = Math.round(enemy.atk * fate.enemyAtkMult * 10) / 10;
    var counter = counterInfo(tech.style, enemy.style);
    var base = playerBaseDmg(run, spec, enemy.style);
    var pHp = run.hp, eHp = enemy.hp, guard = enemy.guardMax, exposed = false;
    var won = false, alive = true;
    for (var round = 0; round < 80 && alive && !won; round++) {
      /* 玩家出剑：随机位置点按 */
      var critCenter = 28 + Math.random() * 44;
      var p = Math.random() * 100;
      var dd = Math.abs(p - critCenter);
      var mult, gDmg;
      if (exposed) { mult = 2.1; gDmg = 10; exposed = false; }
      else if (dd <= critHalf) { mult = 2.1; gDmg = 10; }
      else if (dd <= hitHalf) { mult = 1; gDmg = 6; }
      else { mult = 0.3; gDmg = 2; }
      var dmg = Math.max(1, Math.round(base * mult * (0.9 + Math.random() * 0.2)));
      eHp -= dmg;
      if (eHp <= 0) { won = true; break; }
      guard -= gDmg;
      if (guard <= 0) { guard = enemy.guardMax; exposed = true; continue; } /* 破防：对方无力还手，下一剑必中 */
      /* 对方还击：玩家随机位置格挡（变位对随机点按无影响，不另算） */
      var rush = !!spec.bossRush && Math.random() < 0.35;
      var bw = 13 + tech.block * 1.6 + run.body * 0.25 + (rush ? 7 : 0);
      var blockStart = 40 + Math.random() * 24;
      var tap = Math.random() * 100;
      var taken = Math.round(enemy.atk * (counter.good === false ? 1.15 : 1) * (rush ? 1.7 : 1));
      if (run.talentId === "tiebu") taken = Math.round(taken * 0.85);
      if (tap >= blockStart && tap <= blockStart + bw) {
        var center = blockStart + bw / 2;
        if (Math.abs(tap - center) <= bw * 0.22) {
          var chip = Math.max(1, Math.round(taken * 0.2));
          var cdmg = Math.max(1, Math.round((6 + run.sword * 0.9) * weapon.dmg * techDmgMult(run) * 0.45 * (rush ? 1.6 : 1)));
          eHp -= cdmg;
          if (rush) guard = Math.max(0, guard - Math.round(enemy.guardMax * 0.2));
          pHp -= chip;
          if (eHp <= 0) { won = true; break; }
          if (pHp <= 0) alive = false;
        } else {
          pHp -= Math.max(1, Math.round(taken * 0.25));
          if (pHp <= 0) alive = false;
        }
      } else {
        pHp -= taken;
        if (pHp <= 0) alive = false;
      }
    }
    if (won) wins++;
  }
  return wins / TRIALS;
}
function combatPreviewText(spec, run, bossIdx) {
  if (!spec || !run) return "";
  var range = enemyStatRange(spec, run, bossIdx);
  var rate = Math.round(estimateCombatOdds(spec, run, bossIdx) * 100 / 5) * 5; /* 估算值，取整到 5%，别装精确 */
  var foe = range.fixed
    ? "敌方气血 " + range.minHp + " · 攻击 " + range.minAtk
    : "敌方气血约 " + range.minHp + "–" + range.maxHp + " · 攻击约 " + range.minAtk + "–" + range.maxAtk;
  return foe + " · 模拟胜算约 " + rate + "%（200 局推演，未计疗伤丹与撤退）";
}

function renderCombat() {
  var run = S.run, ctx = S.combat;
  if (!run || !ctx) { S.screen = "main"; return render(); }
  var enemy = ctx.enemy, spec = ctx.spec;
  var tech = technique(run.equippedTech);
  var weapon = WEAPONS[run.weaponIdx] || WEAPONS[0];
  var tDef = talent(run.talentId);
  var counter = counterInfo(tech.style, enemy.style);
  var pillHealPct = (run.originId === "herbalist" ? 0.5 : 0.35) + (run.talentId === "danxin" ? 0.15 : 0);

  var firstRush = !!spec.bossRush && rng() < 0.35;
  var st = {
    eHp: enemy.hp, pHp: run.hp, pills: run.pills,
    phase: "attack", round: 0, msg: spec.intro,
    critCenter: 30 + rng() * 40, blockStart: 40 + rng() * 24,
    crits: 0, ended: false, defendDone: false, shifted: false,
    defendElapsed: 0, defendNote: "", shiftPlanned: false,
    guard: enemy.guardMax, feedback: null, exposed: false,
    telegraph: firstRush, pendingRush: firstRush, rushTurn: false, defendCount: 0, busy: false, paused: false /* v9.0：暂停中 */
  };
  var critHalfBase = 3.4 + tech.crit + run.intent * 0.7;
  var critHalf = critHalfBase / 2; /* v6.1：金色完美区宽度减半，金不好打了 */
  var hitHalf = critHalfBase + 7 + run.body * 0.15; /* v7：黄色命中框再缩短，反应窗口更小 */
  function blockWidth() { return 13 + tech.block * 1.6 + run.body * 0.25 + ((st.phase === "defend" && st.rushTurn) ? 7 : 0); }

  var stakesLabel = spec.stakes === "deadly" ? "生死战" : spec.stakes === "friendly" ? "切磋" : "恶战";
  var counterCls = counter.good === true ? "background:rgba(91,140,90,.15);color:#3f6b3e" : counter.good === false ? "background:color-mix(in srgb, var(--accent) 10%, transparent);color:var(--accent-ink)" : "background:rgba(0,0,0,.05);color:var(--dim)";
  var counterWord = counter.good === true ? "克制" : counter.good === false ? "被克" : "相持";
  /* v8.5：战斗屏三段式布局——顶部钉死状态区，中部弹性战报，底部钉死操作区；提示改浮层，属性与见闻进抽屉 */
  /* v8.9：有立绘的 Boss 战叠华山擂台底（卡片与战报加米色衬底保可读）；普通战斗保持干净壳 */
  var versusPortrait = (typeof versusPortraitFor === "function") ? versusPortraitFor(spec, ctx.source, { tourneyIdx: ctx.tourneyIdx }) : null;
  var h = '<section class="wrap cb-shell' + (versusPortrait ? " has-bg" : "") + '"><div class="card cb-card">' +
    '<div class="cb-top">' +
    '<div class="cb-name-row">' +
    '<h2 class="font-cal cb-enemy-name">' + esc(enemy.name) + '</h2>' +
    '<span class="cb-badge" style="' + counterCls + '">' + counterWord + '</span>' +
    '<span class="cb-stakes">' + stakesLabel + '</span></div>' +
    '<div id="cb-ehpwrap"><div id="cb-ehp">' + barHtml(Math.max(0, st.eHp), enemy.maxHp, "var(--accent)", "对方气血", Math.max(0, st.eHp) + " / " + enemy.maxHp) + '</div></div>' +
    '<div id="cb-guard" class="cb-guard">' + barHtml(st.guard, enemy.guardMax, "#b08968", "对方架势（打空 → 破防）", st.guard + " / " + enemy.guardMax) + '</div>' +
    '<div id="cb-php-wrap"><div id="cb-php">' + barHtml(Math.max(0, st.pHp), run.maxHp, "#5b8c5a", run.name + "（你）", Math.max(0, st.pHp) + " / " + run.maxHp) + '</div></div>' +
    '<div class="cb-chips">' +
    '<button type="button" id="cb-chip-attr" class="cb-chip">属性详情</button>' +
    '<button type="button" id="cb-chip-log" class="cb-chip">江湖见闻</button>' +
    '</div></div>' +
    '<div id="cb-msg" class="cb-msg" role="log" aria-live="polite"></div>' +
    '<div class="cb-bottom">' +
    '<div class="cb-needle-wrap">' +
    '<div class="cb-prompts">' +
    '<p id="cb-tele" style="display:none;margin:0;border-radius:6px;background:color-mix(in srgb, var(--accent) 15%, transparent);padding:.375rem .5rem;font-size:12px;font-weight:600;line-height:1.6;color:var(--accent-ink)"></p>' +
    '<p id="cb-exposed" style="display:none;margin:.25rem 0 0;border-radius:6px;background:color-mix(in srgb, var(--gold) 20%, transparent);padding:.375rem .5rem;font-size:12px;font-weight:600;line-height:1.6;color:var(--gold)"></p>' +
    '</div>' +
    '<div class="needle-track" aria-hidden="true">' +
    '<div id="cb-rushzone" style="position:absolute;top:0;bottom:0;display:none;background:var(--accent);opacity:.3"></div>' +
    '<div id="cb-zone1" style="position:absolute;top:0;bottom:0"></div>' +
    '<div id="cb-zone2" style="position:absolute;top:0;bottom:0"></div>' +
    '<div id="cb-needle" class="needle"></div>' +
    '<span id="cb-fb" class="fb-chip" style="display:none"></span>' +
    '<span id="cb-dmg" class="dmg-float" style="display:none;position:absolute;top:2px;font-size:16px;font-weight:900"></span></div>' +
    '</div>' +
    '<p id="cb-tip" class="cb-tip"></p>' +
    '<button type="button" id="cb-main" class="big-btn">出 剑</button>' +
    '<div class="cb-subrow">' +
    '<button type="button" id="cb-pill" class="btn-sub">疗伤丹 ×' + st.pills + '</button>' +
    (ctx.source !== "tournament" ? '<button type="button" id="cb-flee" class="btn-sub">撤退（看身法）</button>' : '') +
    '<button type="button" id="cb-pause" class="btn-sub">⏸ 暂停</button>' +
    '</div>' +
    '</div></div>' +
    '<div class="notes-overlay" id="cb-drawer-overlay" style="display:none"></div>' +
    '<aside class="notes-drawer cb-drawer" id="cb-drawer" role="dialog" aria-label="战斗详情" style="display:none">' +
    '<div style="display:flex;align-items:baseline;justify-content:space-between;gap:.5rem">' +
    '<h3 class="font-cal" id="cb-drawer-title" style="margin:0;font-size:22px">属性详情</h3>' +
    '<button type="button" id="cb-drawer-close" class="btn-ghost" style="width:auto;min-height:2.25rem;padding:0 .8rem;font-size:13px">关闭</button></div>' +
    '<div id="cb-drawer-body" style="margin-top:.5rem"></div>' +
    '</aside>' +
    /* v9.0：暂停菜单——针停住，继续/复制反馈报告；没有后端，不假装能直发 */
    '<div id="cb-pause-overlay" class="cb-pause-overlay" style="display:none" role="dialog" aria-label="暂停菜单">' +
    '<div class="card cb-pause-card">' +
    '<h3 class="font-cal" style="margin:0;font-size:24px">暂停</h3>' +
    '<p id="cb-pause-state" style="margin:.5rem 0 0;font-size:13px;line-height:1.7;color:var(--dim)"></p>' +
    '<p style="margin:.5rem 0 0;font-size:13px;line-height:1.7">没有后端，反馈不会直接发出去。点「复制反馈报告」，会把一份预填报告（版本号、当前屏、关键状态）复制到剪贴板，你再粘贴发给作者。</p>' +
    '<textarea id="cb-report" readonly rows="9" style="margin-top:.5rem;width:100%;border:1px solid var(--border);border-radius:6px;background:var(--surface-2);padding:.5rem;font-size:12px;line-height:1.6;color:var(--text);font-family:inherit;resize:vertical"></textarea>' +
    '<button type="button" id="cb-copy-report" class="btn-accent" style="margin-top:.5rem;min-height:3rem;font-size:16px;font-weight:600">复制反馈报告</button>' +
    '<p id="cb-copy-msg" style="margin:.375rem 0 0;text-align:center;font-size:12px;color:var(--dim)" role="status"></p>' +
    '<button type="button" id="cb-resume" class="btn-ghost" style="margin-top:.5rem;min-height:3rem;font-size:16px;font-weight:600">继续战斗</button>' +
    '</div></div>' +
    '</section>';
  app.innerHTML = h;

  var needleEl = document.getElementById("cb-needle");
  var zone1 = document.getElementById("cb-zone1");
  var zone2 = document.getElementById("cb-zone2");
  var rushZone = document.getElementById("cb-rushzone");
  var msgEl = document.getElementById("cb-msg");
  var tipEl = document.getElementById("cb-tip");
  var teleEl = document.getElementById("cb-tele");
  var exposedEl = document.getElementById("cb-exposed");
  var fbEl = document.getElementById("cb-fb");
  var dmgEl = document.getElementById("cb-dmg");
  var mainBtn = document.getElementById("cb-main");
  var pillBtn = document.getElementById("cb-pill");
  var fleeBtn = document.getElementById("cb-flee");

  /* v8.5：战斗抽屉——属性详情 / 江湖见闻（复用 .notes-drawer，底部弹出，70dvh 内自己滚动） */
  var drawerOv = document.getElementById("cb-drawer-overlay");
  var drawerEl = document.getElementById("cb-drawer");
  var drawerTitle = document.getElementById("cb-drawer-title");
  var drawerBody = document.getElementById("cb-drawer-body");
  function attrHtml() {
    var s = '<p style="margin:0;font-size:13px;line-height:1.8">' + esc(counter.label) + '</p>' +
      '<ul style="margin:.5rem 0 0;padding:0;list-style:none;font-size:14px;line-height:1.9">' +
      '<li>主修《' + esc(tech.name) + '》· ' + techDmgMult(run).toFixed(2) + ' 倍伤害</li>' +
      '<li>佩' + esc(weapon.name) + '（伤害 ×' + weapon.dmg + '）· 出剑基础 ×' + (weapon.dmg * techDmgMult(run) * (1 + run.intent * 0.08)).toFixed(2) + '（剑×法×意，克制另算）</li>' +
      '<li>剑意「' + esc(INTENT_NAMES[run.intent] || "") + '」</li>' +
      (tDef ? '<li>天赋「' + esc(tDef.name) + '」</li>' : '') +
      '<li>疗伤丹 ×' + st.pills + '（回血 ' + Math.round(pillHealPct * 100) + '%）</li>' +
      '<li>气血 ' + Math.max(0, st.pHp) + ' / ' + run.maxHp + ' · 对方架势 ' + Math.max(0, st.guard) + ' / ' + enemy.guardMax + '</li>' +
      '</ul>';
    return s;
  }
  function logHtml() {
    var rows = run.log.slice(0, 10).map(function (line, i) {
      return '<li style="margin-bottom:.5rem;font-size:14px;line-height:1.6;color:' + (i === 0 ? "var(--text)" : "var(--dim)") + '">' + esc(line) + '</li>';
    }).join("");
    return '<ul style="margin:0;padding:0;list-style:none">' + rows + '</ul>';
  }
  function openDrawer(kind) {
    drawerTitle.textContent = kind === "log" ? "江湖见闻" : "属性详情";
    drawerBody.innerHTML = kind === "log" ? logHtml() : attrHtml();
    drawerOv.style.display = "";
    drawerEl.style.display = "";
  }
  function closeDrawer() {
    drawerOv.style.display = "none";
    drawerEl.style.display = "none";
  }
  document.getElementById("cb-chip-attr").addEventListener("click", function () { openDrawer("attr"); });
  document.getElementById("cb-chip-log").addEventListener("click", function () { openDrawer("log"); });
  document.getElementById("cb-drawer-close").addEventListener("click", closeDrawer);
  drawerOv.addEventListener("click", closeDrawer);

  var needle = null;
  var lastPos = 0;
  function stopNeedle() { if (needle) { needle.stop(); needle = null; } }

  function paintBars() {
    document.getElementById("cb-ehp").innerHTML = barHtml(Math.max(0, st.eHp), enemy.maxHp, "var(--accent)", "对方气血", Math.max(0, st.eHp) + " / " + enemy.maxHp);
    document.getElementById("cb-guard").innerHTML = barHtml(Math.max(0, st.guard), enemy.guardMax, "#b08968", "对方架势（打空 → 破防）", Math.max(0, st.guard) + " / " + enemy.guardMax);
    document.getElementById("cb-php").innerHTML = barHtml(Math.max(0, st.pHp), run.maxHp, "#5b8c5a", run.name + "（你）", Math.max(0, st.pHp) + " / " + run.maxHp);
    pillBtn.textContent = "疗伤丹 ×" + st.pills + "（回血 " + Math.round(pillHealPct * 100) + "%）";
  }
  function paintZones() {
    if (st.phase === "attack") {
      rushZone.style.display = "none";
      zone1.style.display = ""; zone2.style.display = "";
      zone1.style.left = (st.critCenter - hitHalf) + "%"; zone1.style.width = (hitHalf * 2) + "%";
      zone1.style.background = "var(--gold)"; zone1.style.opacity = ".25";
      zone2.style.left = (st.critCenter - critHalf) + "%"; zone2.style.width = (critHalf * 2) + "%";
      zone2.style.background = "var(--gold-bright)"; zone2.style.opacity = ".8";
      tipEl.textContent = "红针扫过金色「破绽」时出剑——出剑后针会定住，先看清中没中";
      mainBtn.textContent = "出 剑";
      mainBtn.setAttribute("aria-label", "出剑");
    } else {
      var bw = blockWidth();
      if (st.rushTurn) {
        rushZone.style.display = "";
        rushZone.style.left = Math.max(0, st.blockStart - 8) + "%"; rushZone.style.width = (bw + 16) + "%";
      } else rushZone.style.display = "none";
      zone1.style.display = ""; zone2.style.display = "none";
      zone1.style.left = st.blockStart + "%"; zone1.style.width = bw + "%";
      zone1.style.background = "#7fb069"; zone1.style.opacity = ".7";
      tipEl.textContent = st.rushTurn ? "重击来了！红针左右往返走，进入绿色区域时格挡（红区是这一刀的落点）——左右两边都算数，没有完美格挡，挡住也要吃伤" : "红针左右往返走，进入绿色区域时格挡：左右两边都算数——绿区减伤、正中核心吃 20% 伤害换反击，没有完美格挡";
      mainBtn.textContent = "格 挡";
      mainBtn.setAttribute("aria-label", "格挡");
    }
    if (st.telegraph && st.phase === "attack") {
      teleEl.style.display = "";
      teleEl.textContent = "⚠ " + enemy.name + "正在蓄力——下一招是重击：伤害大增，但格挡区会变宽，挡住核心能借力重创他的架势（仍要吃下 20% 伤害）。";
    } else if (st.phase === "defend" && st.defendNote) {
      /* v7.2：格挡区变位后持续显示新位置方向，直到这一招挡完 */
      teleEl.style.display = "";
      teleEl.textContent = st.defendNote;
    } else if (st.phase === "defend" && enemy.style === "诡" && st.shiftPlanned && !st.shifted) {
      /* v7.2：变位提前预警——还没变之前就说清楚会变、往哪看、什么时候挡 */
      teleEl.style.display = "";
      teleEl.textContent = "⚠ 预警：" + enemy.name + "剑路诡谲——这一招的格挡区会在红针过半时变位一次！先别急着挡：变位后上方会标明新位置在针的左边还是右边，红针会左右往返走，等它走到新绿区再挡，左右都能防住。";
    } else teleEl.style.display = "none";
    if (st.exposed) {
      exposedEl.style.display = "";
      exposedEl.textContent = "✦ 破防之机：" + enemy.name + "门户大开，下一剑必中破绽！";
    } else exposedEl.style.display = "none";
    pillBtn.disabled = st.pills <= 0 || st.phase !== "attack" || st.pHp >= run.maxHp || st.busy || st.ended || st.paused;
    pillBtn.style.opacity = pillBtn.disabled ? ".4" : "1";
    if (fleeBtn) {
      fleeBtn.disabled = st.phase !== "attack" || st.paused;
      fleeBtn.style.opacity = fleeBtn.disabled ? ".4" : "1";
    }
  }
  function paintAll() { paintBars(); paintZones(); }
  /* v9.4：战报改追加式日志——每条带回合标记，框内滚动；只有已在底部附近时才自动跟随，
     用户手动往上翻看旧记录时不抢滚动条；上限 60 条防无限增长。 */
  var MSG_MAX = 60;
  function setMsg(t) {
    st.msg = t;
    var nearBottom = (msgEl.scrollHeight - msgEl.scrollTop - msgEl.clientHeight) <= 48;
    var line = document.createElement("p");
    line.className = "cb-msg-line slash-in";
    var tag = document.createElement("span");
    tag.className = "cb-msg-round";
    tag.textContent = "第" + (st.round + 1) + "回合";
    line.appendChild(tag);
    line.appendChild(document.createTextNode(t));
    msgEl.appendChild(line);
    while (msgEl.children.length > MSG_MAX) msgEl.removeChild(msgEl.firstChild);
    if (nearBottom) msgEl.scrollTop = msgEl.scrollHeight;
  }
  function flashEnemy() {
    var w = document.getElementById("cb-ehpwrap");
    w.classList.remove("hit-flash"); void w.offsetWidth; w.classList.add("hit-flash");
    setTimeout(function () { w.classList.remove("hit-flash"); }, 320);
  }
  function flashPlayer() {
    var w = document.getElementById("cb-php");
    w.classList.remove("block-flash"); void w.offsetWidth; w.classList.add("block-flash");
    setTimeout(function () { w.classList.remove("block-flash"); }, 320);
  }
  function shakePlayer() {
    var w = document.getElementById("cb-php-wrap");
    w.classList.remove("hit-shake"); void w.offsetWidth; w.classList.add("hit-shake");
  }
  function showFeedback(kind, text, target, dmg) {
    st.feedback = { kind: kind, text: text, target: target, dmg: dmg };
    fbEl.className = "fb-chip fb-" + kind;
    void fbEl.offsetWidth;
    fbEl.className = "fb-chip fb-pop fb-" + kind;
    fbEl.textContent = text;
    fbEl.style.display = "";
    if (dmg !== undefined && dmg !== null) {
      dmgEl.textContent = "-" + dmg;
      dmgEl.style.display = "";
      if (target === "enemy") { dmgEl.style.right = ".5rem"; dmgEl.style.left = "auto"; dmgEl.style.color = "var(--gold-bright)"; }
      else { dmgEl.style.left = ".5rem"; dmgEl.style.right = "auto"; dmgEl.style.color = "var(--accent)"; }
      dmgEl.classList.remove("dmg-float"); void dmgEl.offsetWidth; dmgEl.classList.add("dmg-float");
    } else dmgEl.style.display = "none";
  }
  function hideFeedback() {
    st.feedback = null;
    fbEl.style.display = "none";
    dmgEl.style.display = "none";
  }
  function needleSpeed() {
    return st.phase === "attack"
      ? (run.equippedTech === "kuangfeng" ? 0.215 : 0.172) * (run.talentId === "jifeng" ? 0.85 : 1)
      : 100 / (enemy.speed * (st.rushTurn ? 1.18 : 1));
  }
  /* v9.0：针的每帧回调抽成独立函数——暂停续打时复用同一回调，不另起一套 */
  function onNeedleFrame(p, dt) {
    lastPos = p;
    needleEl.style.left = "calc(" + p + "% - 1px)";
    if (st.phase === "defend" && !st.feedback && !st.busy) {
      st.defendElapsed += dt;
      if (enemy.style === "诡" && st.shiftPlanned && p > 45 && !st.shifted && !st.defendDone && !st.ended) {
        st.shifted = true;
        st.blockStart = 28 + rng() * 42;
        st.guard = Math.max(0, st.guard - Math.round(enemy.guardMax * 0.3));
        /* 变位后重新给满反应时间，并标明新位置在针的哪一侧、等针往哪走 */
        st.defendElapsed = 0;
        var newCenter = st.blockStart + blockWidth() / 2;
        var side = newCenter < p ? "左" : "右";
        st.defendNote = "⚠ 格挡区已变位——新位置在红针的" + side + "侧。别慌：红针会左右往返走，等它走到新绿区再点格挡，" + side + "边一样防得住。这一招的反应时间已重新给满。";
        setMsg("对方剑路诡谲——格挡区变位了！新位置在针的" + side + "侧（上方有预警）。他强行变位，架势已乱（架势 -30%）；针会往返走回来，看清再挡！");
        paintAll();
      }
      /* 防御时限：针往返足够多趟还没挡，才算没来得及（变位后从变位时刻重新计时） */
      var defendWindow = enemy.speed * (st.rushTurn ? 2.8 : 2.5);
      if (st.defendElapsed > defendWindow) resolveDefend(null);
    }
  }
  function startNeedle() {
    stopNeedle();
    if (st.ended || st.busy || st.feedback || st.paused) return; /* v9.0：暂停中不启动——续打由 closePause 负责 */
    /* v7.2：防御针改左右往返（pingpong）——以前是单向扫过，格挡区一旦变位到针身后
       就再也够不着，只能往右追、往左防不住。现在针左右都走，绿区在哪边都能等到。 */
    needle = trackAnim(makeNeedle(needleSpeed(), "pingpong"));
    if (st.phase === "defend") st.defendElapsed = 0;
    needle.start(onNeedleFrame);
  }
  function finish(type, text) {
    if (st.ended) return;
    st.ended = true;
    stopNeedle();
    hideFeedback();
    if (type === "win") SFX.win(); else if (type === "lose") SFX.lose(); else if (type === "fled") SFX.fled(); /* v8.7：战斗收尾音效 */
    setMsg(text);
    var hp = Math.max(0, st.pHp), pl = st.pills, cr = st.crits;
    setTimeout(function () { handleCombatEnd({ type: type, hp: hp, pills: pl, crits: cr }); }, 800);
  }
  function nextRound(prefix) {
    var rushNext = !!spec.bossRush && rng() < 0.35;
    st.pendingRush = rushNext;
    st.telegraph = rushNext;
    st.round += 1;
    st.critCenter = 28 + rng() * 44;
    st.blockStart = 40 + rng() * 24;
    st.defendDone = false;
    st.shifted = false;
    st.defendNote = "";
    st.phase = "attack";
    setMsg(prefix + (rushNext ? enemy.name + "沉腰蓄力——下一招是蓄力重击！伤害大增，但格挡区会变宽，挡住核心能重创他的架势。" : "轮到你出剑——盯住破绽！"));
    paintAll();
    startNeedle();
  }
  function beginDefend() {
    st.shiftPlanned = enemy.style === "诡" && rng() < 0.6;
    st.defendDone = false;
    st.shifted = false;
    st.defendNote = "";
    st.defendElapsed = 0; /* v9.0：进防御就从 0 计时——暂停期间 beginDefend 在后台跑完也不留旧值 */
    st.rushTurn = st.pendingRush;
    st.pendingRush = false;
    st.defendCount += 1;
    st.phase = "defend";
    paintAll();
    startNeedle();
  }
  function baseDmg() { return playerBaseDmg(run, spec, enemy.style); }
  function strike() {
    if (st.phase !== "attack" || st.ended || st.busy || st.paused) return;
    st.busy = true;
    var p = lastPos;
    stopNeedle();
    hideFeedback();
    var d = Math.abs(p - st.critCenter);
    var cHalf = critHalf;
    var hHalf = hitHalf;
    var mult = 0.3;
    var label = "偏出";
    var kind = "miss";
    var fullLabel = "剑锋偏出，只擦破了对方衣衫。";
    if (st.exposed) {
      mult = 2.1; kind = "crit"; label = "破防一击！";
      fullLabel = "破防之机——这一剑直入空门！";
      st.crits += 1;
      st.exposed = false;
    } else if (d <= cHalf) {
      mult = 2.1; kind = "crit"; label = "完美命中！";
      fullLabel = "破绽！这一剑又快又毒！";
      st.crits += 1;
    } else if (d <= hHalf) {
      mult = 1; kind = "hit"; label = "命中";
      fullLabel = "命中！剑锋入肉三分。";
    }
    var dmg = Math.max(1, Math.round(baseDmg() * mult * (0.9 + rng() * 0.2)));
    st.eHp -= dmg;
    flashEnemy();
    var guardDmg = kind === "crit" ? 10 : kind === "hit" ? 6 : 2; /* v6.1：架势只按命中质量一点点磨——金色命中只给伤害加成，不再一下打崩架势 */
    var newGuard = st.guard - guardDmg;
    paintAll();
    showFeedback(kind, label, "enemy", dmg);
    if (kind === "crit") SFX.crit(); else if (kind === "hit") SFX.hit(); else SFX.miss(); /* v8.7：出剑音效按命中质量 */
    setTimeout(function () {
      st.busy = false;
      hideFeedback();
      if (st.ended) return;
      if (st.eHp <= 0) { finish("win", fullLabel + "（-" + dmg + "）" + enemy.name + " 轰然倒地。"); return; }
      if (newGuard <= 0) {
        st.guard = enemy.guardMax;
        st.exposed = true;
        paintAll();
        showFeedback("guardbreak", "破防！", "enemy", null);
        SFX.guardBreak(); /* v8.7：破防音效 */
        setMsg(fullLabel + "（-" + dmg + "）——" + enemy.name + "的架势被打崩了！破防之机：下一剑必中破绽，他也无力还手。");
        st.round += 1;
        st.critCenter = 28 + rng() * 44;
        paintZones();
        return;
      }
      st.guard = newGuard;
      paintBars();
      setMsg(fullLabel + "（-" + dmg + "）对方杀气暴涨，挺招扑来——准备格挡！");
      beginDefend();
    }, 560);
  }
  function resolveDefend(tapPos) {
    if (st.phase !== "defend" || st.defendDone || st.ended || st.busy || st.paused) return;
    st.defendDone = true;
    st.busy = true;
    stopNeedle();
    hideFeedback();
    var isRush = st.rushTurn;
    var taken = Math.round(enemy.atk * (counter.good === false ? 1.15 : 1) * (isRush ? 1.7 : 1));
    if (run.talentId === "tiebu") taken = Math.round(taken * 0.85);
    var bw = blockWidth();
    if (tapPos !== null && tapPos >= st.blockStart && tapPos <= st.blockStart + bw) {
      var center = st.blockStart + bw / 2;
      if (Math.abs(tapPos - center) <= bw * 0.22) {
        /* v7：再无完美格挡——挡住核心也要吃下 20% 伤害，才能换这次反击 */
        var chip = Math.max(1, Math.round(taken * 0.2));
        var cdmg = Math.max(1, Math.round((6 + run.sword * 0.9) * weapon.dmg * techDmgMult(run) * 0.45 * (isRush ? 1.6 : 1)));
        st.eHp -= cdmg;
        st.pHp -= chip;
        flashEnemy();
        shakePlayer();
        if (isRush) st.guard = Math.max(0, st.guard - Math.round(enemy.guardMax * 0.2));
        paintAll();
        showFeedback("perfect", isRush ? "格挡核心·借力打力！" : "格挡核心！", "enemy", cdmg);
        SFX.blockCore(); /* v8.7：格挡核心音效 */
        setTimeout(function () {
          st.busy = false;
          hideFeedback();
          if (st.ended) return;
          if (st.pHp <= 0) { finish("lose", "你挡住了核心，反手回敬一剑（-" + cdmg + "）——可这一刀的两成余劲（-" + chip + "）终究震断了你的气息，眼前一黑，倒了下去。"); return; }
          if (st.eHp <= 0) { finish("win", "格挡核心！你硬吃下两成余劲（-" + chip + "），反手一剑回敬（-" + cdmg + "），" + enemy.name + " 栽倒在地。"); return; }
          nextRound("格挡核心！硬吃两成余劲（-" + chip + "），反手一剑回敬（-" + cdmg + "）。");
        }, 560);
        return;
      }
      taken = Math.max(1, Math.round(taken * 0.25));
      var labelB = "格挡成功，只受了点轻伤（-" + taken + "）。";
      showFeedback("block", "格挡", "player", taken);
      SFX.block(); /* v8.7：格挡音效 */
      applyPlayerHit(taken, labelB);
      return;
    }
    var label;
    if (tapPos === null) {
      /* v7.2：这一招若已变过位，超时没挡住不再加罚——变位本身就是对方的 trick，不双重惩罚 */
      if (!st.shifted) taken = Math.round(taken * 1.15);
      label = isRush ? "蓄力重击及体，你没来得及格挡（-" + taken + "）！" : "杀气及体，你没来得及格挡（-" + taken + "）！";
      showFeedback("hurt", "未挡住！", "player", taken);
      SFX.hurt(); /* v8.7：没挡住音效 */
    } else {
      /* v7.2：针左右往返，早晚文案按针与绿区的相对位置说清，不再误导成只能往右 */
      label = tapPos < st.blockStart ? "针还没走到绿区就挡了——早了一步（-" + taken + "）。等针走进绿区再挡。" : "针已经走过绿区才挡——迟了一步（-" + taken + "）。针会往返走回来，下趟看准再挡。";
      showFeedback("hurt", tapPos < st.blockStart ? "太早了" : "太迟了", "player", taken);
      SFX.hurt(); /* v8.7：挡早/挡迟音效 */
    }
    applyPlayerHit(taken, label);
  }
  function applyPlayerHit(taken, label) {
    st.pHp -= taken;
    shakePlayer();
    flashPlayer();
    paintBars();
    setTimeout(function () {
      st.busy = false;
      hideFeedback();
      if (st.ended) return;
      if (st.pHp <= 0) { finish("lose", label + "你眼前一黑，倒了下去。"); return; }
      nextRound(label);
    }, 560);
  }

  mainBtn.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    if (st.phase === "attack") strike();
    else resolveDefend(lastPos);
  });
  pillBtn.addEventListener("click", function () {
    if (st.phase !== "attack" || st.pills <= 0 || st.pHp >= run.maxHp || st.ended || st.busy || st.paused) return;
    hideFeedback();
    var heal = Math.min(Math.round(run.maxHp * pillHealPct), run.maxHp - st.pHp);
    st.pHp = Math.min(run.maxHp, st.pHp + heal);
    st.pills -= 1;
    paintBars();
    setMsg("你服下疗伤丹，气血回升（+" + heal + "）。对方趁机逼近——格挡！");
    SFX.heal(); /* v8.7：服丹回血音效 */
    beginDefend();
  });
  if (fleeBtn) fleeBtn.addEventListener("click", function () {
    if (st.phase !== "attack" || st.ended || st.busy || st.paused) return;
    var fleeChance = 0.45 + run.body * 0.02 + (run.originId === "street" ? 0.25 : 0) + (run.talentId === "qingshen" ? 0.2 : 0);
    if (rng() < fleeChance) { finish("fled", "你虚晃一剑，抽身退走。"); return; }
    hideFeedback();
    var taken = Math.round(enemy.atk * (counter.good === false ? 1.15 : 1));
    st.pHp -= taken;
    shakePlayer();
    flashPlayer();
    paintBars();
    if (st.pHp <= 0) { finish("lose", "没能跑掉，还挨了致命一击（-" + taken + "）。"); return; }
    SFX.hurt(); /* v8.7：撤退失败挨打音效（致命则由 finish 响败音，不重复） */
    setMsg("没跑掉，还挨了一记（-" + taken + "）！对方再度扑来——格挡！");
    beginDefend();
  });

  /* ================= v9.0：暂停菜单 + 复制反馈报告 =================
     暂停只停针：stopNeedle 停住动画，startNeedle 在暂停中直接返回（560ms 延时里
     的 beginDefend/nextRound 也一样），所以暂停期间流程不会偷跑；续打时用保存的
     针位置/方向/防御已耗时间原样恢复。反馈没有后端：只复制预填报告，不直发；
     复制失败给提示，报告文本框可手动长按复制。 */
  var pauseOverlay = document.getElementById("cb-pause-overlay");
  var pauseSaved = null;
  function feedbackReportText() {
    return [
      "【江湖剑客】反馈报告（复制版，未直接发送）",
      "版本：" + GAME_VERSION,
      "当前屏：战斗（" + (st.phase === "attack" ? "出剑" : "格挡") + " · 第 " + (st.round + 1) + " 回合）",
      "对手：" + enemy.name + "（" + stakesLabel + "）· 气血 " + Math.max(0, st.eHp) + " / " + enemy.maxHp + " · 架势 " + Math.max(0, st.guard) + " / " + enemy.guardMax,
      "我方：" + run.name + " · 气血 " + Math.max(0, st.pHp) + " / " + run.maxHp + " · 疗伤丹 ×" + st.pills,
      "角色：第 " + run.day + " 日 · 第 " + ((run.chapter || 0) + 1) + " 章「" + ((CHAPTERS[run.chapter || 0] || {}).name || "") + "」· 名声 " + run.fame + " · 银两 " + run.silver + " 两 · 剑术 " + run.sword + " · 主修《" + tech.name + "》",
      "今日天命：" + fate.name,
      "（请把这份报告粘贴给作者，并补充你遇到的问题）"
    ].join("\n");
  }
  function openPause() {
    if (st.ended || st.paused) return;
    stopNeedle();
    pauseSaved = { pos: lastPos, dir: needle ? needle.dir : 1, defendElapsed: st.defendElapsed, phase: st.phase };
    st.paused = true;
    document.getElementById("cb-pause-state").textContent = "对手「" + enemy.name + "」（" + stakesLabel + "）· 第 " + (st.round + 1) + " 回合 · " + (st.phase === "attack" ? "轮到你出剑" : "对方出招，等你格挡") + "——针已停住，回来继续打。";
    document.getElementById("cb-report").value = feedbackReportText();
    document.getElementById("cb-copy-msg").textContent = "";
    document.getElementById("cb-copy-report").textContent = "复制反馈报告";
    pauseOverlay.style.display = "";
    mainBtn.disabled = true; /* v9.0：暂停时出剑/格挡也灰掉，只留菜单里的按钮 */
    paintAll();
  }
  function closePause() {
    if (!st.paused) return;
    pauseOverlay.style.display = "none";
    st.paused = false;
    var saved = pauseSaved || { pos: lastPos, dir: 1, defendElapsed: 0, phase: st.phase };
    pauseSaved = null;
    needle = trackAnim(makeNeedle(needleSpeed(), "pingpong"));
    needle.pos = saved.pos;
    needle.dir = saved.dir;
    needle.start(onNeedleFrame);
    if (st.phase === "defend") st.defendElapsed = (saved.phase === "defend") ? saved.defendElapsed : 0; /* 暂停期间阶段没变才恢复已耗时间；阶段变了（后台切到防御）就从 0 计，不扣玩家时间 */
    mainBtn.disabled = false;
    paintAll();
  }
  document.getElementById("cb-pause").addEventListener("click", openPause);
  document.getElementById("cb-resume").addEventListener("click", closePause);
  document.getElementById("cb-copy-report").addEventListener("click", function () {
    var reportEl = document.getElementById("cb-report");
    var msgEl = document.getElementById("cb-copy-msg");
    var btnEl = document.getElementById("cb-copy-report");
    var text = reportEl.value;
    function done(ok) {
      if (ok) {
        msgEl.textContent = "已复制 ✓ 去粘贴给作者吧。";
        btnEl.textContent = "已复制 ✓";
      } else {
        msgEl.textContent = "复制失败——请长按选中上方文本，手动复制。";
        btnEl.textContent = "复制失败，手动复制上方文本";
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () {
        reportEl.select();
        try { done(document.execCommand("copy")); } catch (e) { done(false); }
      });
    } else {
      reportEl.select();
      try { done(document.execCommand("copy")); } catch (e) { done(false); }
    }
  });

  setMsg(spec.intro); /* v9.4：开场白是日志第一条 */
  paintAll();
  startNeedle();
}

