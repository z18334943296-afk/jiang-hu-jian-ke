"use strict";
/* ================= v8.7：程序合成音效（WebAudio，零音频文件） =================
   全部音效由振荡器滑音 + 滤波白噪组合而成，不加载任何音频文件。
   规则：加载时不建 AudioContext；首次用户手势同步创建并 resume；
   每次发声前检查 ctx.state === "running"，否则直接返回、不事后补播；
   静音、未解锁或 AudioContext 不可用时所有方法静默返回、绝不抛错。
   音效只是视觉反馈的补充，不替代任何视觉提示。
   v8.8 BGM：HTMLAudioElement 循环播放本地 Guzheng Morning（CC BY 3.0），
   与音效开关独立，音量共用弱/中/强三档；首次手势后淡入，切后台暂停。 */
var SFX = (function () {
  var KEY = "jianghu-jianke-audio-v1";
  var VOLUMES = [0.3, 0.6, 1.0]; /* 弱 / 中 / 强 */
  var VOL_NAMES = ["弱", "中", "强"];
  var MAX_NODES = 8;      /* 并发上限 */
  var THROTTLE_MS = 40;   /* 同音节流 */

  /* ---- 设置：独立 localStorage 键，不用游戏 SAVE_KEY，避免污染存档 ----
     v8.8：加 musicOn（音乐开/关，默认开），与音效开关独立；旧存档无此字段时默认开。 */
  var settings = { muted: false, vol: 1, musicOn: true }; /* 默认开音效，音量中，音乐开 */
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) {
      var p = JSON.parse(raw);
      if (p && typeof p.muted === "boolean") settings.muted = p.muted;
      if (p && typeof p.vol === "number" && isFinite(p.vol)) settings.vol = Math.max(0, Math.min(2, Math.floor(p.vol)));
      if (p && typeof p.musicOn === "boolean") settings.musicOn = p.musicOn;
    }
  } catch (e) {}
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) {}
  }
  function applyGain() {
    if (!master) return;
    try { master.gain.value = settings.muted ? 0 : VOLUMES[settings.vol]; } catch (e) {}
  }

  /* ---- BGM（v8.8）：HTMLAudioElement 循环播放本地文件 ----
     不用 WebAudio 解码整首（3.5MB 走 audio 元素最稳）；loop 开启；
     曲子首尾近静音，循环自然衔接；音量与音效共用弱/中/强三档，
     但开关与音效独立——静音只掐音效，不影响音乐。
     开音乐时从当前进度继续（暂停不断进度），淡入 1.2 秒；关音乐立即停，不留尾音。 */
  var bgm = null, bgmBroken = false, fadeTimer = null;
  var BGM_SRC = "./assets/audio/guzheng-morning.mp3";
  var BGM_FADE_MS = 1500; /* 首次启动淡入 */
  function bgmTargetVol() { return VOLUMES[settings.vol]; }
  function applyMusicVolume() {
    if (!bgm) return;
    try { bgm.volume = bgmTargetVol(); } catch (e) {}
  }
  function stopFade() { if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; } }
  /* 100ms 一步把音量从当前值斜到目标值；中途改音量/关音乐会先停掉淡入 */
  function fadeBgmTo(target, ms) {
    if (!bgm) return;
    stopFade();
    var start = 0;
    try { start = bgm.volume; } catch (e) {}
    if (!ms || ms <= 0 || Math.abs(target - start) < 0.01) { try { bgm.volume = target; } catch (e) {} return; }
    var steps = Math.max(1, Math.round(ms / 100));
    var i = 0;
    fadeTimer = setInterval(function () {
      i++;
      var v = start + (target - start) * (i / steps);
      try { bgm.volume = Math.max(0, Math.min(1, v)); } catch (e) {}
      if (i >= steps) stopFade();
    }, 100);
  }
  function startBgm(fadeMs) {
    if (!settings.musicOn || !unlocked || bgmBroken) return;
    if (!bgm) {
      try {
        bgm = new Audio(BGM_SRC);
        bgm.loop = true;
        bgm.preload = "auto";
        bgm.addEventListener("error", function () { bgmBroken = true; });
      } catch (e) { bgmBroken = true; return; }
    }
    if (fadeMs > 0) { try { bgm.volume = 0; } catch (e) {} }
    else applyMusicVolume();
    var p = null;
    try { p = bgm.play(); } catch (e) {}
    if (p && p.catch) p.catch(function () {});
    if (fadeMs > 0) fadeBgmTo(bgmTargetVol(), fadeMs);
  }
  function stopBgm() {
    stopFade();
    if (!bgm) return;
    try { bgm.pause(); } catch (e) {}
  }

  /* ---- 音频图：AudioContext → masterGain → DynamicsCompressor → destination ---- */
  var AC = (typeof window !== "undefined") ? (window.AudioContext || window.webkitAudioContext || null) : null;
  var ctx = null, master = null, noiseBuf = null;
  var unlocked = false;
  var active = 0;          /* 当前发声的层数 */
  var lastPlay = {};       /* 同音节流时间戳 */

  function ensureGraph() {
    if (!AC) return false;
    if (ctx) return true;
    try {
      ctx = new AC({ latencyHint: "interactive" });
      var comp = ctx.createDynamicsCompressor();
      master = ctx.createGain();
      applyGain();
      master.connect(comp);
      comp.connect(ctx.destination);
      var len = Math.max(1, Math.floor(ctx.sampleRate * 1));
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return true;
    } catch (e) { ctx = null; master = null; return false; }
  }
  function release() { active = Math.max(0, active - 1); }

  /* 音高抖动 ±10%：同一音效每次听起来略有不同，不机械 */
  function jit(f) { return Math.max(20, f * (0.9 + Math.random() * 0.2)); }

  /* 滑音振荡器一层：o = { f0, f1, dur, type, vol, at } */
  function tone(o) {
    if (!ctx || !master) return;
    var t0 = ctx.currentTime + (o.at || 0);
    var dur = Math.max(0.03, o.dur || 0.15);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(jit(o.f0), t0);
    if (o.f1 && o.f1 !== o.f0) osc.frequency.exponentialRampToValueAtTime(jit(o.f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.vol || 0.5), t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    active++;
    osc.onended = release;
    try { osc.start(t0); osc.stop(t0 + dur + 0.05); }
    catch (e) { release(); }
  }
  /* 滤波噪声一层：o = { dur, type, freq, q, vol, at } */
  function noise(o) {
    if (!ctx || !master || !noiseBuf) return;
    var t0 = ctx.currentTime + (o.at || 0);
    var dur = Math.max(0.03, o.dur || 0.1);
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    var flt = ctx.createBiquadFilter();
    flt.type = o.type || "bandpass";
    flt.frequency.value = o.freq || 1000;
    flt.Q.value = o.q || 1;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.vol || 0.3), t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(master);
    active++;
    src.onended = release;
    try { src.start(t0); src.stop(t0 + dur + 0.05); }
    catch (e) { release(); }
  }

  /* 发声门：静音 / 未解锁 / 图未建好 / 不在 running / 同音 40ms 内 / 并发满 8 层 → 静默跳过 */
  function gate(name) {
    if (settings.muted || !unlocked) return false;
    if (!ensureGraph() || !ctx || ctx.state !== "running") return false;
    var now = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    if (lastPlay[name] && now - lastPlay[name] < THROTTLE_MS) return false;
    if (active >= MAX_NODES) return false;
    lastPlay[name] = now;
    return true;
  }

  function unlock() {
    if (unlocked) {
      if (ctx && ctx.state === "suspended") { try { ctx.resume(); } catch (e) {} }
      /* 下一次手势：音乐开着、还没播起来（被后台暂停或之前没建）就接着播 */
      if (settings.musicOn && !bgmBroken && (!bgm || bgm.paused)) startBgm(800);
      return;
    }
    if (!AC || !ensureGraph()) return;
    try { if (ctx.state === "suspended") ctx.resume(); } catch (e) {}
    /* 静音引子：播一个采样静音，真正激活 iOS 音频通路 */
    try {
      var src = ctx.createBufferSource();
      src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      src.connect(master);
      src.start();
    } catch (e) {}
    unlocked = true;
    startBgm(BGM_FADE_MS); /* v8.8：首次手势后 BGM 淡入；音乐关着就不启动 */
  }

  /* 首次手势同步解锁：不插 await / setTimeout，iOS 才不会静默失败 */
  if (typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("pointerdown", unlock, true);
    document.addEventListener("keydown", unlock, true);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (ctx) { try { if (ctx.state === "running") ctx.suspend(); } catch (e) {} }
        if (bgm && !bgm.paused) { try { bgm.pause(); } catch (e) {} } /* v8.8：切后台停 BGM */
      } else {
        if (ctx) { try { if (ctx.state === "suspended") ctx.resume(); } catch (e) {} }
        /* v8.8：回来时音乐开着且已解锁就从当前进度继续，淡入 0.8 秒；失败等下一次手势 */
        if (settings.musicOn && unlocked && !bgmBroken && bgm && bgm.paused) startBgm(800);
      }
    });
  }

  /* ---- 对外 API：每个方法在不满足发声条件时静默返回、绝不抛错 ---- */
  var api = {
    unlock: unlock,
    isReady: function () { return !settings.muted && unlocked && !!ctx && ctx.state === "running"; },
    isMuted: function () { return settings.muted; },
    setMuted: function (m) { settings.muted = !!m; persist(); applyGain(); return settings.muted; },
    toggleMute: function () { return api.setMuted(!settings.muted); },
    volume: function () { return settings.vol; },
    volName: function () { return VOL_NAMES[settings.vol]; },
    setVolume: function (i) {
      settings.vol = Math.max(0, Math.min(2, Math.floor(i) || 0));
      persist(); applyGain();
      if (bgm) { stopFade(); applyMusicVolume(); } /* v8.8：三档音量同时管 BGM */
      return settings.vol;
    },
    cycleVolume: function () { return api.setVolume(settings.vol + 1 > 2 ? 0 : settings.vol + 1); },
    statusText: function () { return settings.muted ? "音效：关" : "音效：开 · " + VOL_NAMES[settings.vol]; },
    /* ---- BGM 开关（v8.8）：与音效开关独立，状态存同一独立键 ---- */
    isMusicOn: function () { return settings.musicOn; },
    setMusicOn: function (on) {
      settings.musicOn = !!on; persist();
      if (settings.musicOn) { if (unlocked) startBgm(1200); } /* 从当前进度继续，淡入 */
      else stopBgm(); /* 立即停，不留尾音 */
      return settings.musicOn;
    },
    toggleMusic: function () { return api.setMusicOn(!settings.musicOn); },
    musicStatusText: function () { return settings.musicOn ? "音乐：开" : "音乐：关"; },
    /* 只读快照：供自测与调试，不发声 */
    _state: function () {
      return { muted: settings.muted, vol: settings.vol, unlocked: unlocked,
        ctxState: ctx ? ctx.state : "none", active: active,
        hasAudioContext: !!AC,
        musicOn: settings.musicOn, bgmPaused: bgm ? bgm.paused : null,
        bgmTime: bgm ? bgm.currentTime : null, bgmBroken: bgmBroken };
    },
    _bgm: function () { return bgm; },

    /* 命中：正弦 180→70Hz 下滑闷响 + 带通噪声碎片 */
    hit: function () {
      if (!gate("hit")) return;
      tone({ f0: 180, f1: 70, dur: 0.18, type: "sine", vol: 0.9 });
      noise({ dur: 0.08, type: "bandpass", freq: 900, q: 1, vol: 0.25 });
    },
    /* 暴击：命中闷响 + 高音闪光 */
    crit: function () {
      if (!gate("crit")) return;
      tone({ f0: 220, f1: 60, dur: 0.22, type: "sine", vol: 0.9 });
      tone({ f0: 880, f1: 1320, dur: 0.12, type: "triangle", vol: 0.3 });
      noise({ dur: 0.08, type: "bandpass", freq: 1400, q: 1, vol: 0.25 });
    },
    /* 落空：短促低闷一下 */
    miss: function () {
      if (!gate("miss")) return;
      tone({ f0: 140, f1: 90, dur: 0.1, type: "sine", vol: 0.35 });
    },
    /* 格挡：三角波 2093/2960Hz 双音金属叮 */
    block: function () {
      if (!gate("block")) return;
      tone({ f0: 2093, dur: 0.12, type: "triangle", vol: 0.35 });
      tone({ f0: 2960, dur: 0.12, type: "triangle", vol: 0.3 });
    },
    /* 格挡核心：金属叮 + 借力闷响 */
    blockCore: function () {
      if (!gate("blockCore")) return;
      tone({ f0: 2093, dur: 0.12, type: "triangle", vol: 0.35 });
      tone({ f0: 2960, dur: 0.12, type: "triangle", vol: 0.3 });
      tone({ f0: 180, f1: 70, dur: 0.15, type: "sine", vol: 0.7 });
    },
    /* 受伤：低闷一击 + 低通噪声 */
    hurt: function () {
      if (!gate("hurt")) return;
      tone({ f0: 110, f1: 55, dur: 0.2, type: "sine", vol: 0.8 });
      noise({ dur: 0.12, type: "lowpass", freq: 400, vol: 0.3 });
    },
    /* 破防：锯齿 800→100Hz 下滑 + 噪声碎片 + 重闷响 */
    guardBreak: function () {
      if (!gate("guardBreak")) return;
      tone({ f0: 800, f1: 100, dur: 0.35, type: "sawtooth", vol: 0.6 });
      noise({ dur: 0.2, type: "bandpass", freq: 600, q: 1, vol: 0.35 });
      tone({ f0: 90, f1: 45, dur: 0.25, type: "sine", vol: 0.8 });
    },
    /* 胜：三音上行小调 */
    win: function () {
      if (!gate("win")) return;
      tone({ f0: 523, dur: 0.18, type: "sine", vol: 0.5 });
      tone({ f0: 659, dur: 0.18, type: "sine", vol: 0.5, at: 0.09 });
      tone({ f0: 784, dur: 0.22, type: "sine", vol: 0.5, at: 0.18 });
    },
    /* 败：三音下行 */
    lose: function () {
      if (!gate("lose")) return;
      tone({ f0: 392, dur: 0.22, type: "sine", vol: 0.5 });
      tone({ f0: 311, dur: 0.22, type: "sine", vol: 0.5, at: 0.12 });
      tone({ f0: 262, dur: 0.3, type: "sine", vol: 0.5, at: 0.24 });
    },
    /* 脱身：快速下滑 */
    fled: function () {
      if (!gate("fled")) return;
      tone({ f0: 600, f1: 200, dur: 0.25, type: "sine", vol: 0.5 });
    },
    /* 开战：低鼓 + 气流 */
    combatStart: function () {
      if (!gate("combatStart")) return;
      tone({ f0: 110, f1: 55, dur: 0.2, type: "sine", vol: 0.8 });
      noise({ dur: 0.15, type: "lowpass", freq: 800, vol: 0.25 });
    },
    /* 出关：五声音阶琶音 523→587→659→784→880Hz */
    chapterClear: function () {
      if (!gate("chapterClear")) return;
      var notes = [523, 587, 659, 784, 880];
      for (var i = 0; i < notes.length; i++) {
        tone({ f0: notes[i], dur: 0.2, type: "sine", vol: 0.45, at: i * 0.08 });
      }
    },
    /* 路走完：三音上行 */
    roadDone: function () {
      if (!gate("roadDone")) return;
      tone({ f0: 392, dur: 0.18, type: "sine", vol: 0.5 });
      tone({ f0: 523, dur: 0.18, type: "sine", vol: 0.5, at: 0.09 });
      tone({ f0: 659, dur: 0.22, type: "sine", vol: 0.5, at: 0.18 });
    },
    /* 过关：双音叮 */
    gatePass: function () {
      if (!gate("gatePass")) return;
      tone({ f0: 659, dur: 0.15, type: "sine", vol: 0.5 });
      tone({ f0: 880, dur: 0.2, type: "sine", vol: 0.5, at: 0.08 });
    },
    /* 回血：柔和上滑 */
    heal: function () {
      if (!gate("heal")) return;
      tone({ f0: 520, f1: 780, dur: 0.3, type: "sine", vol: 0.4 });
    },
    /* 点击：极短轻响 */
    click: function () {
      if (!gate("click")) return;
      tone({ f0: 1200, dur: 0.04, type: "triangle", vol: 0.25 });
    }
  };
  return api;
})();
