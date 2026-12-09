"use strict";
/* ================= 状态与本地存档 ================= */
var SAVE_KEY = "jianghu-jianke-link-save-v1";
var app = document.getElementById("app");

var S = {
  meta: defaultMeta(),
  run: null,
  chronicle: [],
  screen: "start",
  panel: null,
  currentEvent: null,
  combat: null,
  versus: null, /* v8.9：对阵闪屏进行中状态（不入存档，与 S.combat 同理） */
  endInfo: null,
  copied: false,
  showLegacy: false,
  showNotes: false,
  showChronicle: false, /* v9.3：开始页 C 版——历代剑客点开才展（不入存档） */
  showSettings: false, /* v9.3：开始页 C 版——设置点开才展音效三按钮（不入存档） */
  createName: NAME_POOL[Math.floor(rng() * NAME_POOL.length)] || "顾长风",
  createOrigin: "village",
  createTalents: [],
  createTalent: "",
  createRerolls: 2,
  pickedChoice: null,
  eventResult: null,
  keepScroll: false,
  lastEventId: "",
  escortTier: null,
  escortJourney: null, /* v7：押镖多段路的进行中状态（不入存档） */
  summary: null,       /* v7：战后结算卡内容 */
  summaryNext: null,   /* v7：结算卡「继续」后要执行的跳转 */
  routeChoice: null,
  routePending: null,
  eventReturn: null, /* v9.5：押镖送达后触发的招揽事件，看完回哪（"route" | "main"） */
  routeFeedback: null, /* v9.0：路线节点选择后的即时反馈（真实变化 chips 文本），显示在路线屏 */
  journeyFeedback: null, /* v9.0：押镖抉择后的即时反馈（真实变化），显示在镖路屏 */
  eventMinimized: false, /* v9.0：事件弹窗是否已收起（收起后页面右下角 pill 重弹） */
  eventDrag: null, /* v9.0：事件弹窗拖动偏移 {x, y}（不入存档） */
  gateEscort: false,
  gateTrain: false,
  freeTrain: false, /* v8.2：闭关练剑（八章走完后的自由练习），不验关 */
  epilogue: null, /* v8.4：天下第一篇进行中状态（入存档，刷新可恢复） */
  chapterMsg: ""
};
function drawTalents() {
  var pool = TALENTS.map(function (t) { return t.id; });
  var out = [];
  while (out.length < 3 && pool.length > 0) {
    var i = Math.floor(rng() * pool.length);
    out.push(pool[i]);
    pool.splice(i, 1);
  }
  return out.filter(Boolean);
}
S.createTalents = drawTalents();
var fate = fateForDate(todayStr());

function luckBonus() {
  var v = fate.luck + (S.meta.upgrades["fuyuan"] || 0) * 0.05;
  if (S.run) {
    v += S.run.allies.length * 0.02;
    if (S.run.originId === "scholar") v += 0.08;
    if (S.run.talentId === "fuxing") v += 0.08;
  }
  return v;
}

