"use strict";
/* ================= 渲染 ================= */
function render() {
  stopAnims();
  /* v6：本章限时耗尽还没过关 → 闯关失败，本世结束，传承只结算一半 */
  if ((S.screen === "main" || S.screen === "route") && S.run && !S.run.roadDone && chapterDaysLeft(S.run) <= 0) {
    var cr = S.run;
    endRun(cr, "闯关失败", "第 " + ((cr.chapter || 0) + 1) + " 章「" + ((CHAPTERS[cr.chapter || 0] || {}).name || "") + "」限时已尽，路还没走完——这一关，没过去。", true);
    return;
  }
  if (!S.keepScroll) window.scrollTo(0, 0);
  S.keepScroll = false;
  if (S.screen === "start") return renderStart();
  if (S.screen === "create") return renderCreate();
  if (S.screen === "main") return renderMain();
  if (S.screen === "route") return renderRoute();
  if (S.screen === "train") return renderTrain();
  if (S.screen === "escort") return renderEscort();
  if (S.screen === "combat") return renderCombat();
  if (S.screen === "versus") return renderVersus(); /* v8.9：对阵闪屏 */
  if (S.screen === "event") return renderEvent();
  if (S.screen === "baishan") return renderBaishan(); /* v10.0：投帖拜山 */
  if (S.screen === "summary") return renderSummary();
  if (S.screen === "revenge") return renderRevenge();
  if (S.screen === "epilogue") return renderEpilogue();
  if (S.screen === "end") return renderEnd();
}

/* ================= v7：战后结算卡 =================
   战斗 / 押镖结束后先弹一张正经结算卡（结果文案＋银两 / 名声 / 气血变化），
   点「继续」才走原本的跳转，不再只剩日志一行。 */
function showSummary(sum, next) {
  S.summary = sum;
  S.summaryNext = next || null;
  S.screen = "summary";
  saveSoon();
  render();
}
function renderSummary() {
  var sum = S.summary;
  if (!sum) { S.screen = S.run ? "main" : "start"; return render(); }
  var h = '<section class="wrap" style="padding-top:1rem">' +
    '<div class="card slash-in" style="border-color:var(--gold)" role="status">' +
    '<p style="margin:0"><span style="display:inline-block;border-radius:3px;background:var(--accent);color:#fff;padding:2px 10px;font-size:13px;font-weight:700;letter-spacing:.1em">' + esc(sum.heading || "结算") + '</span>' +
    (sum.title ? '<span class="font-cal" style="margin-left:.5rem;font-size:22px">' + esc(sum.title) + '</span>' : '') + '</p>' +
    '<p style="margin:.75rem 0 0;font-size:15px;line-height:1.8">' + esc(sum.text || "") + '</p>';
  if (sum.deltas && sum.deltas.length > 0) {
    h += '<div style="margin-top:.75rem;display:flex;flex-wrap:wrap;gap:.375rem">';
    sum.deltas.forEach(function (d) {
      h += '<span style="border:1px solid var(--border);border-radius:999px;background:var(--surface-2);padding:2px .6rem;font-size:13px">' + esc(d) + '</span>';
    });
    h += '</div>';
  }
  if (sum.notes && sum.notes.length > 0) {
    h += '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.25rem">';
    sum.notes.forEach(function (n) {
      h += '<p style="margin:0;font-size:13px;line-height:1.6;color:var(--dim)">' + esc(n) + '</p>';
    });
    h += '</div>';
  }
  h += '<button type="button" id="sum-continue" class="btn-accent" style="margin-top:1rem;min-height:3.25rem;font-size:16px;font-weight:600">继续</button>' +
    '</div></section>';
  app.innerHTML = h;
  document.getElementById("sum-continue").addEventListener("click", function () {
    var nx = S.summaryNext;
    S.summary = null;
    S.summaryNext = null;
    if (nx) { nx(); return; }
    S.screen = S.run ? "main" : "start";
    render();
  });
}
/* 结算卡用的变化 chips：银两 / 名声差值 + 当前气血 */
function summaryDeltas(before, after) {
  var d = [];
  var sgn = function (n) { return n > 0 ? "+" + n : "" + n; };
  if (after.silver !== before.silver) d.push("银两 " + sgn(after.silver - before.silver));
  if (after.fame !== before.fame) d.push("名声 " + sgn(after.fame - before.fame));
  d.push("气血 " + Math.max(0, after.hp) + " / " + after.maxHp);
  return d;
}

function legacyPanelHtml() {
  var meta = S.meta;
  var rows = UPGRADES.map(function (u) {
    var lvl = meta.upgrades[u.id] || 0;
    var cost = u.costs[lvl];
    var btn = cost === undefined
      ? '<span style="font-size:12px;color:var(--dim)">已圆满</span>'
      : '<button type="button" data-buy="' + u.id + '"' + (meta.legacy < cost ? " disabled" : "") + ' style="min-height:2.5rem;flex-shrink:0;border:none;border-radius:6px;background:var(--accent);color:#fff;padding:0 .75rem;font-size:14px' + (meta.legacy < cost ? ";opacity:.4" : "") + '">' + cost + ' 点</button>';
    return '<div style="display:flex;align-items:center;gap:.75rem;border:1px solid var(--border);border-radius:6px;background:var(--surface-2);padding:.75rem">' +
      '<div style="flex:1;min-width:0"><p style="margin:0;font-size:14px;font-weight:600">' + u.name + ' <span style="margin-left:.25rem;font-size:12px;font-weight:400;color:var(--gold)">' + dots(lvl, u.costs.length) + '</span></p>' +
      '<p style="margin:0;font-size:12px;color:var(--dim)">' + u.desc + '</p></div>' + btn + '</div>';
  }).join("");
  return '<div class="card"><div style="display:flex;align-items:baseline;justify-content:space-between">' +
    '<h3 class="font-cal" style="margin:0;font-size:24px">传承阁</h3>' +
    '<span style="font-size:14px;color:var(--gold)">传承点 <b>' + meta.legacy + '</b></span></div>' +
    '<p style="margin:.25rem 0 0;font-size:12px;line-height:1.6;color:var(--dim)">每一世结束（战死、归隐或登顶）都会留下传承点。在这里换成永久传承，下一世起步更高。已历 ' + meta.lives + ' 世。</p>' +
    '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.5rem">' + rows + '</div></div>';
}
function bindLegacyPanel() {
  app.querySelectorAll("[data-buy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-buy");
      var def = UPGRADES.find(function (u) { return u.id === id; });
      if (!def) return;
      var lvl = S.meta.upgrades[id] || 0;
      var cost = def.costs[lvl];
      if (cost === undefined || S.meta.legacy < cost) return;
      S.meta.legacy -= cost;
      S.meta.upgrades[id] = lvl + 1;
      saveSoon();
      render();
    });
  });
}

/* ================= v7.1：更新公告抽屉 =================
   v9.3：右侧边缘竖签彻底去掉——入口改成开始页菜单里的「更新公告」按钮
   （带「新」标记，点开一次后标记消失）；抽屉本身只在开始页呼出，
   内容精简为每版版本号＋每条一句话。 */
function notesDrawerHtml() {
  if (!S.showNotes) return "";
  var rows = VERSION_LOG.map(function (entry) {
    var items = entry.items.map(function (it) {
      return '<li style="margin:0 0 .25rem;font-size:13px;line-height:1.65">' + esc(it) + '</li>';
    }).join("");
    return '<div style="border-bottom:1px dashed var(--border);padding:.6rem 0">' +
      '<p style="margin:0"><span style="display:inline-block;border-radius:3px;background:var(--accent);color:#fff;padding:1px 8px;font-size:13px;font-weight:700;letter-spacing:.06em">' + esc(entry.v) + '</span>' + (entry.v === GAME_VERSION ? '<span style="margin-left:.4rem;font-size:11px;color:var(--dim)">当前版本</span>' : '') + '</p>' +
      '<ul style="margin:.4rem 0 0;padding-left:1.1rem">' + items + '</ul></div>';
  }).join("");
  var h = '<div class="notes-overlay" id="notes-overlay"></div>' +
    '<aside class="notes-drawer" role="dialog" aria-label="更新公告">' +
    '<div style="display:flex;align-items:baseline;justify-content:space-between;gap:.5rem">' +
    '<h3 class="font-cal" style="margin:0;font-size:24px">更新公告</h3>' +
    '<button type="button" id="notes-close" class="btn-ghost" style="width:auto;min-height:2.25rem;padding:0 .8rem;font-size:13px">关闭</button></div>' +
    '<p style="margin:.35rem 0 0;font-size:11px;line-height:1.6;color:var(--dim)">' + esc(VERSION_RULE) + '</p>' +
    rows +
    '</aside>';
  return h;
}
function bindNotesDrawer() {
  /* v9.3：入口是开始页菜单里的 #btn-notes；点开即记为已读（「新」标记消失），写回存档 */
  var btn = document.getElementById("btn-notes");
  if (btn) btn.addEventListener("click", function () { S.meta.notesSeen = GAME_VERSION; saveSoon(); S.showNotes = true; S.keepScroll = true; render(); });
  var close = document.getElementById("notes-close");
  if (close) close.addEventListener("click", function () { S.showNotes = false; S.keepScroll = true; render(); });
  var ov = document.getElementById("notes-overlay");
  if (ov) ov.addEventListener("click", function () { S.showNotes = false; S.keepScroll = true; render(); });
}

/* ================= v8.7：音效设置行（开始屏与主界面面板区共用） =================
   静音开关 + 三档音量两个按钮，按钮文字即当前状态；改动立即写回独立存档键，
   就地刷新按钮文字，不整页重绘。
   v8.8：加第三个按钮「音乐：开/关」，与音效开关独立；音量按钮只在音效关且音乐也关时才禁用，
   否则音量还管着音乐，不能灰掉。 */
function audioMuteLabel() { return SFX.isMuted() ? "音效：关" : "音效：开"; }
function audioVolLabel() { return "音量：" + SFX.volName(); }
function musicLabel() { return SFX.isMusicOn() ? "音乐：开" : "音乐：关"; }
function volDisabled() { return SFX.isMuted() && !SFX.isMusicOn(); }
function audioSettingsRowHtml(prefix) {
  return '<div style="display:flex;gap:.5rem">' +
    '<button type="button" id="' + prefix + '-audio-mute" class="btn-ghost" style="flex:1;min-height:2.75rem;font-size:14px">' + audioMuteLabel() + '</button>' +
    '<button type="button" id="' + prefix + '-audio-vol" class="btn-ghost" style="flex:1;min-height:2.75rem;font-size:14px"' + (volDisabled() ? ' disabled' : '') + '>' + audioVolLabel() + '</button>' +
    '<button type="button" id="' + prefix + '-music-toggle" class="btn-ghost" style="flex:1;min-height:2.75rem;font-size:14px">' + musicLabel() + '</button></div>';
}
function bindAudioSettings(prefix) {
  var m = document.getElementById(prefix + "-audio-mute");
  var v = document.getElementById(prefix + "-audio-vol");
  var mu = document.getElementById(prefix + "-music-toggle");
  function refresh() {
    if (m) m.textContent = audioMuteLabel();
    if (v) { v.textContent = audioVolLabel(); v.disabled = volDisabled(); v.style.opacity = volDisabled() ? ".45" : "1"; }
    if (mu) mu.textContent = musicLabel();
  }
  if (m) m.addEventListener("click", function () { SFX.toggleMute(); refresh(); SFX.click(); });
  if (v) v.addEventListener("click", function () { SFX.cycleVolume(); refresh(); SFX.click(); });
  if (mu) mu.addEventListener("click", function () { SFX.toggleMusic(); refresh(); SFX.click(); });
}

function renderStart() {
  var run = S.run, meta = S.meta;
  /* v9.3：开始页改 C 版——全幅水墨底 + 左侧竖排菜单；功能与 id 一律不变，右侧竖签彻底去掉 */
  var notesNew = meta.notesSeen !== GAME_VERSION;
  var h = '<main class="stc-stage">';
  h += '<img class="stc-bg" src="./assets/images/start-hero.webp" alt="水墨画：一位剑客立于竹林山巅，远望群山" onerror="this.style.display=\'none\'" />';
  h += '<div class="stc-shade" aria-hidden="true"></div>';
  h += '<div class="stc-content">';
  h += '<div class="stc-toprow"><span></span><p class="stc-ver">' + GAME_VERSION + '</p></div>';
  h += '<div class="stc-title-block">' +
    '<h1 class="font-cal stc-title">江湖剑客<span class="stc-seal" aria-hidden="true">剑</span></h1>' +
    '<p class="stc-tagline">仗剑走天涯，一局一江湖。死了不怕——传承还在，下一世再来。</p>' +
    '<p class="stc-fate"><span class="stc-fate-chip font-cal">天命</span><b>今日天命 · ' + esc(fate.name) + '</b><span>——' + esc(fate.desc) + '</span></p>';
  if (meta.titles.indexOf("天下第一") >= 0) {
    h += '<p class="font-cal stc-first">✦ 曾登顶华山 · 天下第一 ✦</p>';
  }
  h += '</div>';
  h += '<nav class="stc-menu" aria-label="主菜单">';
  if (run) {
    h += '<button type="button" id="btn-continue" class="stc-ghost font-cal">继续闯荡</button>';
    h += '<p class="stc-runline">「' + esc(rankTitle(run.fame)) + '」· ' + esc(run.name) + ' · 第 ' + run.day + ' 日 · 名声 ' + run.fame + '</p>';
    h += '<button type="button" id="btn-restart" data-confirm="再点一次确认：当前这一世将结束" class="stc-textbtn">另起一世（覆盖当前存档）</button>';
  } else {
    h += '<button type="button" id="btn-start" class="stc-ghost font-cal">踏 入 江 湖</button>';
  }
  h += '<p class="stc-note">进度保存在这台设备的浏览器里，同一台设备下次打开能接着玩；换设备或清缓存会丢失。</p>';
  h += '<button type="button" id="btn-legacy" class="stc-menu-btn">传承阁<span class="stc-sub">传承点 ' + meta.legacy + '</span></button>';
  if (S.showLegacy) h += '<div class="stc-panel">' + legacyPanelHtml() + '</div>';
  h += '<button type="button" id="btn-chronicle" class="stc-menu-btn" aria-expanded="' + S.showChronicle + '">历代剑客<span class="stc-sub">' + (S.chronicle.length > 0 ? S.chronicle.length + ' 世' : '未开始') + '</span></button>';
  if (S.showChronicle) {
    h += '<div class="stc-panel"><div class="card"><h3 class="font-cal" style="margin:0;font-size:24px;border-bottom:1px solid var(--border);padding-bottom:.4rem">历代剑客</h3>';
    if (S.chronicle.length > 0) {
      h += '<ul style="margin:.5rem 0 0;padding:0;list-style:none">';
      S.chronicle.forEach(function (e) {
        h += '<li style="border-bottom:1px dashed var(--border);padding-bottom:.5rem;margin-bottom:.75rem">' +
          '<p style="margin:0;font-size:14px"><b>' + esc(e.heroName) + '</b><span style="margin-left:.5rem;border-radius:3px;background:var(--surface-2);padding:2px 6px;font-size:12px;color:var(--gold)">' + esc(e.ending) + '</span><span style="margin-left:.5rem;font-size:12px;color:var(--dim)">「' + esc(e.rankTitle) + '」· 闯荡 ' + e.days + ' 日</span></p>' +
          '<p style="margin:.25rem 0 0;white-space:pre-line;font-size:12px;line-height:1.6;color:var(--dim)">' + esc(e.epitaph) + '</p></li>';
      });
      h += '</ul>';
    } else {
      h += '<p style="margin:.5rem 0 0;font-size:14px;color:var(--dim)">江湖谱上还是空白——你的第一世，还没开始。</p>';
    }
    h += '</div></div>';
  }
  h += '<button type="button" id="btn-notes" class="stc-menu-btn">更新公告' + (notesNew ? '<span class="stc-new">新</span><span class="stc-dot" aria-hidden="true"></span>' : '') + '</button>';
  h += '<button type="button" id="btn-settings" class="stc-menu-btn" aria-expanded="' + S.showSettings + '">设置<span class="stc-sub">' + audioMuteLabel() + ' · ' + audioVolLabel() + ' · ' + musicLabel() + '</span></button>';
  if (S.showSettings) h += '<div class="stc-panel">' + audioSettingsRowHtml("start") + '</div>';
  h += '<button type="button" id="btn-wipe" data-confirm="再点一次确认抹除（存档与传承点清空）" class="stc-textbtn stc-wipe">抹除全部存档</button>';
  h += '</nav>';
  h += '<p class="stc-foot">背景音乐：Guzheng Morning · Antti Luode（CC BY 3.0，via Wikimedia Commons）<br>部分美术由 AI 生成</p>'; /* v8.8：BGM 授权小字（开始屏底部） */
  h += '</div>';
  h += notesDrawerHtml();
  h += '</main>';
  app.innerHTML = h;

  var bc = document.getElementById("btn-continue");
  if (bc) bc.addEventListener("click", function () { S.screen = "main"; render(); });
  var bs = document.getElementById("btn-start");
  if (bs) bs.addEventListener("click", function () { S.createRerolls=2+(S.meta.upgrades.rerolls||0);S.createTalents=drawTalents();S.passivePrompted=false;S.passivePicking=null;S.screen = "create"; render(); });
  var br = document.getElementById("btn-restart");
  if (br) bindConfirm(br, function () { S.createRerolls=2+(S.meta.upgrades.rerolls||0);S.createTalents=drawTalents();S.passivePrompted=false;S.passivePicking=null;S.screen = "create"; render(); });
  document.getElementById("btn-legacy").addEventListener("click", function () { S.showLegacy = !S.showLegacy; render(); });
  var bch = document.getElementById("btn-chronicle");
  if (bch) bch.addEventListener("click", function () { S.showChronicle = !S.showChronicle; S.keepScroll = true; render(); });
  var bst = document.getElementById("btn-settings");
  if (bst) bst.addEventListener("click", function () { S.showSettings = !S.showSettings; S.keepScroll = true; render(); });
  bindAudioSettings("start"); /* v8.7：音效设置按钮接线 */
  bindConfirm(document.getElementById("btn-wipe"), function () {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    S.run = null; S.meta = defaultMeta(); S.chronicle = []; S.showLegacy = false; S.showChronicle = false; S.showSettings = false;
    render();
  });
  bindLegacyPanel();
  bindNotesDrawer();
}

