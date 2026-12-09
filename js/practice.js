"use strict";
/* ================= 瀑布练剑（时机点按） ================= */
function renderTrain() {
  var run = S.run;
  if (!run) { S.screen = "start"; return render(); }
  var results = [];
  var center = 30 + rng() * 40;
  var lastText = S.gateTrain
    ? "过关练剑——本章门槛：" + gateProgressText(run) + "；练剑这一项要验关成绩（原始三剑合计） ≥ " + gateTrainThreshold(run) + "，天命/剑骨加成只算进奖励修为、不算进验关成绩。达不到线，本世就到此为止。出三剑，看能劈开几分水流。三剑都劈出 30 分（金心），收功时有 50% 概率剑意精进一级。"
    : S.freeTrain
      ? "论剑在即，瀑布之下再磨一磨剑——这是论剑前的临阵磨枪：只加修为，不验关，打得差也不死人。出三剑，看能劈开几分水流。三剑都劈出 30 分（金心），收功时有 50% 概率剑意精进一级。"
      : "瀑布如练，你提剑走入水幕之下。出三剑，看能劈开几分水流。三剑都劈出 30 分（金心），收功时有 50% 概率剑意精进一级。";
  var busy = false;
  var breakText=run.intent>=5?"剑意已达最高层。":qualifiedIntentBreak(run)?"三剑均30分时，本层确定突破（两门剑法达3层，每真实剑意层一次）。":"三剑均30分时，剑意突破概率 "+(S.meta.upgrades.embers>=2?75:50)+"%。";
  lastText=lastText.replace("三剑都劈出 30 分（金心），收功时有 50% 概率剑意精进一级。",breakText);
  var staminaCost = run.originId === "village" ? 14 : 20;

  var h = '<section class="wrap" style="padding-top:1rem"><div class="card">' +
    '<h2 class="font-cal" style="margin:0;font-size:24px">瀑布练剑</h2>' +
    '<p id="train-msg" style="margin:.5rem 0 0;min-height:3rem;font-size:15px;line-height:1.7">' + esc(lastText) + '</p>' +
    '<div class="needle-track" style="margin-top:.5rem" aria-hidden="true">' +
    '<div id="train-hit" style="position:absolute;top:0;bottom:0;background:var(--gold);opacity:.25"></div>' +
    '<div id="train-crit" style="position:absolute;top:0;bottom:0;background:var(--gold-bright);opacity:.8"></div>' +
    '<div id="train-needle" class="needle"></div>' +
    '<span id="train-fb" class="fb-chip" style="display:none"></span>' +
    '<span id="train-gain" class="dmg-float" style="display:none;position:absolute;right:.5rem;top:2px;font-size:16px;font-weight:900;color:var(--gold-bright)"></span></div>' +
    '<p id="train-count" style="margin:.375rem 0 0;text-align:center;font-size:12px;color:var(--dim)"></p>' +
    '<div id="train-actions"></div>' +
    '</div></section>';
  app.innerHTML = h;

  var needleEl = document.getElementById("train-needle");
  var hitEl = document.getElementById("train-hit");
  var critEl = document.getElementById("train-crit");
  var msgEl = document.getElementById("train-msg");
  var countEl = document.getElementById("train-count");
  var actEl = document.getElementById("train-actions");
  var fbEl = document.getElementById("train-fb");
  var gainEl = document.getElementById("train-gain");

  var speed = 0.19 * (run.talentId === "jifeng" ? 0.85 : 1);
  var needle = trackAnim(makeNeedle(speed, "pingpong"));
  function paintZones() {
    hitEl.style.left = (center - 13) + "%"; hitEl.style.width = "26%";
    critEl.style.left = (center - 5) + "%"; critEl.style.width = "10%";
  }
  function paintCount() {
    countEl.textContent = "第 " + Math.min(3, results.length + 1) + " 剑 / 共 3 剑 · 红针入金心时点按出剑，出剑后针会定住看结果" + (run.originId === "village" ? " · 山野体魄：收功只耗体力 14" : "");
  }
  paintZones(); paintCount();
  needle.start(function (p) { needleEl.style.left = "calc(" + p + "% - 1px)"; });

  function showTap() {
    actEl.innerHTML = '<button type="button" id="train-tap" class="big-btn" style="margin-top:.75rem" aria-label="出剑练剑">出 剑</button>';
    var btn = document.getElementById("train-tap");
    btn.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      if (results.length >= 3 || busy) return;
      busy = true;
      needle.stop();
      var d = Math.abs(needle.pos - center);
      var gain = 7, text = "剑锋被水流带偏了。（+7 修为）", fbText = "偏出", fbCls = "fb-miss";
      if (d <= 5) { gain = 30; text = "一剑断流！水幕被生生劈开一线。（+30 修为）"; fbText = "一剑断流！"; fbCls = "fb-crit"; }
      else if (d <= 13) { gain = 16; text = "剑势稳住了，水花四溅。（+16 修为）"; fbText = "命中水幕"; fbCls = "fb-hit"; }
      fbEl.className = "fb-chip " + fbCls;
      void fbEl.offsetWidth;
      fbEl.className = "fb-chip fb-pop " + fbCls;
      fbEl.textContent = fbText;
      fbEl.style.display = "";
      if (gain >= 30) SFX.crit(); else if (gain >= 16) SFX.hit(); else SFX.miss(); /* v8.7：练剑出剑音效按命中质量 */
      gainEl.textContent = "+" + gain;
      gainEl.style.display = "";
      setTimeout(function () {
        busy = false;
        fbEl.style.display = "none";
        gainEl.style.display = "none";
        results.push(gain);
        msgEl.textContent = text;
        center = 26 + rng() * 48;
        needle.reset();
        paintZones(); paintCount();
        if (results.length >= 3) { showFinish(); return; }
        needle = trackAnim(makeNeedle(speed, "pingpong"));
        needle.start(function (p) { needleEl.style.left = "calc(" + p + "% - 1px)"; });
      }, 560);
    });
  }
  function showFinish() {
    needle.stop();
    var total = results.reduce(function (a, b) { return a + b; }, 0);
    /* v8.7：收功音效——验关通过响过关音，普通/闭关练完响小胜音；验关失败不响，收功时 endRun 会响败音 */
    if (S.gateTrain) { if (total >= gateTrainThreshold(run)) SFX.gatePass(); }
    else SFX.win();
    var shown = swordProgReward(run, Math.round(total * fate.trainMult));
    var gateLine = "";
    if (S.gateTrain) {
      var th = gateTrainThreshold(run);
      gateLine = total >= th
        ? '<p style="margin:0;text-align:center;font-size:14px;color:#3f6b3e">验关成绩 ' + total + '（原始三剑合计），过了达标线 ' + th + '——练剑这一项达标了！' + (gateMode(run) === "or" ? "第一章二选一，收功后回关口点「出关」即可进下一章。" : "收功后回关口，还差押镖送达一趟，两项齐了「出关」才会点亮。") + '</p>'
        : '<p style="margin:0;text-align:center;font-size:14px;color:var(--accent-ink)">验关成绩 ' + total + '（原始三剑合计），没到过关达标线 ' + th + '——收功即算闯关失败，本世结束，传承只结算一半。</p>';
    }
    actEl.innerHTML = '<div style="margin-top:.75rem;display:flex;flex-direction:column;gap:.5rem">' +
      '<p style="margin:0;text-align:center;font-size:14px">' + (S.freeTrain ? '三剑练完，剑术修为 <b>+' + shown + '</b>（三剑合计 ' + total + (shown !== total ? '，含天命/剑骨加成' : '') + '）——临阵磨枪，不验关' : '三剑练完，验关成绩 <b>' + total + '</b>（原始三剑合计）· 奖励修为 <b>' + shown + '</b>' + (shown !== total ? "（含天命/剑骨加成）" : "")) + '</p>' +
      gateLine +
      '<button type="button" id="train-done" class="btn-accent" style="min-height:3rem;font-size:16px;font-weight:600" disabled>' + (S.gateTrain ? "收功验剑（耗体力 " + staminaCost + "，过一日）" : "收功（耗体力 " + staminaCost + "，过一日）") + '</button>' +
      '<button type="button" id="train-cancel" class="btn-ghost" style="min-height:2.75rem;font-size:14px" disabled>' + (S.gateTrain ? "先不验，回门槛再想想" : "算了，先回去") + '</button></div>';
    setTimeout(function () {
      var d = document.getElementById("train-done"), c = document.getElementById("train-cancel");
      if (d) d.disabled = false;
      if (c) c.disabled = false;
    }, 700);
    document.getElementById("train-done").addEventListener("click", function () {
      var gain = Math.round(total * fate.trainMult);
      var credited = swordProgReward(run, gain);
      if (S.gateTrain) {
        var th2 = gateTrainThreshold(run);
        S.gateTrain = false;
        if (total >= th2) {
          var okG = applyOutcome({ text: "过关练剑，验关成绩 " + total + "（原始三剑合计），过了 " + th2 + " 的达标线。瀑布之下练剑一日，奖励修为 +" + credited + "（验关成绩 " + total + "，含加成后到账）。", swordProg: gain, stamina: run.originId === "village" ? -14 : -20, intentUp: attemptIntentBreak(S.run,results.every(function (g) { return g >= 30; }),rng) }, true);
          if (!okG) return;
          S.run.gateTrainDone = true;
          S.chapterMsg = gateMet(S.run)
            ? "练剑达标——本章门槛已全部达成，「出关」按钮点亮了，点它进下一章。"
            : "练剑达标 ✓——还差一项：" + gateProgressText(S.run) + "。";
          saveSoon();
          S.screen = "route";
          render();
          return;
        }
        endRun(S.run, "闯关失败", "练剑未达标——验关成绩 " + total + "（原始三剑合计），没到 " + th2 + " 的线。门槛不会为任何人放宽，这一关，没过去。", true);
        return;
      }
      var doneText = S.freeTrain ? "瀑布之下闭关一日，水落剑起，剑术修为 +" + credited + "。论剑之前，磨一剑是一剑。" : "瀑布之下练剑一日，水落剑起，剑术修为 +" + credited + "。";
      applyOutcome({ text: doneText, swordProg: gain, stamina: run.originId === "village" ? -14 : -20, intentUp: attemptIntentBreak(S.run,results.every(function (g) { return g >= 30; }),rng) }, true);
      S.freeTrain = false;
      S.screen = "main";
      render();
    });
    document.getElementById("train-cancel").addEventListener("click", function () {
      if (S.gateTrain) { S.gateTrain = false; S.screen = "route"; render(); return; }
      S.freeTrain = false;
      S.screen = "main";
      render();
    });
  }
  showTap();
}