/* v8.4：存档写失败不再静默丢弃——给一个小提示条（5 秒自动消失），不弹大段技术报错。 */
function showSaveError() {
  try {
    if (!document || document.getElementById("save-error-tip")) return;
    var d = document.createElement("div");
    d.id = "save-error-tip";
    d.setAttribute("role", "status");
    d.style.cssText = "position:fixed;left:50%;bottom:1rem;transform:translateX(-50%);z-index:9999;max-width:92vw;background:#7a1f1f;color:#fff;border-radius:8px;padding:.6rem .9rem;font-size:13px;line-height:1.5;box-shadow:0 2px 12px rgba(0,0,0,.35)";
    d.textContent = "存档没能保存——浏览器存储不可用，刷新后这一世的进度可能丢失。";
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 5000);
  } catch (e) {}
}
function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ run: S.run, meta: S.meta, chronicle: S.chronicle, epilogue: S.epilogue || null, gameVersion: GAME_VERSION, versionRule: VERSION_RULE, versionNotes: VERSION_NOTES }));
    return true;
  } catch (e) { showSaveError(); return false; }
}
var saveTimer = null;
function saveSoon() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 300);
}
function load() {
  try {
    var raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    var parsed = JSON.parse(raw);
    if (parsed && parsed.meta) {
      S.meta = Object.assign(defaultMeta(), parsed.meta);
      normalizeTeamMeta(S.meta);
      if (Array.isArray(parsed.chronicle)) S.chronicle = parsed.chronicle;
      if (parsed.run && typeof parsed.run.name === "string") {
        var r = parsed.run;
        if (typeof r.karma !== "number") r.karma = 0;
        if (typeof r.talentId !== "string") r.talentId = "";
        if (!r.enemies || typeof r.enemies !== "object") r.enemies = {};
        if (!Array.isArray(r.allies)) r.allies = [];
        if (!r.bonds || typeof r.bonds !== "object") r.bonds = {};
        if (!ORIGINS.some(function (x) { return x.id === r.originId; })) r.originId = "village";
        /* v6 旧存档迁移：补上章节 / 路线字段，从当前日接着走第一章 */
        if (typeof r.chapter !== "number") r.chapter = 0;
        if (typeof r.chapterDay0 !== "number") r.chapterDay0 = r.day;
        if (typeof r.chapterDays !== "number") r.chapterDays = (CHAPTERS[r.chapter] ? CHAPTERS[r.chapter].days : 10) + (S.meta.upgrades["mingshi"] || 0) * 2;
        if (!r.route || !Array.isArray(r.route.layers)) r.route = genRoute(r.chapter, !!r.sectId);
        if (typeof r.gatePhase !== "boolean") r.gatePhase = false;
        if (typeof r.roadDone !== "boolean") r.roadDone = false;
        if (typeof r.escortsDone !== "number") r.escortsDone = 0; /* v7 旧存档迁移：险镖送达趟数 */
        if (typeof r.escortsAny !== "number") r.escortsAny = r.escortsDone; /* v7.1 旧存档迁移：任意档送达趟数 */
        if (typeof r.gateTrainDone !== "boolean") r.gateTrainDone = false;
        /* v10.0 旧存档迁移：青元残页与拜山失败章节（老存档从 0 开始攒，不追溯） */
        if (typeof r.qingyuanPages !== "number") r.qingyuanPages = 0;
        if (!r.qingyuanPagesGot || typeof r.qingyuanPagesGot !== "object") r.qingyuanPagesGot = {};
        if (r.baishanFailedChapter === undefined) r.baishanFailedChapter = null;
        S.run = normalizeTeamRun(r);
      }
      /* v8.4：恢复天下第一篇进度（仅 run 还在且已走完八章时）；非法值丢弃，不崩、不死档 */
      if (parsed.epilogue && S.run && S.run.roadDone && typeof validateEpilogue === "function") {
        var ep = validateEpilogue(parsed.epilogue);
        if (ep) { S.epilogue = ep; S.screen = "epilogue"; }
      }
    }
  } catch (e) { /* 存档损坏则从头开始 */ }
}

/* ================= 小工具 ================= */
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function barHtml(value, max, color, label, right) {
  var pct = clamp((value / Math.max(1, max)) * 100, 0, 100);
  return '<div><div class="bar-row"><span>' + esc(label) + '</span><span style="font-variant-numeric:tabular-nums">' + esc(right) + '</span></div>' +
    '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;background:' + color + '"></div></div></div>';
}
function dots(lvl, total) {
  var s = "";
  for (var i = 0; i < total; i++) s += i < lvl ? "●" : "○";
  return s;
}

/* 针：往返或单向扫动，返回控制器 */
function makeNeedle(speedPerMs, mode) {
  var n = { pos: 0, dir: 1, raf: 0, stopped: false };
  n.reset = function () { n.pos = 0; n.dir = 1; };
  n.start = function (onFrame) {
    var last = performance.now();
    var step = function (now) {
      if (n.stopped) return;
      var dt = Math.min(64, now - last);
      last = now;
      if (document.hidden) { n.raf = requestAnimationFrame(step); return; }
      var p = n.pos + n.dir * speedPerMs * dt;
      if (mode === "pingpong") {
        if (p >= 100) { p = 100 - (p - 100); n.dir = -1; }
        else if (p <= 0) { p = -p; n.dir = 1; }
      } else if (p > 100) p = 100;
      n.pos = p;
      onFrame(p, dt);
      if (!n.stopped) n.raf = requestAnimationFrame(step);
    };
    n.raf = requestAnimationFrame(step);
  };
  n.stop = function () { n.stopped = true; cancelAnimationFrame(n.raf); };
  return n;
}
var activeAnims = [];
function trackAnim(a) { activeAnims.push(a); return a; }
function stopAnims() {
  activeAnims.forEach(function (a) { try { a.stop(); } catch (e) {} });
  activeAnims = [];
}

/* 两段确认按钮：第一次点武装，第二次才执行 */
function bindConfirm(btn, onConfirm) {
  var armed = false, timer = null;
  var orig = btn.textContent;
  btn.addEventListener("click", function () {
    if (!armed) {
      armed = true;
      btn.textContent = btn.getAttribute("data-confirm") || "再点一次确认";
      timer = setTimeout(function () { armed = false; btn.textContent = orig; }, 3200);
      return;
    }
    if (timer) clearTimeout(timer);
    onConfirm();
  });
}