function renderCreate() {
  var h = '<section class="wrap"><h2 class="font-cal" style="margin:1rem 0 0;font-size:30px">踏入江湖</h2>';
  h += '<label for="hero-name" style="display:block;margin-top:1rem;font-size:14px;color:var(--dim)">剑客名号</label>';
  h += '<div style="margin-top:.25rem;display:flex;gap:.5rem"><input type="text" id="hero-name" maxlength="12" value="' + esc(S.createName) + '" />' +
    '<button type="button" id="btn-randname" class="btn-sub" style="width:auto;min-height:3rem;padding:0 1rem;font-size:14px">随机</button></div>';
  h += '<p style="margin:1.25rem 0 0;font-size:14px;color:var(--dim)">选择出身（出身定武器、被动与开局）</p>' +
    '<button type="button" id="btn-random-origin" class="btn-sub font-cal" style="margin-top:.5rem;min-height:3rem;font-size:17px;letter-spacing:.15em;border-color:var(--gold);color:var(--gold)">随机出身 · 交给天意</button>' +
    '<p style="margin:.35rem 0 0;text-align:center;font-size:12px;color:var(--dim)">选不出来？点它，天意替你挑一个，挑中哪张卡哪张亮「已选」。</p>' +
    '<div style="margin-top:.5rem;display:flex;flex-direction:column;gap:.5rem">';
  ORIGINS.forEach(function (o) {
    var sel = S.createOrigin === o.id;
    h += '<button type="button" data-origin="' + o.id + '" aria-pressed="' + sel + '" style="position:relative;width:100%;border:1px solid ' + (sel ? "var(--accent)" : "var(--border)") + ';border-radius:var(--radius);background:var(--surface);padding:.75rem;text-align:left' + (sel ? ";box-shadow:0 0 0 1px var(--accent)" : "") + '">' +
      (sel ? '<span class="sel-badge">已选</span>' : '') +
      '<span class="font-cal" style="font-size:20px">' + o.name + '</span>' +
      '<span style="margin-left:.5rem;font-size:12px;color:var(--dim)">剑术 ' + o.sword + ' · 身法 ' + o.body + ' · 悟性 ' + o.insight + ' · 气血 ' + o.maxHp + ' · 盘缠 ' + o.silver + ' 两</span>' +
      '<span style="display:block;margin-top:.25rem;font-size:14px;line-height:1.6;color:var(--dim)">' + o.desc + '</span>' +
      '<span style="display:block;margin-top:.25rem;font-size:12px;color:var(--dim)">初始武器：' + esc(o.weapon) + ' · 被动【' + esc(o.passive) + '】' + esc(o.passiveDesc) + '</span></button>';
  });
  h += '</div>';
  h += '<div style="margin-top:1.25rem;display:flex;align-items:baseline;justify-content:space-between">' +
    '<p style="margin:0;font-size:14px;color:var(--dim)">抽天赋（三选一，选定终身）</p>' +
    '<button type="button" id="btn-reroll"' + (S.createRerolls <= 0 ? " disabled" : "") + ' style="min-height:2.25rem;border:1px solid var(--border);border-radius:6px;background:var(--surface-2);padding:0 .75rem;font-size:12px;color:var(--text)' + (S.createRerolls <= 0 ? ";opacity:.4" : "") + '">换一批（余 ' + S.createRerolls + ' 次）</button></div>';
  h += '<div style="margin-top:.5rem;display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem">';
  S.createTalents.forEach(function (id) {
    var t = talent(id);
    if (!t) return;
    var sel = S.createTalent === id;
    h += '<button type="button" data-talent="' + id + '" aria-pressed="' + sel + '" style="position:relative;border:1px solid ' + (sel ? "var(--gold)" : "var(--border)") + ';border-radius:var(--radius);background:' + (sel ? "color-mix(in srgb, var(--gold) 10%, var(--surface))" : "var(--surface)") + ';padding:.75rem;text-align:left' + (sel ? ";box-shadow:0 0 0 1px var(--gold)" : "") + '">' +
      (sel ? '<span class="sel-badge">已选</span>' : '') +
      '<span class="font-cal" style="display:block;font-size:18px;line-height:1.3">' + esc(t.name) + '</span>' +
      '<span style="display:block;margin-top:.25rem;font-size:12px;line-height:1.6;color:var(--dim)">' + esc(t.desc) + '</span></button>';
  });
  h += '</div>';
  if (!S.createTalent) h += '<p style="margin:.5rem 0 0;text-align:center;font-size:12px;color:var(--accent-ink)">先选一个天赋，才能仗剑出发。</p>';
  h += '<button type="button" id="btn-create" class="btn-accent font-cal"' + (!S.createTalent ? " disabled" : "") + ' style="margin-top:1.25rem;min-height:3.5rem;font-size:24px;letter-spacing:.4em;text-indent:.4em' + (!S.createTalent ? ";opacity:.45" : "") + '">仗 剑 出 发</button>';
  h += '<button type="button" id="btn-back" class="btn-plain" style="margin-top:.5rem;min-height:2.75rem;font-size:14px">先回主界面</button>';
  h += '</section>';
  app.innerHTML = h;

  var nameInput = document.getElementById("hero-name");
  nameInput.addEventListener("input", function () { S.createName = nameInput.value; });
  document.getElementById("btn-randname").addEventListener("click", function () {
    S.createName = NAME_POOL[Math.floor(rng() * NAME_POOL.length)] || "顾长风";
    nameInput.value = S.createName;
  });
  app.querySelectorAll("[data-origin]").forEach(function (b) {
    b.addEventListener("click", function () { S.createOrigin = b.getAttribute("data-origin"); S.keepScroll = true; render(); });
  });
  var bro = document.getElementById("btn-random-origin");
  if (bro) bro.addEventListener("click", function () {
    var picked = ORIGINS[Math.floor(rng() * ORIGINS.length)] || ORIGINS[0];
    S.createOrigin = picked.id;
    S.keepScroll = true;
    render();
  });
  app.querySelectorAll("[data-talent]").forEach(function (b) {
    b.addEventListener("click", function () { S.createTalent = b.getAttribute("data-talent"); S.keepScroll = true; render(); });
  });
  var rr = document.getElementById("btn-reroll");
  if (rr) rr.addEventListener("click", function () {
    if (S.createRerolls <= 0) return;
    S.createTalents = drawTalents();
    S.createTalent = "";
    S.createRerolls -= 1;
    S.keepScroll = true;
    render();
  });
  document.getElementById("btn-create").addEventListener("click", function () {
    if (!S.createTalent) return;
    var name = (nameInput.value || "").trim() || "无名剑客";
    S.run = newRun(name, S.createOrigin, S.meta, S.createTalent);
    S.endInfo = null;
    S.panel = null;
    S.screen = "main";
    saveSoon();
    render();
  });
  document.getElementById("btn-back").addEventListener("click", function () { S.screen = "start"; render(); });
}
/* ================= 主界面 ================= */
function renderMain() {
  var run = S.run;
  if (!run) { S.screen = "start"; return render(); }
  var tech = technique(run.equippedTech);
  var weapon = WEAPONS[run.weaponIdx] || WEAPONS[0];
  var origin = ORIGINS.find(function (x) { return x.id === run.originId; }) || ORIGINS[0];
  var runTalent = talent(run.talentId);
  var h = '<main class="wrap" style="padding-top:1rem">';

  /* v6：顶部常驻关卡签 */
  h += chapterTabsHtml(run);

  /* 状态卡 */
  h += '<div class="card"><div style="display:flex;align-items:baseline;justify-content:space-between;gap:.5rem">' +
    '<h2 class="font-cal" style="margin:0;font-size:30px">' + esc(run.name) + '</h2>' +
    '<span style="font-size:14px;color:var(--gold)">「' + esc(rankTitle(run.fame)) + '」</span></div>' +
    '<p style="margin:2px 0 0;font-size:12px;color:var(--dim)">第 ' + run.day + ' 日 · ' + esc(sectName(run.sectId)) + (run.sectId ? ' · '+SECT_RANKS[run.sectRank].name+' · 贡献 ' + run.sectContrib : '') + ' · 今日天命「' + esc(fate.name) + '」 · 版本 <b style="color:var(--accent-ink)">' + GAME_VERSION + '</b></p>' +
    '<p style="margin:2px 0 0;font-size:12px;color:var(--dim)">' + (run.roadDone ? '江湖路八章已走完，只剩华山之巅的论剑。' : '当前第 ' + ((run.chapter || 0) + 1) + ' 章「' + esc((CHAPTERS[run.chapter || 0] || {}).name || "") + '」' + (run.gatePhase ? ' · 路线已走完，待出关（' + gateProgressText(run) + '）' : (!run.road && !run.route ? ' · 还没选路（官道 / 山道 / 暗道）' : ' · 路线余 ' + (run.route ? run.route.stepsLeft : 0) + ' 步')) + ' · 本章限时余 <b style="color:var(--accent-ink)">' + chapterDaysLeft(run) + ' 日</b>（限时耗尽未过关 = 本世结束）') + '</p>' +
    '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.5rem">' +
    barHtml(run.hp, run.maxHp, "var(--accent)", "气血", run.hp + " / " + run.maxHp) +
    barHtml(run.stamina, 100, "var(--gold)", "体力", run.stamina + " / 100") +
    barHtml(run.swordProg, 100, "#5b8c5a", "剑术修为（剑术 " + run.sword + "）", run.swordProg + " / 100") +
    '</div>' +
    '<div class="stat-grid" style="margin-top:.75rem">' +
    '<div class="stat-cell"><b>' + run.body + '</b>身法</div>' +
    '<div class="stat-cell"><b>' + run.insight + '</b>悟性</div>' +
    '<div class="stat-cell"><b style="color:var(--gold)">' + run.fame + '</b>名声</div>' +
    '<div class="stat-cell"><b>' + run.silver + '<span style="font-size:12px"> 两</span></b>银两</div></div>' +
    '<p style="margin:.5rem 0 0;font-size:12px;line-height:1.6;color:var(--dim)">佩「' + esc(weapon.name) + '」· 主修《' + esc(tech.name) + '》' + (run.techLevels[run.equippedTech] || 1) + ' 层 · 剑意「' + esc(INTENT_NAMES[run.intent] || "") + '」· 疗伤丹 ×' + run.pills + '</p>' +
    '<p style="margin:.25rem 0 0;font-size:12px;line-height:1.6;color:var(--dim)">数值来源：剑术 ' + run.sword + '（出身 ' + origin.sword + ' ＋ 修为精进 ' + (run.sword - origin.sword) + '）· 身法 ' + run.body + '（出身 ' + origin.body + ' ＋ 永久增益 ' + (run.body - origin.body) + '）· 悟性 ' + run.insight + '（出身 ' + origin.insight + ' ＋ 永久增益 ' + (run.insight - origin.insight) + '）</p>' +
    '<p style="margin:.25rem 0 0;font-size:12px;line-height:1.6;color:var(--dim)">出剑基础 ×' + (weapon.dmg * techDmgMult(run) * (1 + run.intent * 0.08)).toFixed(2) + '（佩剑 ×' + weapon.dmg + ' · 剑法 ×' + techDmgMult(run).toFixed(2) + ' · 剑意 +' + (run.intent * 8) + '%；剑路克制、天赋另算）· 出身被动【' + esc(origin.passive) + '】' + esc(origin.passiveDesc) + (runTalent ? ' · 天赋【' + esc(runTalent.name) + '】' + esc(runTalent.desc) : '') + '</p>' +
    '<p style="margin:.25rem 0 0;font-size:12px;line-height:1.6;color:var(--dim)">侠义 ' + (run.karma > 0 ? "+" + run.karma : run.karma) + '（' + esc(karmaTitle(run.karma)) + '）';
  var enemyNames = Object.keys(run.enemies);
  if (enemyNames.length > 0) h += '<span style="color:var(--accent-ink)"> · 仇家：' + esc(enemyNames.join("、")) + '</span>';
  if (run.allies.length > 0) {
    var allyLabels = run.allies.map(function (a) {
      var b = (run.bonds || {})[a] || 0;
      return b >= 3 ? a + "（莫逆之交）" : b >= 1 ? a + "（交情 " + b + "）" : a;
    });
    h += '<span> · 朋友：' + esc(allyLabels.join("、")) + '</span>';
  }
  h += '</p>';
  /* 段位进度 + 剑意阶梯 */
  var ri = rankIdx(run.fame);
  var curRank = RANKS[ri], nextRank = RANKS[ri + 1];
  h += '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.5rem">';
  if (nextRank && curRank) {
    h += barHtml(run.fame - curRank.fame, nextRank.fame - curRank.fame, "var(--gold)", "段位进度：「" + curRank.title + "」→「" + nextRank.title + "」", "名声 " + run.fame + " / " + nextRank.fame);
  } else {
    h += '<p style="margin:0;font-size:12px;color:var(--gold)">段位已至「一代宗师」，再往上，只剩华山之巅的「天下第一」。</p>';
  }
  var ladder = INTENT_NAMES.map(function (n, i) {
    var s = (i === 0 ? "" : " → ") + n + (i === run.intent ? "（当前）" : "");
    return i <= run.intent ? '<span style="font-weight:600;color:var(--gold)">' + esc(s) + '</span>' : esc(s);
  }).join("");
  var tDef = talent(run.talentId);
  h += '<p style="margin:0;font-size:12px;color:var(--dim)">剑意 ' + ladder + (tDef ? ' · 天赋「' + esc(tDef.name) + '」' : '') + '</p>';
  h += '</div></div>';

  /* 行动（v6：主线只剩江湖路；练剑 / 押镖是每章的过关门槛，不再是可无限刷的自由行动；v8.2 例外：八章走完后主界面有「闭关练剑」，论剑前的自由练习） */
  h += '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.5rem">';
  var roadLabel = run.roadDone ? "江湖路 · 已走完" : run.gatePhase ? (gateMet(run) ? "江湖路 · 可以出关了" : "江湖路 · 待出关") : "江湖路 · 继续赶路";
  var roadHint = run.roadDone
    ? "八章尽过，华山论剑在等你"
    : run.gatePhase
      ? "路线已走完——本章门槛：" + gateProgressText(run) + (gateMode(run) === "risky" ? "；险镖败北或弃镖即本世结束" : "")
      : "第 " + ((run.chapter || 0) + 1) + " 章「" + esc((CHAPTERS[run.chapter || 0] || {}).name || "") + "」· 路线余 " + (run.route ? run.route.stepsLeft : 0) + " 步 · 限时余 " + chapterDaysLeft(run) + " 日 · 每步一个奇遇，步尽强制过关";
  if (!run.road && !run.route && !run.roadDone && !run.gatePhase) {
    roadLabel = "江湖路 · 先选一条路";
    roadHint = "第 " + ((run.chapter || 0) + 1) + " 章「" + esc((CHAPTERS[run.chapter || 0] || {}).name || "") + "」· 开局先选路：官道稳、山道险、暗道快——选了不能换";
  }
  h += '<button type="button" id="act-road" class="action-row" style="border-color:var(--gold)"><span class="action-tile" style="background:var(--gold)">路</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">' + roadLabel + '</span><span style="display:block;font-size:12px;color:var(--dim)">' + roadHint + '</span></span></button>';
  /* v9.5：云游江湖——doWander 原来是死代码（主界面没按钮），门派招揽文案说的「云游时来招揽」根本走不到；现把按钮接回来 */
  h += '<button type="button" id="act-wander" class="action-row"' + (run.stamina >= 10 ? "" : " disabled") + '><span class="action-tile" style="background:var(--gold)">游</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">云游江湖</span><span style="display:block;font-size:12px;color:var(--dim)">出去走走撞撞机缘——可能遇见奇遇、老人授艺，甚至门派招揽（体力 -10，不耗日子）</span></span></button>';
  /* v10.0：主动拜山——无声望门槛，投帖 20 两，入门试一场（本章普通敌，点到为止），赢了入派、输了下章再试；血刀门仍需侠义 ≤ −10 */
  if (!run.sectId) {
    var bsTried = run.baishanFailedChapter === (run.chapter || 0);
    var bsHint = bsTried ? "本章已试过一次——回去再练练，下章再来投帖" : (run.silver < 20 ? "拜帖需 20 两（现 " + run.silver + " 两）" : "无声望门槛：拜帖 20 两，入门试一场，赢了入派、输了下章再试");
    h += '<button type="button" id="act-baishan" class="action-row"' + (bsTried || run.silver < 20 ? " disabled" : "") + '><span class="action-tile" style="background:var(--accent);color:#fff">拜</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">投帖拜山</span><span style="display:block;font-size:12px;color:var(--dim)">' + bsHint + '</span></span></button>';
  }
  /* v10.0：第 3 章瀑布悟剑保底——主界面直达，确定习得《落英剑法》 */
  if ((run.chapter || 0) === 2 && !run.techLevels["luoying"]) {
    h += '<button type="button" id="act-waterfall" class="action-row" style="border-color:var(--gold)"><span class="action-tile" style="background:var(--gold)">瀑</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">瀑布悟剑</span><span style="display:block;font-size:12px;color:var(--dim)">第 3 章限定：去瀑布前观落英悟剑，确定习得《落英剑法》（选「观瀑悟落英」，过 1 日）</span></span></button>';
  }
  /* v10.0 P0-3：第 2 章青元残页确定来源——茶棚老人与小镇比武，主界面直达（随机奇遇只作提前获得） */
  if ((run.chapter || 0) === 1 && !run.techLevels["qingyuan"]) {
    if (!((run.qingyuanPagesGot || {}).oldman)) {
      h += '<button type="button" id="act-oldman" class="action-row" style="border-color:var(--gold)"><span class="action-tile" style="background:var(--gold)">老</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">茶棚访老人</span><span style="display:block;font-size:12px;color:var(--dim)">第 2 章限定：茶棚里那位白发老人，恭敬请教可得《青元剑诀》残页一张（或直接得传）</span></span></button>';
    }
    if (!((run.qingyuanPagesGot || {}).tourney)) {
      /* v10.0：比武直达是 P0-3 的确定来源，不套随机池的名声 30 门槛——随机奇遇抽到小镇比武仍需名声 30 */
      h += '<button type="button" id="act-localtourney" class="action-row" style="border-color:var(--gold)"><span class="action-tile" style="background:var(--gold)">武</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">小镇比武</span><span style="display:block;font-size:12px;color:var(--dim)">第 2 章限定：登台参赛，胜了得《青元剑诀》残页一张（点到为止）</span></span></button>';
    }
  }
  /* v8.2：八章走完、论剑之前，主界面加「闭关练剑」——瀑布练剑自由练习，只加修为、不验关、打得差也不死人；修掉“走完八章就练不了、论剑只能靠存货丹药硬扛”的死循环 */
  if (run.roadDone) {
    var trainCost = run.originId === "village" ? 14 : 20;
    h += '<button type="button" id="act-freetrain" class="action-row" style="border-color:var(--gold)"' + (run.stamina >= trainCost ? "" : " disabled") + '><span class="action-tile" style="background:var(--gold)">剑</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">闭关练剑</span><span style="display:block;font-size:12px;color:var(--dim)">论剑之前临阵磨枪——瀑布之下再磨一磨剑，只加修为，不验关（体力 -' + trainCost + '，过 1 日）</span></span></button>';
  }
  var tourneyOk = !!run.roadDone;
  var enemyCount = Object.keys(run.enemies || {}).length;
  h += '<button type="button" id="act-tourney" class="action-row" style="border-color:var(--gold)"' + (!tourneyOk || run.stamina < 20 ? " disabled" : "") + '><span class="action-tile" style="background:var(--ink);color:var(--gold-bright)">巅</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">华山论剑</span><span style="display:block;font-size:12px;color:var(--dim)">' + (tourneyOk ? (enemyCount > 0 ? "登华山前先了结全部仇家——还剩 " + enemyCount + " 段恩怨未清，清完才解锁论剑 · 体力 -20" : "连胜三杰，可夺「天下第一」 · 体力 -20") : "走完八章江湖路后开启——路没走完，论剑台不收") + '</span></span></button>';
  if (run.stamina < 20) h += '<p style="margin:0;text-align:center;font-size:12px;color:var(--accent-ink)">体力不支了——去「休整」里住店调息吧（住店也要耗 1 日，算进本章限时）。</p>';
  h += '</div>';

  /* 调试模式：只在 ?debug=1 时出现 */
  if (DEBUG_MODE) {
    h += '<div style="margin-top:.75rem;border:1px dashed var(--accent);border-radius:var(--radius);background:var(--surface-2);padding:.75rem"><p class="font-cal" style="margin:0;font-size:18px;color:var(--accent-ink)">🛠 调试模式（仅 ?debug=1 可见，正式玩家看不到）</p><p style="margin:.25rem 0 0;font-size:12px;color:var(--dim)">跳章只换章节和路线，不改属性——跳过去太弱会被打死，先点“满状态”再跳。跳章后本章门槛进度重置。</p><div style="margin-top:.5rem;display:flex;flex-wrap:wrap;gap:.375rem">' + CHAPTERS.map(function (c, i) { return '<button type="button" class="choice-btn" data-debug-chapter="' + i + '" style="flex:1 1 22%;text-align:center;font-size:13px">跳到第 ' + (i + 1) + ' 章</button>'; }).join("") + '</div><div style="margin-top:.5rem;display:flex;flex-wrap:wrap;gap:.375rem"><button type="button" class="choice-btn" data-debug-boost style="flex:1 1 30%;font-size:13px">满血满体 +200 两 +3 丹</button><button type="button" class="choice-btn" data-debug-gate style="flex:1 1 30%;font-size:13px">本章门槛已达成</button><button type="button" class="choice-btn" data-debug-off style="flex:1 1 30%;font-size:13px">退出调试</button></div></div>';
  }

  /* 页签 */
  h += '<div id="panel-tabs" style="margin-top:1rem;display:flex;gap:.5rem" role="tablist" aria-label="江湖面板">';
  [["sword", "剑谱"], ["sect", "门派"], ["rest", "休整"], ["legacy", "传承"]].forEach(function (pair) {
    h += '<button type="button" role="tab" data-panel="' + pair[0] + '" aria-selected="' + (S.panel === pair[0]) + '" class="tab-btn' + (S.panel === pair[0] ? " on" : "") + '">' + pair[1] + '</button>';
  });
  h += '</div>';
  /* v8.7：音效设置入口（主界面面板区） */
  h += '<div style="margin-top:.5rem">' + audioSettingsRowHtml("main") + '</div>';

  if (S.panel === "sword") h += swordPanelHtml(run);
  if (S.panel === "sect") h += sectPanelHtml(run);
  if (S.panel === "rest") h += restPanelHtml(run);
  if (S.panel === "legacy") h += '<div style="margin-top:.75rem">' + legacyPanelHtml() + '</div>';

  /* 日志 */
  h += '<div class="card" style="margin-top:1rem"><h3 class="font-cal" style="margin:0;font-size:24px">江湖见闻</h3><ul style="margin:.5rem 0 0;padding:0;list-style:none">';
  run.log.slice(0, 10).forEach(function (line, i) {
    h += '<li style="margin-bottom:.5rem;font-size:14px;line-height:1.6;color:' + (i === 0 ? "var(--text)" : "var(--dim)") + '">' + esc(line) + '</li>';
  });
  h += '</ul></div>';
  h += '<button type="button" id="btn-tostart" class="btn-plain" style="margin-top:.75rem;min-height:2.5rem;font-size:12px">回主界面</button>';
  h += '<p style="margin:.25rem 0 0;text-align:center;font-size:12px;line-height:1.7;color:var(--dim)">版本 <b style="color:var(--accent-ink)">' + GAME_VERSION + '</b></p>';
  h += '</main>';
  /* v9.1：更新公告只在开始页（主页面）显示，进了剧情的主界面不再挂右侧竖签，免得遮挡观感 */
  app.innerHTML = h;

  var t;
  t = document.getElementById("act-road"); if (t) t.addEventListener("click", function () { S.screen = "route"; render(); });
  t = document.getElementById("act-wander"); if (t) t.addEventListener("click", doWander);
  t = document.getElementById("act-baishan"); if (t) t.addEventListener("click", function () { S.screen = "baishan"; render(); }); /* v10.0：投帖拜山 */
  t = document.getElementById("act-waterfall"); if (t) t.addEventListener("click", function () { /* v10.0：第 3 章瀑布悟剑直达 */
    var ev = EVENTS.find(function (e) { return e.id === "waterfall"; });
    if (!ev) return;
    S.currentEvent = ev; S.pickedChoice = null; S.eventResult = null; S.screen = "event"; render();
  });
  t = document.getElementById("act-oldman"); if (t) t.addEventListener("click", function () { /* v10.0 P0-3：第 2 章老人直达 */
    var ev = EVENTS.find(function (e) { return e.id === "oldman"; });
    if (!ev) return;
    S.currentEvent = ev; S.pickedChoice = null; S.eventResult = null; S.screen = "event"; render();
  });
  t = document.getElementById("act-localtourney"); if (t) t.addEventListener("click", function () { /* v10.0 P0-3：第 2 章比武直达（确定来源，不套名声 30 门槛） */
    var ev = EVENTS.find(function (e) { return e.id === "local_tourney"; });
    if (!ev) return;
    S.currentEvent = ev; S.pickedChoice = null; S.eventResult = null; S.screen = "event"; render();
  });
  t = document.getElementById("act-freetrain"); if (t) t.addEventListener("click", function () { S.chapterMsg = ""; S.gateTrain = false; S.freeTrain = true; S.screen = "train"; render(); });
  t = document.getElementById("act-tourney"); if (t) t.addEventListener("click", startTournament);
  app.querySelectorAll("[data-panel]").forEach(function (b) {
    b.addEventListener("click", function () {
      /* 锚定标签条位置：面板内容变高变矮，页面都不上下跳动 */
      var tabsEl = document.getElementById("panel-tabs");
      var topBefore = tabsEl ? tabsEl.getBoundingClientRect().top : null;
      var p = b.getAttribute("data-panel");
      S.panel = S.panel === p ? null : p;
      S.keepScroll = true;
      render();
      if (topBefore !== null) {
        var el2 = document.getElementById("panel-tabs");
        if (el2) {
          var delta = el2.getBoundingClientRect().top - topBefore;
          if (delta !== 0) window.scrollBy(0, delta);
        }
      }
    });
  });
  document.getElementById("btn-tostart").addEventListener("click", function () { S.screen = "start"; render(); });
  bindAudioSettings("main"); /* v8.7：音效设置按钮接线 */
  app.querySelectorAll("[data-debug-chapter]").forEach(function (b) { b.addEventListener("click", function () { debugJumpToChapter(Number(b.getAttribute("data-debug-chapter"))); }); });
  app.querySelectorAll("[data-debug-boost]").forEach(function (b) { b.addEventListener("click", function () { debugBoost(); }); });
  app.querySelectorAll("[data-debug-gate]").forEach(function (b) { b.addEventListener("click", function () { debugGateDone(); }); });
  app.querySelectorAll("[data-debug-off]").forEach(function (b) { b.addEventListener("click", function () { try { localStorage.removeItem("jianghu-debug"); } catch (e) {} location.search = ""; }); });
  bindSwordPanel(run);
  bindSectPanel(run);
  bindRestPanel(run);
  bindLegacyPanel();
  /* v9.1：主界面不再挂更新公告竖签，bindNotesDrawer() 只留开始页用 */
  if (S.eventMinimized && S.currentEvent) { app.insertAdjacentHTML("beforeend", eventPillHtml()); bindEventPill(); } /* v9.0：收起的奇遇在各屏都可重弹 */
}

