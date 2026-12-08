"use strict";
/* ================= v8.9：对阵闪屏 =================
   只做展示：Boss 战前一张全屏对阵图（擂台背景 + 透明立绘 + 引文），
   点「出剑迎战」才进战斗。数值、玩法、存档、音效一律不动。
   闪屏与战斗首条战报同为 spec.intro，是刻意保留的连续性（闪屏引文 → 开打同一句）。 */
var VERSUS_PORTRAITS = {
  "zhao-heng": "./assets/images/zhao-heng.webp",
  "shen-gu-hong": "./assets/images/shen-gu-hong.webp",
  "pei-qian-jun": "./assets/images/pei-qian-jun.webp",
  "liu-fei-yan": "./assets/images/liu-fei-yan.webp"
};
var VERSUS_TOURNEY_FILES = ["shen-gu-hong", "pei-qian-jun", "liu-fei-yan"];

/* 有立绘返回 { file, name, context }，否则返回 null（直接开打）。
   赵横：kind "boss" 且 enemyName 含“赵横”；三杰：source "tournament"，按 tourneyIdx 取名（ENEMY_NAMES.boss）。
   押镖成名高手是 kind "elite"，无立绘。 */
function versusPortraitFor(spec, source, extra) {
  if (!spec || spec.kind !== "boss") return null;
  extra = extra || {};
  if (source === "tournament") {
    var idx = extra.tourneyIdx || 0;
    if (idx < 0 || idx > 2) return null;
    return { file: VERSUS_TOURNEY_FILES[idx], name: (ENEMY_NAMES.boss || [])[idx] || "", context: "华山论剑 · 第 " + (idx + 1) + " 阵" };
  }
  if (spec.enemyName && spec.enemyName.indexOf("赵横") >= 0) {
    return { file: "zhao-heng", name: spec.enemyName, context: source === "revenge" ? "复仇了结" : "仇家寻仇" };
  }
  return null;
}

/* v9.0：对阵闪屏轮换机制小贴士——本游戏没有加载屏（首屏秒开是红线），
   闪屏是开打前唯一等人看的等待画面：每 4 秒换一条真实机制提示，带计数，
   让提示看得清、轮得动；离开闪屏即停，不留野定时器。 */
var vsTipTimer = null;
function renderVersus() {
  var v = S.versus;
  /* 防御：刷新后 S.versus 不存在（不入存档），不死屏，回主界面 / 开始屏 */
  if (!v || !v.portrait) { S.versus = null; S.screen = S.run ? "main" : "start"; return render(); }
  if (vsTipTimer) { clearInterval(vsTipTimer); vsTipTimer = null; }
  var p = v.portrait;
  var tipIdx = Math.floor(rng() * MECHANIC_TIPS.length);
  var h = '<section class="vs-shell"><div class="vs-inner">' +
    '<p class="vs-context">' + esc(p.context) + '</p>' +
    '<img class="vs-portrait" src="' + VERSUS_PORTRAITS[p.file] + '" alt="' + esc(p.name) + '立绘" onerror="this.style.display=\'none\'" />' +
    '<h2 class="font-cal vs-name">' + esc(p.name) + '</h2>' +
    (v.spec.intro ? '<p class="vs-quote">' + esc(v.spec.intro) + '</p>' : '') +
    '<p class="vs-tip" id="vs-tip"><span class="vs-tip-tag">机制小贴士 <span id="vs-tip-n">' + (tipIdx + 1) + ' / ' + MECHANIC_TIPS.length + '</span></span><span id="vs-tip-text">' + esc(MECHANIC_TIPS[tipIdx]) + '</span></p>' +
    '<button type="button" id="vs-fight" class="btn-accent font-cal vs-fight">出剑迎战</button>' +
    '</div></section>';
  app.innerHTML = h;
  vsTipTimer = setInterval(function () {
    var textEl = document.getElementById("vs-tip-text");
    var nEl = document.getElementById("vs-tip-n");
    var tipEl = document.getElementById("vs-tip");
    if (!textEl || !nEl || !tipEl) { clearInterval(vsTipTimer); vsTipTimer = null; return; }
    tipIdx = (tipIdx + 1) % MECHANIC_TIPS.length;
    textEl.textContent = MECHANIC_TIPS[tipIdx];
    nEl.textContent = (tipIdx + 1) + " / " + MECHANIC_TIPS.length;
    tipEl.classList.remove("slash-in");
    void tipEl.offsetWidth;
    tipEl.classList.add("slash-in");
  }, 4000);
  document.getElementById("vs-fight").addEventListener("click", function () { enterVersusCombat(); });
}

function enterVersusCombat() {
  var v = S.versus;
  if (!v) { S.screen = S.run ? "main" : "start"; return render(); }
  if (vsTipTimer) { clearInterval(vsTipTimer); vsTipTimer = null; }
  S.versus = null;
  SFX.click();
  startCombatNow(v.spec, v.source, v.extra);
}
