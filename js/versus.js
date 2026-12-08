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

function renderVersus() {
  var v = S.versus;
  /* 防御：刷新后 S.versus 不存在（不入存档），不死屏，回主界面 / 开始屏 */
  if (!v || !v.portrait) { S.versus = null; S.screen = S.run ? "main" : "start"; return render(); }
  var p = v.portrait;
  var h = '<section class="vs-shell"><div class="vs-inner">' +
    '<p class="vs-context">' + esc(p.context) + '</p>' +
    '<img class="vs-portrait" src="' + VERSUS_PORTRAITS[p.file] + '" alt="' + esc(p.name) + '立绘" onerror="this.style.display=\'none\'" />' +
    '<h2 class="font-cal vs-name">' + esc(p.name) + '</h2>' +
    (v.spec.intro ? '<p class="vs-quote">' + esc(v.spec.intro) + '</p>' : '') +
    '<button type="button" id="vs-fight" class="btn-accent font-cal vs-fight">出剑迎战</button>' +
    '</div></section>';
  app.innerHTML = h;
  document.getElementById("vs-fight").addEventListener("click", function () { enterVersusCombat(); });
}

function enterVersusCombat() {
  var v = S.versus;
  if (!v) { S.screen = S.run ? "main" : "start"; return render(); }
  S.versus = null;
  SFX.click();
  startCombatNow(v.spec, v.source, v.extra);
}