/* ================= v9.5：剑谱进度 =================
   根因（Runable 独立诊断复核，代码为准）：未习得卡片只写「出处」，不显示
   当前进度，玩家看不出离门槛差多少；且青元/落英的出处文案与实现不符
   （青元只由神秘老人授，残页秘籍只发修为；落英只由残页秘籍授，瀑布悟剑
   只发修为或剑意）。出处文案已在 js/data.js 里改对，这里只显示真实门槛
   与当前值。门槛数值本身不动（剑冢 13、万剑剑意 4、独孤 120/20）。 */
function techProgress(run, tech) {
  if (tech.id === "qingyuan") return "残页 " + (run.qingyuanPages || 0) + "/3（第 1 章押镖送达、第 2 章老人请教、第 2 章小镇比武各 1 张，集齐即得；老人请教成功可直接习得）";
  if (tech.id === "luoying") return "出处：奇遇「残页秘籍」（悟性 " + run.insight + "/6，参悟 10 两）";
  if (tech.id === "wanjian") return "剑意 " + run.intent + "/4（到 4 层可参悟）";
  if (tech.id === "dugu") {
    var s = "剑冢：剑术 " + run.sword + "/13 · "+(run.tombMap?"已得残图，再探挑战顾寒山（段位+2，生死战），胜后必得":"首探必得残图，再探战传人，胜后必得");
    if (run.sectId === "huashan") s += "；华山藏经阁：需真传，剑术 " + run.sword + "/20、贡献 " + run.sectContrib + "/120";
    else if (!run.sectId) s += "；或入华山后走藏经阁（剑术 20、贡献 120）";
    else s += "（你已是" + sectName(run.sectId) + "弟子，藏经阁须入华山）";
    return s;
  }
  if (tech.sectId) {
    var sn = sectName(tech.sectId);
    if (!run.sectId) return "需先入" + sn + "（名声 40 后招揽，藏经阁参修贡献 30）";
    if (run.sectId === tech.sectId) return sn + "藏经阁参修（贡献 " + run.sectContrib + "/30）";
    return "需入" + sn + "（你已是" + sectName(run.sectId) + "弟子）";
  }
  return "出处：" + tech.source;
}
function swordPanelHtml(run) {
  if(!S.passivePrompted){S.passivePrompted=true;var pending=pendingPassive(run);if(pending)S.passivePicking=pending.id;}
  /* v10.0 P0-5：进度一览——残页、招揽名声、剑冢链、大比状态，一眼看清离门槛差多少 */
  var tourneyState = run.sectTourneyChampion?"已夺魁":run.sectTourneyStage?"进行中·第"+(run.sectTourneyStage.round+1)+"轮":run.sectTourneyDone?"本世已参加":(run.chapter || 0)>5?"已过第 6 章（不补发）":"第 6 章，需真传，本世一次";
  var h = '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.5rem">';
  h += '<div style="border:1px solid var(--gold);border-radius:var(--radius);background:var(--surface-2);padding:.75rem">' +
    '<p class="font-cal" style="margin:0;font-size:20px">进度一览</p>' +
    '<p style="margin:.25rem 0 0;font-size:13px;line-height:1.7"><img src="./assets/images/icon-page.webp" alt="残页" onerror="this.style.display=\'none\'" style="width:18px;height:18px;vertical-align:-3px;border-radius:3px" /> 青元残页 <b>' + (run.qingyuanPages || 0) + '/3</b>' + (run.techLevels["qingyuan"] ? '（已习得《青元剑诀》）' : '（第 1 章押镖、第 2 章老人请教、第 2 章小镇比武各 1 张）') + '</p>' +
    '<div style="margin-top:.5rem">' + barHtml(Math.min(run.fame, 40), 40, "var(--gold)", "门派招揽：名声", run.fame + " / 40") + '</div>' +
    '<p style="margin:.5rem 0 0;font-size:13px;line-height:1.7">剑冢链：剑术 <b>' + run.sword + '/13</b> · '+(run.techLevels.dugu?'已习得独孤':run.tombMap?'已得残图，再探战顾寒山，胜后必得':'尚无残图：首探必得图，再探战传人') + (run.sectId === "huashan" ? ' · 华山藏经阁贡献 <b>' + run.sectContrib + '/120</b>' : '') + '</p>' +
    '<p style="margin:.25rem 0 0;font-size:13px;line-height:1.7">门派大比：' + tourneyState + '</p>' +
    '</div>';
  TECHNIQUES.forEach(function (tech) {
    var lvl = run.techLevels[tech.id];
    var equipped = run.equippedTech === tech.id;
    var tierMark = ["入门", "Ⅰ", "Ⅱ", "Ⅲ"][tech.tier] || "入门"; /* v10.0 F1：原 "ⅠⅡⅢ".charAt(tier) 错位——基础显Ⅰ阶、独孤/万剑显入门 */
    var icon = TECH_ICONS[tech.id];
    h += '<div style="border:1px solid ' + (equipped ? "var(--gold)" : "var(--border)") + ';border-radius:var(--radius);background:var(--surface);padding:.75rem">' +
      '<div style="display:flex;gap:.6rem;align-items:flex-start">' +
      (icon ? '<img src="' + icon + '" alt="《' + esc(tech.name) + '》" onerror="this.style.display=\'none\'" style="width:56px;height:56px;object-fit:cover;border-radius:6px;flex-shrink:0" />' : '') +
      '<div style="flex:1;min-width:0">' +
      '<div style="display:flex;align-items:baseline;justify-content:space-between;gap:.5rem">' +
      '<p style="margin:0;font-size:16px;font-weight:600">《' + tech.name + '》<span style="margin-left:.5rem;font-size:12px;font-weight:400;color:var(--gold)">' + tierMark + '阶' + (lvl ? ' · ' + lvl + ' 层' : '') + '</span><span style="margin-left:.25rem;border-radius:3px;background:var(--surface-2);padding:2px 4px;font-size:12px;font-weight:400;color:var(--dim)">剑路【' + tech.style + '】</span></p>' +
      (equipped ? '<span style="flex-shrink:0;border-radius:3px;background:var(--accent);padding:2px 6px;font-size:12px;color:#fff">主修中</span>' : '') + '</div>' +
      '<p style="margin:2px 0 0;font-size:12px;line-height:1.6;color:var(--dim)">' + tech.desc + '</p>' +
      '<p style="margin:2px 0 0;font-size:12px;line-height:1.6;color:var(--dim)">伤害 ×' + tech.dmg + ' · 暴击 +' + tech.crit + ' · 格挡 +' + tech.block + (lvl ? ' · 当前 ' + lvl + ' 层，伤害 ×' + (tech.dmg * (1 + (lvl - 1) * 0.06)).toFixed(2) : '') + '</p></div></div>';
    if (lvl) {
      h += '<div style="margin-top:.5rem;display:flex;gap:.5rem">';
      if (!equipped) h += '<button type="button" data-equip="' + tech.id + '" class="btn-sub" style="flex:1;min-height:2.5rem;font-size:14px;width:auto">改修此剑</button>';
      h += '<button type="button" data-upprog="' + tech.id + '"' + (lvl >= 5 || run.swordProg < 40 ? " disabled" : "") + ' class="btn-sub" style="flex:1;min-height:2.5rem;font-size:14px;width:auto' + (lvl >= 5 || run.swordProg < 40 ? ";opacity:.4" : "") + '">' + (lvl >= 5 ? "已至 5 层圆满" : "苦修精进（修为 40 · 一日）") + '</button>';
      h += '</div>';
      h += passiveCardHtml(run,tech);
    } else if (tech.id === "wanjian" && run.intent >= 4) {
      h += '<img src="./assets/images/wanjian-enlighten.webp" alt="水墨画：万剑归宗悟剑图，万剑朝拜、主剑悬空" onerror="this.style.display=\'none\'" style="margin-top:.5rem;width:100%;height:10rem;object-fit:cover;object-position:top;border-radius:6px;display:block" />' +
        '<button type="button" id="btn-wanjian" class="btn-accent" style="margin-top:.5rem;min-height:2.5rem;font-size:14px">剑意已至，参悟《万剑归宗》（一日）</button>';
    } else {
      h += '<p style="margin:.25rem 0 0;font-size:12px;color:var(--dim)">尚未习得 · ' + techProgress(run, tech) + '</p>';
    }
    h += '</div>';
  });
  h += '</div>'+passiveChoicesHtml(run);
  return h;
}
function bindSwordPanel(run) {
  if (S.panel !== "sword") return;
  bindPassiveChoices();
  app.querySelectorAll("[data-pick-passive]").forEach(function(b){b.onclick=function(){S.passivePicking=b.dataset.pickPassive;render();};});
  app.querySelectorAll("[data-equip]").forEach(function (b) {
    b.addEventListener("click", function () {
      S.run = Object.assign({}, S.run, { equippedTech: b.getAttribute("data-equip") });
      saveSoon(); render();
    });
  });
  app.querySelectorAll("[data-upprog]").forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-upprog");
      var lvl = S.run.techLevels[id] || 1;
      if (lvl >= 5 || S.run.swordProg < 40) return;
      var tl = Object.assign({}, S.run.techLevels); tl[id] = lvl + 1;
      if(lvl+1===5)S.passivePicking=id;
      S.run = Object.assign({}, S.run, { swordProg: S.run.swordProg - 40, day: S.run.day + 1, techLevels: tl, log: ["闭关一日苦修，《" + technique(id).name + "》精进至 " + (lvl + 1) + " 层。"].concat(S.run.log).slice(0, 40) });
      saveSoon(); render();
    });
  });
  var bw = document.getElementById("btn-wanjian");
  if (bw) bw.addEventListener("click", function () {
    if (S.run.intent < 4 || S.run.techLevels["wanjian"]) return;
    var tl = Object.assign({}, S.run.techLevels); tl["wanjian"] = 1;
    S.run = Object.assign({}, S.run, { day: S.run.day + 1, techLevels: tl, equippedTech: "wanjian", log: ["剑意通明之夜，你望着满天星斗忽然大笑——万剑归宗，成了。已改修《万剑归宗》。"].concat(S.run.log).slice(0, 40) });
    saveSoon(); render();
  });
}

function legacySectPanelHtml(run) {
  var h = '<div class="card" style="margin-top:.75rem">';
  if (!run.sectId) {
    if(run.chapter<run.sectLeftChapter+3)h+='<p>叛门后尚需 '+(run.sectLeftChapter+3-run.chapter)+' 章才可再入任何门派。</p>';
    if(run.bloodSectJoined)h+='<p>曾入血刀门：本世正派招揽与拜山关闭，小镇比武、女侠邀剑权重减半。</p>';
    h += '<h3 class="font-cal" style="margin:0;font-size:24px">无门无派</h3>' +
      '<p style="margin:.25rem 0 0;font-size:14px;line-height:1.7;color:var(--dim)">名声达到 40 后，云游江湖时自有华山、武当、峨眉三派遣人来招揽；押镖送达后名声一够，第一次合格送达就有门派执事在镖局门口等你。等不及招揽，也可以去主界面「投帖拜山」主动上门（拜帖 20 两，无声望门槛）。入派后可做门派任务攒贡献，在藏经阁换学本派绝学' + (run.fame < 40 ? "（当前名声 " + run.fame + " / 40）" : (run.sectInviteOffered ? "——上次招揽你婉拒了，想入派就去云游江湖碰碰运气，或直接投帖拜山" : "——你名声已够，下一趟押镖送达后自有使者来请（也可去云游江湖，或直接投帖拜山）")) + '。不过记住：侠义太低，正派不会来招揽你，来敲门的可能是血刀门；入了正派又作恶，是会被师门问罪的。</p>' +
      '<div style="margin-top:.5rem">' + barHtml(Math.min(run.fame, 40), 40, "var(--gold)", "招揽名声", run.fame + " / 40") + '</div>' +
      '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.5rem">';
    SECTS.forEach(function (s) {
      var sb = SECT_BANNERS[s.id];
      h += (sb ? '<img src="' + sb + '" alt="' + esc(s.name) + '" onerror="this.style.display=\'none\'" style="width:100%;height:4.5rem;object-fit:cover;border-radius:6px;display:block" />' : '') +
        '<p style="margin:.25rem 0 0;font-size:14px"><b>' + s.name + '</b><span style="color:var(--dim)">——' + s.desc + '</span></p>';
    });
    h += '</div>';
  } else {
    var sect = SECTS.find(function (s) { return s.id === run.sectId; });
    var myBanner = SECT_BANNERS[run.sectId];
    h += (myBanner ? '<img src="' + myBanner + '" alt="' + esc(sectName(run.sectId)) + '" onerror="this.style.display=\'none\'" style="width:100%;height:5rem;object-fit:cover;border-radius:6px;display:block" />' : '') +
      '<div style="display:flex;align-items:baseline;justify-content:space-between">' +
      '<h3 class="font-cal" style="margin:0;font-size:24px">' + esc(sectName(run.sectId)) + '</h3>' +
      '<span style="font-size:14px;color:var(--gold)">贡献 ' + run.sectContrib + '</span></div>' +
      '<p style="margin:0;font-size:12px;color:var(--dim)">' + esc(sect ? sect.master : "") + '门下</p>' +
      '<p style="margin:.75rem 0 0;font-size:12px;line-height:1.6;color:var(--dim)">行路期间以闯关为先，师门不再另派可反复刷的任务：门派贡献改由江湖路上的「门派差事」节点获得。</p>' +
      '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.5rem">';
    TECHNIQUES.filter(function (t2) { return t2.sectId === run.sectId; }).forEach(function (t2) {
      var lvl = run.techLevels[t2.id];
      var learnCost = t2.tier >= 3 ? 120 : 30;
      h += '<div style="border:1px solid var(--border);border-radius:6px;background:var(--surface-2);padding:.75rem">' +
        '<p style="margin:0;font-size:14px;font-weight:600">《' + t2.name + '》' + (lvl ? '<span style="margin-left:.25rem;font-size:12px;font-weight:400;color:var(--gold)">' + lvl + ' 层</span>' : '') + '</p>' +
        '<p style="margin:0;font-size:12px;color:var(--dim)">' + t2.desc + '</p>';
      if (!lvl) {
        var dis = run.sectContrib < learnCost || (t2.id === "dugu" && run.sword < 20);
        h += '<button type="button" data-learnsect="' + t2.id + '"' + (dis ? " disabled" : "") + ' class="btn-accent" style="margin-top:.5rem;min-height:2.5rem;font-size:14px' + (dis ? ";opacity:.4" : "") + '">' +
          (t2.id === "dugu" && run.sword < 20 ? "参修需剑术 20（现 " + run.sword + "）" : "参修（贡献 " + learnCost + "）") + '</button>';
      } else {
        var dis2 = lvl >= 5 || run.sectContrib < 20 * lvl;
        h += '<button type="button" data-upsect="' + t2.id + '"' + (dis2 ? " disabled" : "") + ' class="btn-ghost" style="margin-top:.5rem;min-height:2.5rem;font-size:14px' + (dis2 ? ";opacity:.4" : "") + '">' +
          (lvl >= 5 ? "已圆满" : "请师父指点精进（贡献 " + (20 * lvl) + "）") + '</button>';
      }
      h += '</div>';
    });
    h += '</div>';
  }
  h += '</div>';
  return h;
}
function legacyBindSectPanel(run) {
  if (S.panel !== "sect") return;
  var bt = document.getElementById("btn-secttask");
  if (bt) bt.addEventListener("click", doSectTask);
  app.querySelectorAll("[data-learnsect]").forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-learnsect");
      var t = technique(id);
      var cost = t.tier >= 3 ? 120 : 30;
      if (S.run.sectContrib < cost || S.run.techLevels[id]) return;
      if (id === "dugu" && S.run.sword < 20) return;
      var tl = Object.assign({}, S.run.techLevels); tl[id] = 1;
      S.run = Object.assign({}, S.run, { sectContrib: S.run.sectContrib - cost, techLevels: tl, equippedTech: id, log: ["藏经阁中，你获准参修《" + t.name + "》，并改修此剑。"].concat(S.run.log).slice(0, 40) });
      saveSoon(); render();
    });
  });
  app.querySelectorAll("[data-upsect]").forEach(function (b) {
    b.addEventListener("click", function () {
      var id = b.getAttribute("data-upsect");
      var lvl = S.run.techLevels[id] || 1;
      var cost = 20 * lvl;
      if (lvl >= 5 || S.run.sectContrib < cost) return;
      var tl = Object.assign({}, S.run.techLevels); tl[id] = lvl + 1;
      if(lvl+1===5)S.passivePicking=id;
      S.run = Object.assign({}, S.run, { sectContrib: S.run.sectContrib - cost, techLevels: tl, log: ["在师父指点下苦修，《" + technique(id).name + "》精进至 " + (lvl + 1) + " 层。"].concat(S.run.log).slice(0, 40) });
      saveSoon(); render();
    });
  });
}

function restPanelHtml(run) {
  var cost = weaponCost();
  var h = '<div class="card" style="margin-top:.75rem;display:flex;flex-direction:column;gap:.5rem">';
  var restBonus = run.talentId === "huichun" ? 25 : 0;
  h += '<button type="button" id="btn-rest" class="btn-accent" style="min-height:3rem;font-size:16px;font-weight:600">' + (run.silver >= 12 ? "住店调息（12 两，体力 +" + (65 + restBonus) + "，过一日 · 只回体力不回血，伤靠丹养）" : "城隍庙凑合（免费，体力 +" + (35 + restBonus) + "，过一日 · 只回体力不回血，伤靠丹养）") + '</button>';
  h += '<button type="button" id="btn-pill" class="btn-sub" style="min-height:2.75rem;font-size:14px"' + (run.silver < 15 || run.pills >= 5 ? " disabled" : "") + '>买疗伤丹（15 两，现 ' + run.pills + '/5 颗）</button>';
  var eatHealPct = (run.originId === "herbalist" ? 50 : 35) + (run.talentId === "danxin" ? 15 : 0);
  h += '<button type="button" id="btn-eatpill" class="btn-sub" style="min-height:2.75rem;font-size:14px"' + (run.pills <= 0 || run.hp >= run.maxHp ? " disabled" : "") + '>吃疗伤丹（回血 ' + eatHealPct + '%，现 ' + run.pills + ' 颗' + (run.hp >= run.maxHp ? "，气血已满" : run.pills <= 0 ? "，囊中无丹" : "") + '）</button>';
  if (run.weaponIdx < WEAPONS.length - 1) {
    h += '<button type="button" id="btn-weapon" class="btn-sub" style="min-height:2.75rem;font-size:14px"' + (run.silver < cost ? " disabled" : "") + '>铁匠铺换剑：' + WEAPONS[run.weaponIdx + 1].name + '（' + cost + ' 两' + (run.originId === "smith" ? "，铸剑手七折" : "") + '）</button>';
  } else {
    h += '<p style="margin:0;text-align:center;font-size:12px;color:var(--dim)">佩剑已是龙泉宝剑，天下无出其右。</p>';
  }
  if (run.fame >= 160) {
    h += '<button type="button" id="btn-retire" data-confirm="再点一次确认归隐（结束这一世）" class="btn-sub" style="min-height:2.75rem;font-size:14px;border-color:var(--gold);color:var(--gold)">' + (run.karma <= -30 ? "金盆洗手 · 归隐绿林" : "金盆洗手 · 归隐山林") + '</button>';
  }
  h += '<button type="button" id="btn-abandon" data-confirm="再点一次确认放弃（这一世就此消失）" class="btn-plain" style="min-height:2.5rem;font-size:12px">放弃这一世</button>';
  h += '</div>';
  return h;
}
function bindRestPanel(run) {
  if (S.panel !== "rest") return;
  document.getElementById("btn-rest").addEventListener("click", function () {
    var r = S.run;
    var paid = r.silver >= 12;
    /* v7：客栈只回体力、不回气血——伤只能靠疗伤丹养 */
    applyOutcome({
      text: paid ? "客栈里泡了个热水澡，又吃了顿热乎饭菜，精神回了大半——可身上的伤该疼还疼：客栈管饭管觉，不管疗伤。气血，只能靠疗伤丹一点点养回来。" : "银子不够住店，你在城隍庙凑合了一夜。干草硌人、夜里又冷，体力只缓过来一小半；伤更是一点没好——没丹药，伤就只能这么拖着。",
      silver: paid ? -12 : 0,
      stamina: (paid ? 65 : 35) + (r.talentId === "huichun" ? 25 : 0)
    }, true);
    S.panel = null;
    render();
  });
  var bp = document.getElementById("btn-pill");
  if (bp) bp.addEventListener("click", function () {
    var r = S.run;
    if (r.silver < 15 || r.pills >= 5) return;
    S.run = Object.assign({}, r, { silver: r.silver - 15, pills: r.pills + 1, log: ["在药铺买了一颗疗伤丹，揣进怀里。"].concat(r.log).slice(0, 40) });
    saveSoon(); render();
  });
  var be = document.getElementById("btn-eatpill");
  if (be) be.addEventListener("click", function () {
    var r = S.run;
    if (r.pills <= 0 || r.hp >= r.maxHp) return;
    /* 与战斗里服丹同一规则：回血 35%，药师学徒 50%，天赋「丹心妙手」再 +15% */
    var heal = Math.min(Math.round(r.maxHp * ((r.originId === "herbalist" ? 0.5 : 0.35) + (r.talentId === "danxin" ? 0.15 : 0))), r.maxHp - r.hp);
    S.run = Object.assign({}, r, { pills: r.pills - 1, hp: r.hp + heal, log: ["休整时服下一颗疗伤丹，盘膝调息，气血回升（+" + heal + "）。"].concat(r.log).slice(0, 40) });
    saveSoon(); render();
  });
  var bw = document.getElementById("btn-weapon");
  if (bw) bw.addEventListener("click", function () {
    var r = S.run;
    var cost = weaponCost();
    if (!isFinite(cost) || r.silver < cost) return;
    S.run = Object.assign({}, r, { silver: r.silver - cost, weaponIdx: r.weaponIdx + 1, log: ["铁匠铺叮当一夜，你的新剑「" + (WEAPONS[r.weaponIdx + 1] ? WEAPONS[r.weaponIdx + 1].name : "宝剑") + "」出炉了。"].concat(r.log).slice(0, 40) });
    saveSoon(); render();
  });
  var br = document.getElementById("btn-retire");
  if (br) bindConfirm(br, function () {
    endRun(S.run, S.run.karma <= -30 ? "绿林枭雄" : "金盆洗手", "");
  });
  var ba = document.getElementById("btn-abandon");
  if (ba) bindConfirm(ba, function () {
    var r = S.run;
    endRun(r, "不知所踪", "某日之后，江湖再无人见过" + r.name + "。有人说他葬在了乱葬岗，有人说他改名换姓做了教书先生。");
  });
}

/* ================= 行动 ================= */
/* ================= v9.5：奇遇加权抽取 =================
   根因：奇遇原来是 22 个事件均匀抽，招揽（名声≥60 才入池）每抽只有约 1/20，
   而押镖赶路型玩家一局才抽 1–2 次事件，八章撞不见招揽是常态。
   改法：符合条件时招揽事件权重 ×5、授艺事件（未学时）权重 ×3，其余仍为 1；
   仍保留随机性，不改任何事件的触发条件与奖励数值。 */
function eventWeight(ev, run) {
  if(ev.id==="nemesis"&&run.formerSect&&run.chapter-run.sectLeftChapter<2)return 2;
  if(run.bloodSectJoined&&["local_tourney","lady_duel"].indexOf(ev.id)>=0)return 0.5;
  if (ev.id === "sect_invite") return 5;
  if (ev.id === "blood_invite") return 3;
  if (ev.id === "oldman" && !run.techLevels["qingyuan"]) return 3;
  if (ev.id === "manual" && !run.techLevels["luoying"]) return 3;
  if (ev.id === "jianzhong" && !run.techLevels["dugu"]) return 3;
  return 1;
}
function drawEventFor(run, lastId) {
  var avail = EVENTS.filter(function (e) { return !e.when || e.when(run); });
  if (!avail.length) return null;
  var pool = (lastId && avail.length > 1) ? avail.filter(function (e) { return e.id !== lastId; }) : avail;
  var total = 0, i;
  for (i = 0; i < pool.length; i++) total += eventWeight(pool[i], run);
  var x = rng() * total, ev = pool[pool.length - 1];
  for (i = 0; i < pool.length; i++) { x -= eventWeight(pool[i], run); if (x <= 0) { ev = pool[i]; break; } }
  return ev;
}
function doWander() {
  var run = S.run;
  if (!run || run.stamina < 10) return;
  S.run = Object.assign({}, run, { stamina: run.stamina - 10 });
  saveSoon();
  var ev = drawEventFor(S.run, S.lastEventId);
  if (!ev) return;
  S.lastEventId = ev.id;
  S.currentEvent = ev;
  S.pickedChoice = null;
  S.eventResult = null;
  S.screen = "event";
  render();
}

/* ================= v10.0：主动拜山 =================
   无声望门槛：投帖 20 两，入门试一场（敌方战力 = 本章普通敌，kind "disciple"，
   点到为止不致命）；赢了当场入派，输了/脱身本章不再试，下章再来。
   血刀门仍需侠义 ≤ −10；正派三派需侠义 > −20（与招揽同口径）。 */
var BAISHAN_DISCIPLES = {
  huashan: "华山弟子·林平舟",
  wudang: "武当弟子·宋青云",
  emei: "峨眉弟子·纪晓棠",
  xuedao: "血刀门弟子·厉血锋"
};
function renderBaishan() {
  var run = S.run;
  if (!run) { S.screen = "start"; return render(); }
  if (run.sectId) { S.screen = "main"; return render(); }
  var h = '<main class="wrap" style="padding-top:1rem">';
  h += chapterTabsHtml(run);
  h += '<div class="card" style="margin-top:.75rem"><h2 class="font-cal" style="margin:0;font-size:26px">投帖拜山</h2>' +
    '<p style="margin:.5rem 0 0;font-size:14px;line-height:1.8">不必等门派来招揽——你也可以主动上门投帖。拜帖 20 两，入门试一场：对手是该派一名普通弟子（本章战力），点到为止，<b>败了不死人</b>，输了下章再来。正派三派只收侠义不太差的人（侠义 > −20）；血刀门只收「有故事」的人（侠义 ≤ −10）。</p>' +
    '<p style="margin:.5rem 0 0;font-size:12px;color:var(--dim)">现银两 ' + run.silver + ' 两 · 侠义 ' + (run.karma > 0 ? "+" + run.karma : run.karma) + (run.baishanFailedChapter === (run.chapter || 0) ? ' · 本章已试过一次，下章再试' : '') + '</p></div>';
  h += '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.75rem">';
  SECTS.forEach(function (s) {
    var isXue = s.id === "xuedao";
    var karmaOk = isXue ? run.karma <= -10 : run.karma > -20;
    var tried = run.baishanFailedChapter === (run.chapter || 0);
    var poor = run.silver < 20;
    var joinOk=sectCanJoin(run,s.id);
    var dis = !karmaOk || tried || poor || !joinOk;
    var reason = !karmaOk ? (isXue ? "血刀门只收侠义 ≤ −10 的人（现 " + run.karma + "）" : "正派不收侠义 ≤ −20 的人（现 " + run.karma + "）") : !joinOk ? "叛门后三章禁入；入血刀门后不再收正派"
      : tried ? "本章已试过一次，下章再试"
      : poor ? "拜帖需 20 两（现 " + run.silver + " 两）" : "";
    var bn = SECT_BANNERS[s.id];
    h += '<div style="border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);padding:.75rem">' +
      (bn ? '<img src="' + bn + '" alt="' + esc(s.name) + '" onerror="this.style.display=\'none\'" style="width:100%;height:5rem;object-fit:cover;border-radius:6px;display:block" />' : '') +
      '<p style="margin:.5rem 0 0;font-size:16px;font-weight:600">' + s.name + ' <span style="margin-left:.25rem;font-size:12px;font-weight:400;color:var(--dim)">' + esc(s.master) + '</span></p>' +
      '<p style="margin:2px 0 0;font-size:12px;line-height:1.6;color:var(--dim)">' + s.desc + '</p>' +
      '<p style="margin:2px 0 0;font-size:12px;line-height:1.6;color:var(--dim)">入门试：与' + (BAISHAN_DISCIPLES[s.id] || "该派弟子") + '切磋一场（本章普通敌，点到为止）· ' + esc(combatPreviewText({ kind: "disciple", tier: rk(run), stakes: "friendly" }, run)) + '</p>' +
      '<button type="button" data-baishan="' + s.id + '"' + (dis ? " disabled" : "") + ' class="btn-accent" style="margin-top:.5rem;min-height:2.75rem;font-size:15px' + (dis ? ";opacity:.4" : "") + '">' + (dis ? reason : "投帖拜山（20 两）") + '</button></div>';
  });
  h += '</div>';
  h += '<button type="button" id="baishan-back" class="btn-plain" style="margin-top:.75rem;min-height:2.5rem;font-size:12px">先回主界面</button>';
  h += '</main>';
  app.innerHTML = h;
  app.querySelectorAll("[data-baishan]").forEach(function (b) {
    b.addEventListener("click", function () { doBaishanTrial(b.getAttribute("data-baishan")); });
  });
  document.getElementById("baishan-back").addEventListener("click", function () { S.screen = "main"; render(); });
}
function doBaishanTrial(sectId) {
  var run = S.run;
  if (!run || !sectCanJoin(run,sectId) || run.silver < 20) return;
  if (run.baishanFailedChapter === (run.chapter || 0)) return;
  var isXue = sectId === "xuedao";
  if (isXue ? run.karma > -10 : run.karma <= -20) return;
  S.run = Object.assign({}, run, { silver: run.silver - 20, log: ["你备下拜帖二十两，递上" + sectName(sectId) + "山门。知客道人接过帖子：「入门须过一试——请。」"].concat(run.log).slice(0, 40) });
  saveSoon();
  startCombat(
    {
      kind: "disciple", tier: rk(S.run), stakes: "friendly",
      enemyName: BAISHAN_DISCIPLES[sectId] || "该派弟子",
      title: "投帖拜山 · " + sectName(sectId),
      intro: "演武场上，" + (BAISHAN_DISCIPLES[sectId] || "该派弟子") + "抱拳相邀：「师弟请——点到为止。」",
      winText: "你胜了这一场！知客道人抚掌大笑：「好剑法——从今日起，你是" + sectName(sectId) + "弟子了。」",
      winSilver: 0, winFame: 3
    },
    "baishan",
    { baishanSect: sectId }
  );
}

var BANNERS = {
  duel: { src: "./assets/images/banner-duel.webp", alt: "水墨画：两名剑客在小镇擂台上对剑，红绸飘扬" },
  inn: { src: "./assets/images/banner-inn.webp", alt: "水墨画：路边茶棚客栈，旅人歇脚，马匹拴在一旁" },
  wild: { src: "./assets/images/banner-wild.webp", alt: "水墨画：剑客背影走在山道上，瀑布与群山在前" },
  tomb: { src: "./assets/images/banner-tomb.webp", alt: "水墨画：荒山上插满断剑残锋的剑冢，乌鸦盘旋" }
};
/* v10.0：四派横幅（S1–S4）与九本剑谱图标（M1–M9）——门派面板、拜山页、剑谱卡片用；图片缺失时 onerror 隐藏，不影响玩法 */
var SECT_BANNERS = {
  huashan: "./assets/images/banner-huashan.webp",
  wudang: "./assets/images/banner-wudang.webp",
  emei: "./assets/images/banner-emei.webp",
  xuedao: "./assets/images/banner-xuedao.webp"
};
var TECH_ICONS = {
  basic: "./assets/images/tech-basic.webp",
  qingyuan: "./assets/images/tech-qingyuan.webp",
  kuangfeng: "./assets/images/tech-kuangfeng.webp",
  taiji: "./assets/images/tech-taiji.webp",
  emei: "./assets/images/tech-emei.webp",
  luoying: "./assets/images/tech-luoying.webp",
  xueying: "./assets/images/tech-xueying.webp",
  dugu: "./assets/images/tech-dugu.webp",
  wanjian: "./assets/images/tech-wanjian.webp"
};
/* ================= v9.0：遭遇战预览（只给“必定开打”的按钮写胜算） =================
   推测性调用 resolve：两次极端随机数下都稳定返回同一场战斗，才算必定开打；
   看判定才可能开打的（虚张声势、劝阻之类），不写胜算，避免写错。
   resolve 是纯计算，不改存档、不耗随机数种子以外的状态。 */
function combatPreviewForChoice(ch, run) {
  try {
    var o0 = ch.resolve(run, luckBonus(), function () { return 0; });
    var o1 = ch.resolve(run, luckBonus(), function () { return 0.999999; });
    if (!o0 || !o1 || !o0.combat || !o1.combat) return null;
    if (o0.combat.kind !== o1.combat.kind || o0.combat.tier !== o1.combat.tier) return null;
    return o0.combat;
  } catch (e) { return null; }
}
/* v9.0：事件收起后页面上的重弹 pill */
function eventPillHtml() {
  var ev = S.currentEvent;
  if (!ev) return "";
  return '<button type="button" id="ev-pill" class="ev-pill">↩ 奇遇待续 · ' + esc(ev.title) + '</button>';
}
function bindEventPill() {
  var pill = document.getElementById("ev-pill");
  if (pill) pill.addEventListener("click", function () {
    S.eventMinimized = false;
    S.screen = "event";
    render();
  });
}
function renderEventMinimized() {
  var run = S.run;
  if (!run || !S.currentEvent) { S.eventMinimized = false; S.screen = "main"; return render(); }
  if (S.routePending && run.route) renderRoute(); else renderMain();
  /* renderRoute/renderMain 在收起状态下会自己补 pill，这里不再重复加 */
}

function doSectTask() {
  var run = S.run;
  if (!run || !run.sectId || run.stamina < 10) return;
  var roll = rng();
  S.run = Object.assign({}, run, { stamina: run.stamina - 10 });
  saveSoon();
  if (roll < 0.4) {
    startCombat({ kind: "disciple", tier: rankIdx(S.run.fame), stakes: "friendly", intro: "演武场上，师兄弟抱拳相邀——同门切磋，点到为止。", winText: "你胜了这一场，师父在旁微微颔首。", winFame: 3 }, "sect", { winContrib: 10 });
  } else if (roll < 0.75) {
    startCombat({ kind: "bandit", tier: rankIdx(S.run.fame), stakes: "normal", intro: "山下恶徒为祸乡里，师父命你下山除恶。", winText: "恶徒授首，乡民夹道相送。", winSilver: 12, winFame: 6 }, "sect", { winContrib: 15 });
  } else {
    applyOutcome({ text: "你护送一批香客平安抵达山门，一路无话，却也踏实。", silver: 20, contrib: 8, stamina: -10 }, true);
    render();
  }
}

function startTournament() {
  var run = S.run;
  if (!run || !run.roadDone || run.stamina < 20) return;
  /* v7：登华山之前，必须先逐个了结所有仇家——恩怨不清，论剑台不收 */
  if (Object.keys(run.enemies || {}).length > 0) {
    S.screen = "revenge";
    render();
    return;
  }
  S.run = Object.assign({}, run, { stamina: run.stamina - 20 });
  saveSoon();
  startCombat(
    { kind: "boss", tier: 6, stakes: "deadly", bossRush: true, intro: "华山之巅，群雄毕至。第一阵——「快剑」沈孤鸿，他的剑快得看不见出鞘。", winText: "沈孤鸿的快剑终究慢了一线。第一阵，胜！" },
    "tournament",
    { tourneyIdx: 0 }
  );
}

/* ================= v7：华山之前 · 复仇了结 =================
   第八章走完后、登华山论剑之前，所有仇家必须逐个生死战了结（段位 +1）；
   败了本世止步华山之前，传承只结算一半；清完才解锁论剑。 */
function renderRevenge() {
  var run = S.run;
  if (!run) { S.screen = "start"; return render(); }
  var names = Object.keys(run.enemies || {});
  var h = '<main class="wrap" style="padding-top:1rem">';
  h += chapterTabsHtml(run);
  h += '<div class="card" style="margin-top:.75rem;border-color:var(--accent)">' +
    '<h2 class="font-cal" style="margin:0;font-size:26px">华山之前 · 了结恩怨</h2>' +
    '<p style="margin:.5rem 0 0;font-size:14px;line-height:1.8">华山论剑的大门就在眼前——可你身后还拖着 ' + names.length + ' 段没了的恩怨。江湖规矩：<b>登华山之前，所有仇家必须逐个了结</b>，一个都不能留。每一场都是生死战，仇家这些日子也没闲着（段位 +1）；<b>败了，本世就止步华山之前，传承只结算一半</b>。清完所有仇家，论剑才解锁。</p>' +
    '<div style="margin-top:.5rem">' + barHtml(run.hp, run.maxHp, "var(--accent)", "气血", run.hp + " / " + run.maxHp) + '</div>' +
    '<p style="margin:.5rem 0 0;font-size:12px;line-height:1.6;color:var(--dim)">气血只能靠疗伤丹养（主界面「休整」里吃丹 / 买丹）；客栈只回体力不回血。伤没养好就上门寻仇，是拿命赌。</p></div>';
  if (names.length === 0) {
    h += '<div class="card" style="margin-top:.75rem"><p class="font-cal" style="margin:0;text-align:center;font-size:22px;color:var(--gold)">✦ 恩怨尽清 · 华山可登 ✦</p>' +
      '<p style="margin:.5rem 0 0;font-size:14px;line-height:1.7;color:var(--dim)">所有仇家都了结了，身后干干净净。回主界面，登华山论剑，连胜三杰，夺「天下第一」。</p></div>';
  } else {
    h += '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.5rem">';
    names.forEach(function (name) {
      var tier = run.enemies[name] != null ? run.enemies[name] : rankIdx(run.fame);
      var isZhao = name.indexOf("赵横") >= 0;
      var previewSpec = isZhao
        ? { kind: "boss", tier: tier + 1, stakes: "deadly", bossRush: true, enemyName: name, enemyStyle: "重" }
        : { kind: "duel", tier: tier + 1, stakes: "deadly", enemyName: name };
      h += '<div class="card-flat" style="padding:.75rem;display:flex;align-items:center;gap:.75rem">' +
        '<span class="action-tile" style="background:var(--accent)">仇</span>' +
        '<span style="flex:1;min-width:0"><span style="display:block;font-size:16px;font-weight:600">' + esc(name) + '</span>' +
        '<span style="display:block;font-size:12px;color:var(--dim)">段位约 ' + (tier + 1) + ' 段（复仇战 +1）· 生死战，败了本世止步华山之前</span>' +
        '<span style="display:block;margin-top:2px;font-size:12px;line-height:1.6;color:var(--gold)">⚔ ' + esc(combatPreviewText(previewSpec, run)) + '</span></span>' +
        '<button type="button" data-revenge="' + esc(name) + '" class="btn-accent" style="width:auto;flex-shrink:0;min-height:2.75rem;padding:0 1rem;font-size:15px;font-weight:600">上门了结</button></div>';
    });
    h += '</div>';
  }
  h += '<button type="button" id="rev-back" class="btn-plain" style="margin-top:.75rem;min-height:2.5rem;font-size:12px">先回主界面（养伤、吃丹，再回来）</button>';
  h += '</main>';
  app.innerHTML = h;
  app.querySelectorAll("[data-revenge]").forEach(function (b) {
    b.addEventListener("click", function () {
      var name = b.getAttribute("data-revenge");
      var r2 = S.run;
      if (!r2 || r2.enemies[name] === undefined) return;
      var tier = r2.enemies[name] != null ? r2.enemies[name] : rankIdx(r2.fame);
      var isZhao = name.indexOf("赵横") >= 0;
      startCombat(
        isZhao
          ? { kind: "boss", tier: tier + 1, stakes: "deadly", bossRush: true, enemyName: name, enemyStyle: "重", title: "复仇了结 · " + name, intro: "华山之前，你找上了门。赵横抡起九环大刀，刀风压得烛火乱晃——这些日子他也没闲着，刀比当年更沉。看清他抬刀的那一下，再挡不迟。", winText: "最后一刀落下，赵横的大刀脱手飞出。他怔了半晌，忽然抱拳：「我弟弟的事……是我没管教好。你的剑，我服。」这段恩怨，到此为止。", winSilver: 26, winFame: 10, clearEnemyOnWin: name }
          : { kind: "duel", tier: tier + 1, stakes: "deadly", enemyName: name, title: "复仇了结 · " + name, intro: "华山之前，你找上了门。「" + name + "」兵刃出鞘，恨意如火——他这些日子苦练不辍，就是在等你。这一战，不是你死就是我活。", winText: "刀光落定。你扶起重伤的他，留下一瓶金疮药——这段恩怨，到此为止。", winSilver: 22, winFame: 9, clearEnemyOnWin: name },
        "revenge"
      );
    });
  });
  document.getElementById("rev-back").addEventListener("click", function () { S.screen = "main"; render(); });
}

function escortPay(mult) {
  var run = S.run;
  if (!run) return 0;
  var pay = Math.round((26 + rankIdx(run.fame) * 9) * (mult == null ? 1 : mult));
  if (run.originId === "escort") pay = Math.round(pay * 1.25);
  if (run.talentId === "caoyun") pay = Math.round(pay * 1.2);
  if (run.enemies["龙门总镖头·龙在天"] !== undefined) pay = Math.round(pay * 0.5);
  if (run.allies.indexOf("龙门镖头·王铁山") >= 0) pay = Math.round(pay * 1.2);
  return pay;
}
function weaponCost() {
  var run = S.run;
  if (!run) return Infinity;
  var base = WEAPON_UPGRADE_COST[run.weaponIdx];
  if (base === undefined) return Infinity;
  return run.originId === "smith" ? Math.round(base * 0.7) : base;
}

/* ================= v6：江湖路（路线图 + 关卡签 + 过关门槛） ================= */
function chapterDaysLeft(run) {
  if (!run || typeof run.chapterDays !== "number") return 99;
  return run.chapterDays - (run.day - (run.chapterDay0 || 1));
}
function gateTrainThreshold(run) {
  return Math.max(20, 42 + (run.chapter || 0) * 2 - (S.meta.upgrades["jianxin"] || 0) * 8);
}
/* ================= v7.1：出关门槛按章节递进 =================
   第 1 章：任意一档镖送达 或 练剑达标，二选一即可出关（新手关，先放人进来）；
   第 2–3 章：任意档押镖送达 ＋ 练剑达标，两项都要过；
   第 4 章起：收紧到只认险镖送达，练剑不再替代，安稳 / 寻常镖只结镖银。
   所有写着门槛的地方（关口卡、路线页脚、步尽日志、押镖选档、结算文案）都走这里，不许各写各的。 */
function gateMode(run) {
  var c = run ? (run.chapter || 0) : 0;
  if (c <= 0) return "or";
  if (c <= 2) return "and";
  return "risky";
}
function gateAnyDone(run) { return (run.escortsAny || 0) >= 1; }
function gateRiskyDone(run) { return (run.escortsDone || 0) >= 1; }
function gateTrainIsDone(run) { return !!run.gateTrainDone; }
function gateMet(run) {
  var m = gateMode(run);
  if (m === "or") return gateAnyDone(run) || gateTrainIsDone(run);
  if (m === "and") return gateAnyDone(run) && gateTrainIsDone(run);
  return gateRiskyDone(run);
}
function gateTierCounts(run, tierId) {
  /* 这一档镖送达了，算不算进本章出关门槛 */
  return gateMode(run) === "risky" ? tierId === "risky" : true;
}
function gateProgressText(run) {
  var m = gateMode(run);
  if (m === "or") return "任意镖送达 " + Math.min(1, run.escortsAny || 0) + " / 1 趟 或 练剑达标（" + (gateTrainIsDone(run) ? "已达标 ✓" : "未达标") + "）——二选一即可出关";
  if (m === "and") return "任意镖送达 " + Math.min(1, run.escortsAny || 0) + " / 1 趟 ＋ 练剑达标（" + (gateTrainIsDone(run) ? "已达标 ✓" : "未达标") + "）——两项都要过才能出关";
  return "险镖送达 " + Math.min(1, run.escortsDone || 0) + " / 1 趟——本章起出关只认险镖";
}
function gateRuleText(run) {
  var m = gateMode(run);
  if (m === "or") return "第一章是新手关：任意一档镖送达，或练剑三剑达标，二选一就能出关——安稳镖也算数，不必一上来就拼险镖。";
  if (m === "and") return "本章门槛：任意一档镖送达一趟，再加练剑三剑达标，两项都过才能出关——哪一档镖都算数，不必拼险镖。";
  return "本章起门槛收紧：出关只认险镖送达——安稳镖、寻常镖送达只结镖银、不计趟数，练剑也替代不了。结算险镖半路的劫道者段位 +2，半路败北或弃镖即本世结束，传承只结算一半，没有重试。";
}
function chapterTabsHtml(run) {
  var cur = run.roadDone ? CHAPTERS.length : (run.chapter || 0);
  var chips = CHAPTERS.map(function (c, i) {
    var state = (run.roadDone || i < cur) ? "done" : i === cur ? "now" : "lock";
    var style = state === "done"
      ? "background:#2f6f5e;color:#fff;border-color:#2f6f5e"
      : state === "now"
        ? "background:var(--gold-bright);color:#4a3200;border-color:var(--gold);font-weight:700"
        : "background:var(--surface-2);color:var(--dim);border-color:var(--border);opacity:.7";
    return '<span style="display:inline-block;border:1px solid;border-radius:999px;padding:2px 8px;font-size:12px;' + style + '">' + (state === "done" ? "✓ " : "") + (i + 1) + "·" + esc(c.name) + '</span>';
  }).join("");
  return '<div style="display:flex;flex-wrap:wrap;gap:.375rem" aria-label="关卡进度">' + chips + '</div>';
}
function findRouteNode(route, id) {
  if (!route) return null;
  for (var i = 0; i < route.layers.length; i++) {
    for (var j = 0; j < route.layers[i].length; j++) {
      if (route.layers[i][j].id === id) return route.layers[i][j];
    }
  }
  return null;
}
function consumeRouteStep(nodeId) {
  var run = S.run;
  if (!run || !run.route) return;
  var rt = run.route;
  if (rt.visited.indexOf(nodeId) < 0) rt.visited.push(nodeId);
  rt.current = nodeId;
  rt.stepsLeft = Math.max(0, rt.stepsLeft - 1);
  if (rt.stepsLeft <= 0 && !run.gatePhase) {
    run.gatePhase = true;
    run.log = ["路线走完，步尽于此——本章出关门槛：" + gateProgressText(run) + "。"].concat(run.log).slice(0, 40);
    SFX.roadDone(); /* v8.7：路线走完音效 */
  }
  S.routeChoice = null;
  saveSoon();
}
function clearChapter() {
  var run = S.run;
  if (!run) return;
  sectSalary(run);
  run.sectTourneyStage=null;
  var ch = CHAPTERS[run.chapter || 0];
  run.escortsDone = 0; /* 新一章重新计门槛进度 */
  run.escortsAny = 0;
  run.gateTrainDone = false;
  run.road = null; /* v8：新一章重新选路 */
  run.route = null;
  run.shortcutUsed = false;
  S.shortcutPicking = false;
  if ((run.chapter || 0) >= CHAPTERS.length - 1) {
    run.roadDone = true;
    run.gatePhase = false;
    run.log = ["八章江湖路全部走完！「" + (ch ? ch.name : "") + "」已过——华山论剑的大门，自此为你敞开。"].concat(run.log).slice(0, 40);
    S.chapterMsg = "江湖路走完了！回主界面，登华山论剑，夺天下第一。";
    SFX.roadDone(); /* v8.7：八章走完音效 */
  } else {
    run.chapter = (run.chapter || 0) + 1;
    run.chapterDay0 = run.day;
    run.chapterDays = (CHAPTERS[run.chapter].days || 10) + (S.meta.upgrades["mingshi"] || 0) * 2;
    run.gatePhase = false; /* v8：路线在选路时生成 */
    run.log = ["过关！自此踏入第 " + (run.chapter + 1) + " 章「" + CHAPTERS[run.chapter].name + "」。"].concat(run.log).slice(0, 40);
    S.chapterMsg = "过关！第 " + (run.chapter + 1) + " 章「" + CHAPTERS[run.chapter].name + "」——新的路线已经铺开。";
    SFX.chapterClear(); /* v8.7：出关音效（五声音阶琶音） */
  }
  saveSoon();
}

/* ================= 调试模式（仅 ?debug=1 开启） ================= */
function debugJumpToChapter(idx) {
  var run = S.run;
  if (!run || !DEBUG_MODE) return;
  idx = Math.max(0, Math.min(CHAPTERS.length - 1, idx));
  if (idx === (run.chapter || 0)) { S.screen = "route"; render(); return; }
  S.gateEscort = false; S.gateTrain = false; S.escortJourney = null;
  if (idx >= CHAPTERS.length - 1) {
    /* 最后一章不能走 clearChapter（它会直接判路走完）：直接落到第 8 章 */
    run.chapter = idx;
    run.chapterDay0 = run.day;
    run.chapterDays = (CHAPTERS[idx].days || 10) + (S.meta.upgrades["mingshi"] || 0) * 2;
    run.escortsDone = 0; run.escortsAny = 0; run.gateTrainDone = false;
    run.route = genRoute(idx, !!run.sectId);
    run.gatePhase = false; run.roadDone = false;
    run.log = ["【调试】跳到第 " + (idx + 1) + " 章「" + CHAPTERS[idx].name + "」。"].concat(run.log).slice(0, 40);
  } else {
    run.chapter = idx - 1;
    clearChapter(); /* 进到目标章：生成新路线、重置本章门槛进度 */
    run.log = ["【调试】跳到第 " + (idx + 1) + " 章「" + CHAPTERS[idx].name + "」。"].concat(run.log).slice(0, 40);
  }
  run.road = "guan"; /* 调试跳章不走选路，默认官道 */
  if (!run.route) run.route = genRoute(idx, !!run.sectId, "guan");
  run.shortcutUsed = false;
  saveSoon();
  S.screen = "route"; render();
}
function debugBoost() {
  var run = S.run;
  if (!run || !DEBUG_MODE) return;
  S.run = Object.assign({}, run, { hp: run.maxHp, stamina: 100, silver: run.silver + 200, pills: Math.min(9, run.pills + 3), log: ["【调试】满血满体，银两 +200，疗伤丹 +3。"].concat(run.log).slice(0, 40) });
  saveSoon(); render();
}
function debugGateDone() {
  var run = S.run;
  if (!run || !DEBUG_MODE) return;
  run.escortsDone = 1; run.escortsAny = 1; run.gateTrainDone = true;
  if (run.route) run.route.stepsLeft = 0;
  run.gatePhase = true;
  run.log = ["【调试】本章门槛已达成，可直接出关。"].concat(run.log).slice(0, 40);
  saveSoon(); render();
}

/* ================= v8：选路与捷径 ================= */
function chooseRoad(roadId) {
  var run = S.run;
  if (!run || run.road) return;
  S.routeFeedback = null;
  var road = ROADS.filter(function (r) { return r.id === roadId; })[0] || ROADS[0];
  run.road = road.id;
  run.route = genRoute(run.chapter || 0, !!run.sectId, road.id);
  run.shortcutUsed = false;
  S.shortcutPicking = false;
  run.log = ["这一章你选了「" + road.name + "」——" + road.desc].concat(run.log).slice(0, 40);
  S.chapterMsg = "";
  saveSoon();
  S.screen = "route"; render();
}
function applyShortcutSkip(steps) {
  var run = S.run;
  if (!run || !run.route) return;
  var rt = run.route;
  var curLayer = 0;
  rt.layers.forEach(function (layer, li) { layer.forEach(function (nd) { if (nd.id === rt.current) curLayer = li; }); });
  var targetLayer = Math.min(rt.layers.length - 1, curLayer + steps);
  for (var li = curLayer + 1; li <= targetLayer; li++) {
    rt.layers[li].forEach(function (nd) { if (rt.visited.indexOf(nd.id) < 0) rt.visited.push(nd.id); });
  }
  var targetNodes = rt.layers[targetLayer] || [];
  if (targetNodes.length > 0) rt.current = targetNodes[Math.floor(rng() * targetNodes.length)].id;
  rt.stepsLeft = Math.max(0, rt.stepsLeft - steps);
  run.shortcutUsed = true;
  if (rt.stepsLeft <= 0 && !run.gatePhase) {
    run.gatePhase = true;
    run.log = ["抄近路走完最后一段，路线到头了——本章出关门槛：" + gateProgressText(run) + "。"].concat(run.log).slice(0, 40);
    SFX.roadDone(); /* v8.7：捷径走完最后一段音效 */
  } else {
    run.log = ["抄近路连过 " + steps + " 段路，只耗了 1 日。"].concat(run.log).slice(0, 40);
  }
  saveSoon();
}
function applyShortcutCost(kind) {
  var run = S.run;
  if (!run || !run.route || run.shortcutUsed || (run.route.stepsLeft || 0) < 2 || run.gatePhase) return;
  S.shortcutPicking = false;
  if (kind === "stamina") {
    if (run.stamina < 20) return;
    run.stamina -= 20; run.day += 1;
    run.log = ["你抄了条近路，翻山越岭累得够呛（体力 -20）。"].concat(run.log).slice(0, 40);
    applyShortcutSkip(2);
  } else if (kind === "silver") {
    if (run.silver < 30) return;
    run.silver -= 30; run.day += 1;
    run.log = ["你花 30 两买通了守路人，抄了条近路。"].concat(run.log).slice(0, 40);
    applyShortcutSkip(2);
  } else if (kind === "fight") {
    startCombat({ kind: "duel", tier: Math.min(6, (run.chapter || 0) + 1), stakes: "friendly", shortcut: true, intro: "近路口守着一位拦路高手——想抄近路，先过他这关！", winText: "强敌败退，近路通了。", winSilver: 20, winFame: 6 }, "route");
    return;
  } else return;
  saveSoon();
  S.screen = "route"; render();
}

function onRouteNode(nodeId) {
  var run = S.run;
  if (!run || !run.route || run.gatePhase || run.roadDone) return;
  if (S.eventMinimized && S.currentEvent) {
    S.chapterMsg = "先处理完待续的奇遇（点右下角「奇遇待续」），再走下一步。";
    render();
    return;
  }
  S.routeFeedback = null;
  var avail = run.route.edges[run.route.current] || [];
  if (avail.indexOf(nodeId) < 0) return;
  var node = findRouteNode(run.route, nodeId);
  if (!node) return;
  S.chapterMsg = "";
  if (node.type === "event") {
    var ev = drawEventFor(run, S.lastEventId);
    if (!ev) { S.routeChoice = { nodeId: nodeId, type: "train" }; render(); return; }
    S.lastEventId = ev.id;
    S.currentEvent = ev;
    S.pickedChoice = null;
    S.eventResult = null;
    S.routePending = nodeId;
    S.screen = "event";
    render();
    return;
  }
  S.routeChoice = { nodeId: nodeId, type: node.type };
  S.keepScroll = true;
  render();
}
function renderRoute() {
  var run = S.run;
  if (!run) { S.screen = "start"; return render(); }
  if (!run.route && run.road) { S.screen = "main"; return render(); }
  var ch = CHAPTERS[run.chapter || 0] || CHAPTERS[0];
  var rt = run.route || { stepsLeft: 0, layers: [], edges: {}, current: "start", visited: [] };
  var daysLeft = chapterDaysLeft(run);
  var h = '<main class="wrap" style="padding-top:1rem">';
  h += chapterTabsHtml(run);
  var routePicking = !run.road && !run.route; /* v8.9：每章开局选路前，顶部卡片用章节题图横幅代替 h2 标题行 */
  h += '<div class="card" style="margin-top:.75rem">' +
    (routePicking
      ? '<div style="position:relative;height:9rem;border-radius:var(--radius);overflow:hidden">' +
        '<img src="./assets/images/chapter-title.webp" alt="水墨山水章节题图" onerror="this.style.display=\'none\'" style="width:100%;height:100%;object-fit:cover;display:block" />' +
        '<div style="position:absolute;left:0;top:0;bottom:0;width:46%;display:flex;flex-direction:column;justify-content:center;padding-left:.75rem">' +
        '<span style="font-size:12px;color:var(--dim)">第 ' + ((run.chapter || 0) + 1) + ' 章</span>' +
        '<span class="font-cal" style="font-size:26px;line-height:1.2">' + esc(ch.name) + '</span></div>' +
        '<span class="ch-banner-ver">版本 ' + GAME_VERSION + '</span></div>'
      : '<div style="display:flex;align-items:baseline;justify-content:space-between;gap:.5rem">' +
        '<h2 class="font-cal" style="margin:0;font-size:26px">第 ' + ((run.chapter || 0) + 1) + ' 章 · ' + esc(ch.name) + '</h2>' +
        '<span style="flex-shrink:0;font-size:12px;color:var(--gold)">版本 ' + GAME_VERSION + '</span></div>') +
    '<p style="margin:.5rem 0 0;font-size:14px;line-height:1.7;color:var(--dim)">' + esc(ch.intro) + '</p>' +
    '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.5rem">' +
    barHtml(run.hp, run.maxHp, "var(--accent)", "气血", run.hp + " / " + run.maxHp) +
    barHtml(run.stamina, 100, "var(--gold)", "体力（本章预算）", run.stamina + " / 100") +
    '</div>' +
    '<p style="margin:.75rem 0 0;font-size:13px;line-height:1.7">' +
    (run.roadDone
      ? '<b>江湖路已走完</b>——华山论剑在等你。'
      : run.gatePhase
        ? '<b>路线已走完</b>，只剩过关门槛：' + gateProgressText(run) + ' · 本章限时余 <b style="color:var(--accent-ink)">' + daysLeft + ' 日</b>'
        : (!run.road && !run.route) ? '先选一条路，再上路——选了不能换。'
        : '走「' + esc(roadName(run)) + '」· 路线余 <b style="color:var(--gold)">' + rt.stepsLeft + ' 步</b> · 本章限时余 <b style="color:var(--accent-ink)">' + daysLeft + ' 日</b> · 每步耗体力 8、耗 1 日') +
    '</p></div>';
  if (S.chapterMsg) {
    h += '<p style="margin:.75rem 0 0;border:1px solid var(--gold);border-radius:var(--radius);background:var(--surface);padding:.75rem;font-size:14px;line-height:1.7" role="status">' + esc(S.chapterMsg) + '</p>';
  }
  if (S.routeFeedback) {
    h += '<p style="margin:.75rem 0 0;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);padding:.6rem .75rem;font-size:13px;line-height:1.7" role="status">「' + esc(S.routeFeedback.label) + '」→ ' + (S.routeFeedback.deltas.length > 0 ? esc(S.routeFeedback.deltas.join(" · ")) : "无变化") + '</p>';
  }
  if (run.roadDone) {
    h += '<div class="card" style="margin-top:.75rem"><p class="font-cal" style="margin:0;text-align:center;font-size:22px;color:var(--gold)">✦ 八章尽过 · 华山论剑已开 ✦</p>' +
      '<p style="margin:.5rem 0 0;font-size:14px;line-height:1.7;color:var(--dim)">八段路线、八道门槛，你都一步一步走过来了。回主界面，登华山之巅，连胜三杰，夺「天下第一」。</p></div>';
  } else if (!run.road && !run.route) {
    /* v8：选路——本章路线按选的路生成（老存档已有路线的不重选） */
    h += '<div class="card" style="margin-top:.75rem;border-color:var(--gold)">' +
      '<h3 class="font-cal" style="margin:0;font-size:22px">选一条路</h3>' +
      '<p style="margin:.5rem 0 0;font-size:14px;line-height:1.7;color:var(--dim)">第 ' + ((run.chapter || 0) + 1) + ' 章的路怎么走，开局就定下来——选了不能换，本章路线按这条路生成。</p>' +
      '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.5rem">' +
      ROADS.map(function (rd) {
        return '<button type="button" class="choice-btn" data-road="' + rd.id + '" style="border-color:var(--gold)"><span style="font-size:16px;font-weight:600">' + esc(rd.name) + ' · ' + esc(rd.tag) + '</span><span style="display:block;margin-top:2px;font-size:12px;color:var(--dim)">' + esc(rd.desc) + ' ' + esc(rd.hint) + '</span></button>';
      }).join("") + '</div></div>';
  } else if (run.gatePhase) {
    var gm = gateMode(run);
    var gMet = gateMet(run);
    h += '<div class="card" style="margin-top:.75rem;border-color:var(--gold)">' +
      '<h3 class="font-cal" style="margin:0;font-size:22px">过关门槛</h3>' +
      '<p style="margin:.5rem 0 0;font-size:14px;line-height:1.7">路线走完不算过关——<b>' + gateProgressText(run) + '</b>。' + gateRuleText(run) + '</p>' +
      '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.5rem">' +
      '<button type="button" id="gate-escort" class="action-row"><span class="action-tile" style="background:#5b8c5a">镖</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">押镖过关</span><span style="display:block;font-size:12px;color:var(--dim)">' + (gm === "risky" ? "接一趟险镖送达才算过关（险镖送达 " + Math.min(1, run.escortsDone || 0) + " / 1 趟）；安稳 / 寻常镖只赚银两" : "任意一档镖送达都算数（已送达 " + Math.min(1, run.escortsAny || 0) + " / 1 趟）") + '</span></span></button>' +
      (gm !== "risky" ? '<button type="button" id="gate-train" class="action-row"><span class="action-tile" style="background:var(--gold)">剑</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">练剑验关</span><span style="display:block;font-size:12px;color:var(--dim)">瀑布下出三剑，修为合计 ≥ ' + gateTrainThreshold(run) + ' 即达标（' + (gateTrainIsDone(run) ? "已达标 ✓" : "尚未达标") + '）；没到线即闯关失败，本世结束</span></span></button>' : '') +
      '<button type="button" id="gate-exit" class="btn-accent font-cal"' + (gMet ? "" : " disabled") + ' style="min-height:3.25rem;font-size:20px;letter-spacing:.3em;text-indent:.3em' + (gMet ? "" : ";opacity:.45") + '">' + (gMet ? "出 关 · 进下一章" : "出关（门槛未达成）") + '</button>' +
      '</div></div>';
  } else {
    /* 邻接路线图：分层节点 + 连线，金边可点、灰线不可点、未走作废 */
    var W = 340, lh = 78, top = 30;
    var pos = {};
    rt.layers.forEach(function (layer, li) {
      layer.forEach(function (nd, ni) {
        var x = layer.length === 1 ? W / 2 : (W / (layer.length + 1)) * (ni + 1);
        pos[nd.id] = { x: x, y: top + li * lh, layer: li };
      });
    });
    var svgH = top * 2 + (rt.layers.length - 1) * lh;
    var availIds = rt.edges[rt.current] || [];
    var curLayer = pos[rt.current] ? pos[rt.current].layer : 0;
    var svg = '<svg viewBox="0 0 ' + W + ' ' + svgH + '" style="width:100%;height:auto;display:block" role="img" aria-label="本章路线图">';
    Object.keys(rt.edges).forEach(function (from) {
      (rt.edges[from] || []).forEach(function (to) {
        var p1 = pos[from], p2 = pos[to];
        if (!p1 || !p2) return;
        var passed = rt.visited.indexOf(from) >= 0 && rt.visited.indexOf(to) >= 0;
        var open = from === rt.current;
        svg += '<line x1="' + p1.x + '" y1="' + p1.y + '" x2="' + p2.x + '" y2="' + p2.y + '" stroke="' + (passed ? "#2f6f5e" : open ? "var(--gold)" : "var(--border)") + '" stroke-width="' + (passed || open ? 2.5 : 1.5) + '"' + (passed || open ? "" : ' stroke-dasharray="4 4" opacity=".7"') + ' />';
      });
    });
    rt.layers.forEach(function (layer) {
      layer.forEach(function (nd) {
        var p = pos[nd.id];
        var isCur = nd.id === rt.current;
        var isVisited = rt.visited.indexOf(nd.id) >= 0;
        var isAvail = availIds.indexOf(nd.id) >= 0;
        var isDead = !isCur && !isVisited && !isAvail && p.layer <= curLayer + 1 && !(p.layer === curLayer + 1);
        var fill = isCur ? "var(--gold-bright)" : isVisited ? "#2f6f5e" : isAvail ? "var(--surface)" : "var(--surface-2)";
        var stroke = isAvail ? "var(--gold)" : isVisited ? "#2f6f5e" : "var(--border)";
        var tcol = isCur ? "#4a3200" : isVisited ? "#fff" : isAvail ? "var(--text)" : "var(--dim)";
        var nm = ROUTE_NODE_NAMES[nd.type] || "路口";
        svg += '<g' + (isAvail ? ' data-node="' + nd.id + '" style="cursor:pointer"' : '') + ' opacity="' + (isDead ? ".4" : "1") + '">' +
          '<circle cx="' + p.x + '" cy="' + p.y + '" r="17" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (isAvail || isCur ? 3 : 1.5) + '" />' +
          '<text x="' + p.x + '" y="' + (p.y + 5) + '" text-anchor="middle" font-size="14" font-weight="700" fill="' + tcol + '">' + esc(nm.charAt(0)) + '</text>' +
          '<text x="' + p.x + '" y="' + (p.y + 30) + '" text-anchor="middle" font-size="10" fill="var(--dim)">' + esc(nm) + (isCur ? "（你在这）" : isVisited ? "（已过）" : isDead ? "（已作废）" : "") + '</text></g>';
      });
    });
    svg += '</svg>';
    h += '<div class="card" style="margin-top:.75rem"><h3 class="font-cal" style="margin:0;font-size:22px">路线图</h3>' +
      '<p style="margin:.25rem 0 0;font-size:12px;line-height:1.6;color:var(--dim)">只能点与你当前节点有连线相邻的下一层节点（金边可点）；没走的节点就此作废，不能回头，不能重刷。</p>' +
      '<div style="margin-top:.5rem">' + svg + '</div>';
    if (!S.routeChoice) {
      h += '<div style="margin-top:.5rem;display:flex;flex-direction:column;gap:.5rem">';
      availIds.forEach(function (id) {
        var nd = findRouteNode(rt, id);
        if (!nd) return;
        h += '<button type="button" class="choice-btn" data-node="' + id + '" style="border-color:var(--gold)"><span style="font-size:16px;font-weight:600">下一步 → ' + esc(ROUTE_NODE_NAMES[nd.type] || "路口") + '</span><span style="display:block;margin-top:2px;font-size:12px;color:var(--dim)">' + (nd.type === "event" ? "随机奇遇，福祸难料" : "点开看这一节点的两个选择") + '</span></button>';
      });
      h += '</div>';
    }
    if (S.routeChoice) {
      var cNode = findRouteNode(rt, S.routeChoice.nodeId);
      var choices = routeNodeChoices(S.routeChoice.type, run);
      h += '<div style="margin-top:.75rem;border-top:1px dashed var(--border);padding-top:.75rem">' +
        '<p class="font-cal" style="margin:0;font-size:20px">' + esc(cNode ? (ROUTE_NODE_NAMES[cNode.type] || "路口") : "路口") + '</p>' +
        '<p style="margin:.25rem 0 0;font-size:12px;color:var(--dim)">选定即算走完这一步（体力 -8 · 一日），不能反悔。</p>' +
        '<div style="margin-top:.5rem;display:flex;flex-direction:column;gap:.5rem">';
      choices.forEach(function (c2, i) {
        var lockReason = c2.lock ? c2.lock(run) : null;
        var preview = !lockReason ? combatPreviewForChoice(c2, run) : null;
        h += '<button type="button" class="choice-btn" data-rchoice="' + i + '"' + (lockReason ? " disabled" : "") + ' style="' + (lockReason ? "opacity:.45;" : "") + '">' +
          '<span style="font-size:16px;font-weight:600">' + esc(c2.label) + '</span>' +
          (lockReason
            ? '<span style="display:block;margin-top:2px;font-size:12px;color:var(--accent-ink)">条件不足：' + esc(lockReason) + '</span>'
            : (c2.hint ? '<span style="display:block;margin-top:2px;font-size:12px;color:var(--dim)">' + esc(c2.hint) + '</span>' : '')) +
          (preview ? '<span style="display:block;margin-top:2px;font-size:12px;line-height:1.6;color:var(--gold)">⚔ ' + esc(combatPreviewText(preview, run)) + '</span>' : '') +
          '</button>';
      });
      h += '</div></div>';
    }
    /* v8：捷径——每章一次，跳过 2 步只耗 1 日 */
    if (!run.shortcutUsed && rt.stepsLeft >= 2 && !S.routeChoice) {
      if (!S.shortcutPicking) {
        h += '<div style="margin-top:.75rem;border-top:1px dashed var(--border);padding-top:.75rem"><button type="button" class="choice-btn" data-shortcut style="border-color:var(--gold)"><span style="font-size:16px;font-weight:600">走捷径 · 跳过 2 步</span><span style="display:block;margin-top:2px;font-size:12px;color:var(--dim)">每章只能走一次。跳过两段路只耗 1 日，但要先付代价。</span></button></div>';
      } else {
        h += '<div style="margin-top:.75rem;border-top:1px dashed var(--border);padding-top:.75rem"><p class="font-cal" style="margin:0;font-size:20px">走捷径，跳过 2 步</p><p style="margin:.25rem 0 0;font-size:12px;color:var(--dim)">只耗 1 日，代价三选一：</p><div style="margin-top:.5rem;display:flex;flex-direction:column;gap:.5rem">' +
          '<button type="button" class="choice-btn" data-shortcut-cost="stamina"' + (run.stamina < 20 ? " disabled" : "") + ' style="' + (run.stamina < 20 ? "opacity:.45;" : "") + '"><span style="font-size:16px;font-weight:600">翻山越岭（体力 -20）</span>' + (run.stamina < 20 ? '<span style="display:block;margin-top:2px;font-size:12px;color:var(--accent-ink)">条件不足：需要体力 20（现 ' + run.stamina + '）</span>' : '<span style="display:block;margin-top:2px;font-size:12px;color:var(--dim)">累是累了点，路是真近了</span>') + '</button>' +
          '<button type="button" class="choice-btn" data-shortcut-cost="silver"' + (run.silver < 30 ? " disabled" : "") + ' style="' + (run.silver < 30 ? "opacity:.45;" : "") + '"><span style="font-size:16px;font-weight:600">买通守路人（银两 -30）</span>' + (run.silver < 30 ? '<span style="display:block;margin-top:2px;font-size:12px;color:var(--accent-ink)">条件不足：需要银两 30 两（现 ' + run.silver + ' 两）</span>' : '<span style="display:block;margin-top:2px;font-size:12px;color:var(--dim)">有钱能使鬼推磨，何况是条近路</span>') + '</button>' +
          '<button type="button" class="choice-btn" data-shortcut-cost="fight"><span style="font-size:16px;font-weight:600">迎战拦路强敌</span><span style="display:block;margin-top:2px;font-size:12px;color:var(--dim)">比本章寻常对手高一档。赢了跳过 2 步，输了只跳过 1 步，点到为止不致命</span></button>' +
          '<button type="button" class="btn-plain" data-shortcut-cancel style="min-height:2.5rem;font-size:12px">算了，不抄近路</button></div></div>';
      }
    }
    h += '</div>';
  }
  h += '<button type="button" id="route-back" class="btn-plain" style="margin-top:.75rem;min-height:2.5rem;font-size:12px">回主界面</button>';
  h += '<p style="margin:.25rem 0 0;text-align:center;font-size:12px;color:var(--dim)">本章门槛：' + gateProgressText(run) + ' · 版本 ' + GAME_VERSION + '</p>';
  h += '</main>';
  /* v9.3：更新公告抽屉只留开始页，路线屏不再挂（竖签已彻底去掉） */
  app.innerHTML = h;
  app.querySelectorAll("[data-node]").forEach(function (el) {
    el.addEventListener("click", function () { onRouteNode(el.getAttribute("data-node")); });
  });
  app.querySelectorAll("[data-rchoice]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!S.run || !S.routeChoice) return;
      var chs = routeNodeChoices(S.routeChoice.type, S.run);
      var choice = chs[Number(b.getAttribute("data-rchoice"))];
      if (!choice || (choice.lock && choice.lock(S.run))) return;
      var nodeId = S.routeChoice.nodeId;
      var outcome = choice.resolve(S.run, luckBonus(), rng);
      if (outcome.combat) {
        var spec = outcome.combat;
        var oc = Object.assign({}, outcome); delete oc.combat;
        consumeRouteStep(nodeId);
        var okc = applyOutcome(oc, false, -8);
        if (!okc) return;
        S.routeFeedback = null;
        var nd0 = findRouteNode(S.run.route, nodeId);
        spec.title = nd0 ? (ROUTE_NODE_NAMES[nd0.type] || "路线遭遇") : "路线遭遇";
        startCombat(spec, "route");
        return;
      }
      consumeRouteStep(nodeId);
      var before = snapshotRun(S.run);
      var ok = applyOutcome(outcome, true, -8);
      if (!ok) return;
      S.routeFeedback = { label: choice.label, deltas: diffChips(before, S.run) };
      S.screen = "route";
      render();
    });
  });
  var ge = document.getElementById("gate-escort");
  if (ge) ge.addEventListener("click", function () {
    S.chapterMsg = "";
    S.gateEscort = true;
    S.escortTier = null;
    S.screen = "escort";
    render();
  });
  var gt = document.getElementById("gate-train");
  if (gt) gt.addEventListener("click", function () {
    S.chapterMsg = "";
    S.gateTrain = true;
    S.screen = "train";
    render();
  });
  var gx = document.getElementById("gate-exit");
  if (gx) gx.addEventListener("click", function () {
    if (!S.run || !gateMet(S.run)) return;
    S.chapterMsg = "";
    clearChapter();
    S.screen = "route";
    render();
  });
  document.getElementById("route-back").addEventListener("click", function () { S.routeFeedback = null; S.screen = "main"; render(); });
  app.querySelectorAll("[data-road]").forEach(function (b) { b.addEventListener("click", function () { chooseRoad(b.getAttribute("data-road")); }); });
  app.querySelectorAll("[data-shortcut]").forEach(function (b) { b.addEventListener("click", function () { S.shortcutPicking = true; S.keepScroll = true; render(); }); });
  app.querySelectorAll("[data-shortcut-cancel]").forEach(function (b) { b.addEventListener("click", function () { S.shortcutPicking = false; render(); }); });
  app.querySelectorAll("[data-shortcut-cost]").forEach(function (b) { b.addEventListener("click", function () { applyShortcutCost(b.getAttribute("data-shortcut-cost")); }); });
  if (S.eventMinimized && S.currentEvent) { app.insertAdjacentHTML("beforeend", eventPillHtml()); bindEventPill(); } /* v9.0：收起的奇遇在各屏都可重弹 */
}

/* ================= 事件界面 =================
   v9.0：事件改成盖在身后页面（路线图/主界面）之上的弹窗——
   顶部拖动手柄可把弹窗拖开看身后路线，右上角 × 收起后页面右下角留一个
   「奇遇待续」pill 点开重弹；收起期间路线节点点不动（先处理完奇遇）。
   选完的反馈标签改成真实前后对比（diffChips），只显示真正变了的项。 */
function renderEvent() {
  var ev = S.currentEvent;
  var run = S.run;
  if (!ev || !run) { S.screen = "main"; return render(); }
  if (S.eventMinimized) return renderEventMinimized();
  if (S.routePending && run.route) renderRoute(); else renderMain();
  var drag = S.eventDrag || { x: 0, y: 0 };
  var h = '<div class="ev-overlay" id="ev-overlay"><div class="ev-backdrop"></div>' +
    '<div class="ev-card" id="ev-card" style="transform:translate(' + drag.x + 'px,' + drag.y + 'px)">' +
    '<div class="ev-drag" id="ev-drag"><span>⋮⋮ 按住拖动，可看身后</span><button type="button" id="ev-min" aria-label="收起奇遇">×</button></div>';
  if (ev.banner && BANNERS[ev.banner]) {
    h += '<img src="' + BANNERS[ev.banner].src + '" alt="' + esc(BANNERS[ev.banner].alt) + '" onerror="this.style.display=\'none\'" class="banner-in" style="height:9rem;width:100%;object-fit:cover;display:block" />';
  }
  h += '<div style="padding:1rem">' +
    '<h2 class="font-cal" style="margin:0;font-size:30px">' + esc(ev.title) + '</h2>' +
    '<p style="margin:.75rem 0 0;font-size:15px;line-height:1.7">' + esc(ev.text) + '</p>';
  if (S.eventResult) {
    var o = S.eventResult.outcome;
    h += '<div class="slash-in" style="margin-top:1.25rem;border:1px solid var(--gold);border-radius:var(--radius);background:var(--surface-2);padding:1rem" role="status">';
    if (o.learnTech || o.intentUp || o.joinSect) {
      h += '<p class="font-cal" style="margin:0;text-align:center;font-size:24px;color:var(--gold)">' +
        (o.learnTech ? "✦ 习得《" + esc(technique(o.learnTech).name) + "》 ✦" : o.joinSect ? "✦ 入" + esc(sectName(o.joinSect)) + " ✦" : "✦ 剑意精进 ✦") + '</p>';
    }
    h += '<p style="margin:.25rem 0 0;font-size:15px;line-height:1.7">' + esc(o.text) + '</p>';
    if (o.check) h += '<p style="margin:.5rem 0 0;border-radius:6px;background:rgba(0,0,0,.05);padding:.375rem .5rem;font-size:12px;color:var(--dim)">' + esc(o.check) + '</p>';
    h += '<div style="margin-top:.75rem;display:flex;flex-wrap:wrap;gap:.375rem">';
    S.eventResult.deltas.forEach(function (d) {
      h += '<span style="border:1px solid var(--border);border-radius:999px;background:var(--surface);padding:2px .5rem;font-size:12px">' + esc(d) + '</span>';
    });
    h += '</div>' +
      '<button type="button" id="ev-continue" class="btn-accent" style="margin-top:1rem;min-height:3.25rem;font-size:16px;font-weight:600">继续赶路</button></div>';
  } else {
    h += '<div style="margin-top:1.25rem;display:flex;flex-direction:column;gap:.5rem">';
    ev.choices.forEach(function (ch, i) {
      if (ch.when && !ch.when(run)) return; /* v10.0：带 when 的选项（如第 3 章限定的「观瀑悟落英」）不满足时不显示，data-choice 仍用原下标 */
      var lockReason = ch.lock ? ch.lock(run) : null;
      var picked = S.pickedChoice === ch.label;
      var disabled = !!lockReason || (S.pickedChoice !== null && !picked);
      var preview = (!lockReason && !disabled) ? combatPreviewForChoice(ch, run) : null;
      h += '<button type="button" class="choice-btn" data-choice="' + i + '" aria-pressed="' + picked + '"' + (disabled ? " disabled" : "") +
        ' style="' + (picked ? "border-color:var(--accent);background:color-mix(in srgb, var(--accent) 10%, var(--surface-2));box-shadow:0 0 0 1px var(--accent);" : "") + (disabled ? "opacity:.45;" : "") + '">' +
        '<span style="font-size:16px;font-weight:600">' + (picked ? "✓ " : "") + esc(ch.label) + '</span>' +
        (lockReason
          ? '<span style="display:block;margin-top:2px;font-size:12px;color:var(--accent-ink)">条件不足：' + esc(lockReason) + '</span>'
          : (ch.hint ? '<span style="display:block;margin-top:2px;font-size:12px;color:var(--dim)">' + esc(ch.hint) + '</span>' : '')) +
        (preview ? '<span style="display:block;margin-top:2px;font-size:12px;line-height:1.6;color:var(--gold)">⚔ ' + esc(combatPreviewText(preview, run)) + '</span>' : '') +
        '</button>';
    });
    h += '<p style="margin:.25rem 0 0;text-align:center;font-size:12px;color:var(--dim)">江湖无悔——选定之后，不能回头。</p></div>';
  }
  h += '</div></div></div>';
  app.insertAdjacentHTML("beforeend", h);

  /* 收起与拖动：只认标题栏的拖动，弹窗里的按钮照常点 */
  var card = document.getElementById("ev-card");
  var dragHandle = document.getElementById("ev-drag");
  var minBtn = document.getElementById("ev-min");
  minBtn.addEventListener("click", function () {
    S.eventMinimized = true;
    S.eventDrag = null;
    render();
  });
  dragHandle.addEventListener("pointerdown", function (e) {
    if (e.target === minBtn || minBtn.contains(e.target)) return;
    e.preventDefault();
    var startX = e.clientX, startY = e.clientY;
    var base = S.eventDrag || { x: 0, y: 0 };
    var rect = card.getBoundingClientRect();
    var minX = -(rect.width - 120), maxX = window.innerWidth - 120;
    var minY = -300, maxY = Math.max(0, window.innerHeight - 200);
    var cur = { x: base.x, y: base.y };
    var moved = false;
    function onMove(ev2) {
      var dx = ev2.clientX - startX, dy = ev2.clientY - startY;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 6) return;
      moved = true;
      cur.x = Math.max(minX, Math.min(maxX, base.x + dx));
      cur.y = Math.max(minY, Math.min(maxY, base.y + dy));
      card.style.transform = "translate(" + cur.x + "px," + cur.y + "px)";
    }
    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (moved) S.eventDrag = cur;
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  });

  if (S.eventResult) {
    document.getElementById("ev-continue").addEventListener("click", function () {
      var er = S.eventResult;
      if (er && er.event.followup && S.run) {
        S.run = Object.assign({}, S.run, { log: ["【传闻】" + er.event.followup].concat(S.run.log).slice(0, 40) });
        saveSoon();
      }
      S.eventResult = null;
      S.currentEvent = null;
      S.pickedChoice = null;
      S.eventMinimized = false;
      S.eventDrag = null;
      if (S.routePending) {
        /* 这场奇遇是路线上的一步：回路线图，步数照算 */
        consumeRouteStep(S.routePending);
        S.routePending = null;
        S.screen = "route";
      } else if (S.eventReturn === "route") {
        /* v9.5：押镖送达后触发的招揽，关口流程在路线图上——看完回路线图 */
        S.eventReturn = null;
        S.screen = "route";
      } else {
        S.screen = "main";
      }
      render();
    });
    return;
  }
  app.querySelectorAll("[data-choice]").forEach(function (b) {
    b.addEventListener("click", function () {
      var choice = ev.choices[Number(b.getAttribute("data-choice"))];
      if (!S.run || !choice || S.pickedChoice) return; /* 选定即锁死，不能回退 */
      if (choice.lock && choice.lock(S.run)) return;
      S.pickedChoice = choice.label;
      if (ev.id === "sect_invite") { S.run.sectInviteOffered = true; save(); } /* v10.0 F2：招揽在答复时才落盘（同步 save，当场写盘）——弹层中刷新不再丢招揽；押镖送达处不再提前置位 */
      var outcome = choice.resolve(S.run, luckBonus(), rng);
      if (outcome.combat) {
        var spec = outcome.combat;
        var oc = Object.assign({}, outcome); delete oc.combat;
        spec.title = ev.title; /* v7：结算卡标题用奇遇名（前辈考较 / 师门问罪 / 溪边结友…） */
        S.currentEvent = null;
        S.pickedChoice = null;
        S.eventMinimized = false;
        S.eventDrag = null;
        var ok = applyOutcome(oc, false, -10);
        if (!ok) return;
        startCombat(spec, "event");
        return;
      }
      var before = snapshotRun(S.run);
      var ok2 = applyOutcome(outcome, true, -10);
      if (!ok2) return; /* 这一世已结束 */
      S.eventResult = { event: ev, outcome: outcome, deltas: diffChips(before, S.run) };
      S.keepScroll = true;
      render();
    });
  });
}

/* ================= 结算界面 ================= */
function renderEnd() {
  var info = S.endInfo;
  if (!info) { S.screen = "start"; return render(); }
  var r = info.run;
  var h = '<section class="wrap" style="padding-top:1rem">' +
    '<div style="border:2px solid var(--border);border-radius:var(--radius);background:var(--surface);padding:1.25rem;text-align:center;box-shadow:inset 0 2px 8px rgba(0,0,0,.08)">' +
    '<p class="font-cal" style="margin:0;font-size:20px;color:var(--gold)">' + (info.ending === "天下第一" ? "✦ 仙 籍 ✦" : "✦ 碑 文 ✦") + '</p>' +
    '<h2 class="font-cal" style="margin:.25rem 0 0;font-size:36px">' + esc(r.name) + '</h2>' +
    '<p style="margin:.25rem 0 0;font-size:14px;color:var(--dim)">' + esc(originName(r.originId)) + '出身 · ' + esc(info.ending) + '</p>' +
    (info.cause && (info.ending === "战死" || info.ending === "闯关失败" || info.ending === "止步华山") ? '<p style="margin:.75rem auto 0;max-width:28rem;border:1px solid var(--accent);border-radius:var(--radius);background:color-mix(in srgb, var(--accent) 10%, transparent);padding:.75rem;text-align:left;font-size:15px;line-height:1.7"><b style="color:var(--accent-ink)">死因：</b>' + esc(info.cause) + '<br><span style="font-size:12px;color:var(--dim)">死于第 ' + ((r.chapter || 0) + 1) + ' 章「' + esc((CHAPTERS[r.chapter || 0] || {}).name || "") + '」· 气血 ' + r.hp + ' / ' + r.maxHp + ' · 名声 ' + r.fame + '</span></p>' : '') +
    '<p style="margin:1rem auto 0;max-width:28rem;white-space:pre-line;text-align:left;font-size:15px;line-height:2">' + esc(info.epitaph) + '</p>' +
    '<div style="margin-top:1rem;display:flex;justify-content:center;gap:1rem;font-size:14px;color:var(--dim)">' +
    '<span>胜 ' + r.duelsWon + ' 阵</span><span>斩敌 ' + r.kills + '</span><span>剑意「' + esc(INTENT_NAMES[r.intent] || "") + '」</span></div>' +
    '<p style="margin:.75rem 0 0;font-size:14px;color:var(--gold)">本世留下传承点 <b>+' + info.legacy + '</b>（现有 ' + S.meta.legacy + '）</p>' +
    (info.partial ? '<p style="margin:.25rem 0 0;font-size:12px;color:var(--accent-ink)">闯关失败——传承只结算一半。下一世，换一条路线规划再来。</p>' : '') + '</div>' +
    '<div style="margin-top:1rem;display:flex;flex-direction:column;gap:.5rem">' +
    '<button type="button" id="btn-copy" style="min-height:3rem;width:100%;border:1px solid var(--gold);border-radius:var(--radius);background:var(--surface);font-size:16px;color:var(--text)">' + (S.copied ? "已复制，去晒战绩吧" : "复制碑文 · 晒战绩") + '</button>' +
    '<button type="button" id="btn-again" class="btn-accent font-cal" style="min-height:3.5rem;font-size:24px;letter-spacing:.4em;text-indent:.4em">再 入 江 湖</button>' +
    '<button type="button" id="btn-tostart2" class="btn-plain" style="min-height:2.75rem;font-size:14px">回主界面（看看传承阁）</button>' +
    '</div></section>';
  app.innerHTML = h;
  document.getElementById("btn-copy").addEventListener("click", function () { copyText(info.epitaph); });
  document.getElementById("btn-again").addEventListener("click", function () { S.createRerolls=2+(S.meta.upgrades.rerolls||0);S.createTalents=drawTalents();S.passivePrompted=false;S.passivePicking=null;S.screen = "create"; render(); });
  document.getElementById("btn-tostart2").addEventListener("click", function () { S.screen = "start"; render(); });
}

function copyText(text) {
  function done() { S.copied = true; render(); setTimeout(function () { S.copied = false; if (S.screen === "end") render(); }, 2500); }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, function () { fallback(); });
  } else fallback();
  function fallback() {
    var ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (e) {}
    document.body.removeChild(ta);
  }
}
