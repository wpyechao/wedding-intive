(function () {
  "use strict";
  document.addEventListener("gesturestart", function (e) { e.preventDefault(); }, { passive: false });
  var W = window.WEDDING || {};
  var isWeChat = /MicroMessenger/i.test(navigator.userAgent);
  var canvas = document.getElementById("gameCanvas");
  var ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  var VW = 420, VH = 640, GROUND_Y = 540, TILE = 40;
  var SPEED = 180, PAR_TIME = 25;
  var FLAG_X = 4050, CASTLE_X = 4190, WORLD_END = CASTLE_X + 65 + VW / 2;
  var FLAG_POLE_H = 280, FLAG_BONUS_MAX = 300;
  var JUMP_PEAK = 170, JUMP_DIST = 250, JUMP_AIR = 1.15;
  var RAMP_X = 3740, RAMP_W = 210, RAMP_H = 160;
  function gapSeg(gapStart, gapEnd) {
    return { type: "gap", gapStart: gapStart, gapEnd: gapEnd, x: gapStart };
  }
  function pipeSeg(x) {
    return { type: "pipe", x: x, w: 56 };
  }
  var segments = [gapSeg(750, 855), pipeSeg(1250), gapSeg(1750, 1865), gapSeg(2350, 2465), pipeSeg(2950), gapSeg(3450, 3565)];
  var gaps = segments.filter(function (s) { return s.type === "gap"; });
  var coins = [];
  function addCoinRow(x0, n, y, gapX) { for (var i = 0; i < n; i++) coins.push({ x: x0 + i * gapX, y: y, got: false }); }
  function addGapCoinArc(gap) {
    var start = gap.gapStart - 100;
    var us = [0.2, 0.36, 0.52, 0.68, 0.84];
    us.forEach(function (u) {
      var x = start + JUMP_DIST * u;
      var feetY = GROUND_Y - 4 * JUMP_PEAK * u * (1 - u);
      coins.push({ x: x, y: feetY - 42, got: false });
    });
  }
  gaps.forEach(addGapCoinArc);
  addCoinRow(220, 4, GROUND_Y - 46, 44);
  addCoinRow(930, 4, GROUND_Y - 46, 44);
  addCoinRow(1400, 3, GROUND_Y - 46, 44);
  addCoinRow(1990, 4, GROUND_Y - 46, 44);
  addCoinRow(2500, 3, GROUND_Y - 46, 44);
  addCoinRow(3120, 4, GROUND_Y - 46, 44);
  addCoinRow(3620, 3, GROUND_Y - 46, 44);
  var mushrooms = [
    { x: 1120, y: GROUND_Y - 22, got: false },
    { x: 2200, y: GROUND_Y - 22, got: false }
  ];
  var qBlocks = [520, 1580, 2720].map(function (x) {
    return { x: x, y: GROUND_Y - JUMP_PEAK - 85, bump: 0, used: false };
  });
  function groundExistsAt(x) {
    for (var i = 0; i < gaps.length; i++) if (x > gaps[i].gapStart + 4 && x < gaps[i].gapEnd - 4) return false;
    return true;
  }
  function surfaceYAt(x) {
    if (x >= RAMP_X && x < RAMP_X + RAMP_W) return GROUND_Y - RAMP_H * (x - RAMP_X) / RAMP_W;
    return GROUND_Y;
  }
  var PAL = { R: "#e7402e", S: "#ffcf9e", B: "#6b3a12", K: "#222222", U: "#2456d6", W: "#ffffff", Y: "#ffd23e", P: "#ff8fab", p: "#ff5d8f", G: "#2fae4e", V: "#dff3ff", O: "#d98a1b", N: "#f8b800", L: "#e05a7a",
    H: "#1a1a22", C: "#4c4c58", D: "#33333d", T: "#2c5747", F: "#46525f", Q: "#fff7ea", q: "#ecdcc8", E: "#ffd7e2", e: "#fff0f5", J: "#f19bb0" };
  // 新郎：黑短发刘海 + 细框眼镜 + 炭灰西装 + 白衬衫 + 墨绿领带（按婚纱照图1）
  var GROOM_BODY = [
    "...HHHHHH...",
    "..HHHHHHHH..",
    "..HHHHHHHH..",
    "..HHSSSSSH..",
    "..HSSSSSSH..",
    "..HSFFSFFS..",
    "..HSKSSKSS..",
    "...SSWWSS...",
    "..CCCCTCCC..",
    ".CCCCQTQCCC.",
    ".CCCCQTQCCC.",
    ".SWCCQTQCCWS",
    "..CCCCCCCC.."
  ];
  var GROOM_LEGS = {
    runA: ["...DDDDDD...", "..DDD..DDD..", ".HHHH...DDD.", ".HHH....HHHH"],
    runB: ["...DDDDDD...", "..DDD..DDD..", "..DDD..DDD..", ".HHHH..HHHH."],
    jump: ["...DDDDDD...", "..DDD..DDD..", ".HHHH..HHHH.", ".HHH....HHH."]
  };
  // 新娘：黑发低盘 + 珍珠耳坠 + 淡粉头纱（画面左侧）+ 白色抹胸蓬裙（按婚纱照图1）
  var BRIDE_BODY = [
    "....HHHH....",
    "...HHHHHH...",
    "EeHHHHHHHH..",
    "EeHHSSSSHH..",
    "EeHSSSSSSH..",
    "EeHSKSSKSH..",
    "EeHJSSSSJHW.",
    "EeHSSLLSSH..",
    ".EeHSSSSH...",
    "EeSSSSSSSS..",
    "EeSQQQQQQS..",
    "ESSQQQQQQSS.",
    ".SQQQQQQQQS."
  ];
  var BRIDE_LEGS = {
    runA: ["..QQQQQQQQ..", "QqQQQQQQQQqQ", "qQQQqQQqQQQq"],
    runB: ["..QQQQQQQQ..", "QqQQQQQQQQqQ", "qQQqQQQQqQQq"],
    jump: [".QQQQQQQQQQ.", "qQQQQQQQQQQq", "qQQqQQQQqQQq"]
  };
  function drawSprite(rows, x, y, scale) {
    for (var r = 0; r < rows.length; r++) { var row = rows[r]; for (var c = 0; c < row.length; c++) { var col = PAL[row[c]]; if (!col) continue; ctx.fillStyle = col; ctx.fillRect(Math.round(x + c * scale), Math.round(y + r * scale), scale, scale); } }
  }
  var HEART_ROWS = [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];
  function pxHeart(cx, cy, cell, color) {
    ctx.fillStyle = color;
    for (var r = 0; r < HEART_ROWS.length; r++) for (var c = 0; c < HEART_ROWS[r].length; c++) {
      if (HEART_ROWS[r][c] !== "X") continue;
      ctx.fillRect(Math.round(cx + (c - 3) * cell), Math.round(cy + (r - 2.5) * cell), cell, cell);
    }
  }
  function charFx() {
    var sx = 1, sy = 1;
    if (state.landT !== undefined && state.landT < 0.16) { var k = 1 - state.landT / 0.16; sy = 1 - 0.18 * k; sx = 1 + 0.16 * k; }
    else if (state.mode === "jumping" && state.airT < 0.14) { var k2 = state.airT / 0.14; sy = 1 + 0.1 * Math.sin(k2 * Math.PI * 0.5); sx = 1 - 0.08 * k2; }
    if (state.mode === "cover") sy *= 1 + 0.02 * Math.sin(state.time * 2.2);
    return { sx: sx, sy: sy };
  }
  function drawChar(body, legsRows, x, feetY, fx) {
    var scale = 4, w = 12 * scale, h = (body.length + legsRows.length) * scale;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(feetY));
    ctx.scale(fx.sx, fx.sy);
    drawSprite(body, -w / 2, -h, scale);
    drawSprite(legsRows, -w / 2, -legsRows.length * scale, scale);
    ctx.restore();
    return h;
  }
  function drawGroom(x, feetY, pose) {
    var legs = GROOM_LEGS[pose] || GROOM_LEGS.runA;
    var h = drawChar(GROOM_BODY, legs, x, feetY, charFx());
    if (state.mode === "jumping") { ctx.fillStyle = PAL.T; ctx.fillRect(Math.round(x + 2 + Math.floor(state.time * 10) % 2 * 4 - 2), Math.round(feetY - h + 48), 4, 6); }
    if (state.mode === "cover" && ((state.time + 1.7) % 3.4) < 0.14) {
      ctx.fillStyle = PAL.S;
      ctx.fillRect(Math.round(x - 12), Math.round(feetY - h + 24), 4, 4);
      ctx.fillRect(Math.round(x + 4), Math.round(feetY - h + 24), 4, 4);
    }
  }
  function drawBride(x, feetY, pose) {
    var legs = BRIDE_LEGS[pose] || BRIDE_LEGS.runA;
    var h = drawChar(BRIDE_BODY, legs, x, feetY, charFx());
    var fl = Math.floor(state.time * 8) % 2 === 0 ? 2 : 5;
    ctx.fillStyle = PAL.E;
    ctx.fillRect(Math.round(x - 24 - fl), Math.round(feetY - h + 16), 4, 4);
    ctx.fillRect(Math.round(x - 24 - fl), Math.round(feetY - h + 24), 4, 4);
    if (state.mode === "cover" && ((state.time + 0.6) % 3.9) < 0.14) {
      ctx.fillStyle = PAL.S;
      ctx.fillRect(Math.round(x - 8), Math.round(feetY - h + 20), 4, 4);
      ctx.fillRect(Math.round(x + 4), Math.round(feetY - h + 20), 4, 4);
    }
  }
  var audioCtx = null, musicOn = true, bgmTimer = null, bgmStep = 0, bgmTrack = "", bgmVoices = [];
  var audioGesture = false, ctxBornInGesture = false;
  var MELODY = [523, 659, 784, 659, 880, 784, 659, 523, 587, 659, 698, 659, 587, 494, 523, 0, 523, 659, 784, 659, 1047, 988, 880, 784, 659, 587, 659, 784, 523, 0, 0, 0];
  var BASS = [131, 0, 196, 0, 165, 0, 196, 0, 147, 0, 196, 0, 175, 0, 196, 0, 131, 0, 196, 0, 175, 0, 196, 0, 165, 0, 147, 0, 131, 0, 196, 0];
  var WEDDING_MS = 150;
  function hz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }
  function seq(events) {
    var out = [];
    events.forEach(function (n) { out.push(n[0] ? { m: n[0], steps: n[1] } : null); for (var i = 1; i < n[1]; i++) out.push(null); });
    return out;
  }
  var WM_MELODY = seq([
    [84, 8], [83, 6], [78, 2], [81, 4], [79, 4], [77, 4], [74, 4],
    [72, 1], [74, 1], [72, 1], [74, 1], [72, 1], [74, 1], [72, 1], [74, 1],
    [74, 4], [67, 3], [74, 1], [76, 4],
    [60, 2], [64, 2], [67, 2], [72, 2], [76, 2], [79, 2]
  ]).concat(seq([
    [84, 8], [83, 6], [78, 2], [81, 4], [79, 4], [77, 4], [74, 4],
    [72, 1], [74, 1], [72, 1], [74, 1], [72, 1], [74, 1], [72, 1], [74, 1],
    [76, 4], [74, 3], [76, 1], [74, 8], [72, 4]
  ])).concat(seq([
    [48, 1], [48, 1], [48, 1], [0, 1],
    [0, 4],
    [48, 1], [52, 1], [55, 1], [0, 1],
    [72, 4],
    [48, 1], [48, 1], [48, 1], [0, 1],
    [48, 4],
    [52, 1], [55, 1], [72, 1], [0, 1],
    [76, 4],
    [48, 1], [48, 1], [48, 1], [0, 1],
    [48, 4],
    [52, 1], [55, 1], [72, 1], [0, 1],
    [76, 4],
    [55, 1], [72, 1], [76, 1], [0, 1],
    [79, 4],
    [55, 1], [72, 1], [76, 1], [0, 1],
    [79, 4],
    [72, 1], [76, 1], [79, 1], [0, 1],
    [84, 4]
  ])).concat(seq([
    [72, 8], [72, 6], [72, 2], [76, 4], [74, 4], [71, 4], [67, 4],
    [67, 6], [72, 2], [72, 6], [72, 2], [76, 4], [74, 4], [71, 4], [67, 4],
    [67, 6], [76, 2], [76, 6], [79, 2], [79, 8], [77, 4], [76, 4], [74, 4],
    [73, 3], [76, 1], [74, 4], [69, 3], [72, 1], [71, 4], [79, 4], [81, 4], [83, 4]
  ]));
  var WM_BASS = seq([
    [45, 8], [47, 8], [40, 4], [40, 4], [41, 4], [41, 4], [43, 8], [43, 4], [43, 4], [48, 4], [48, 12]
  ]).concat(seq([
    [45, 8], [47, 8], [40, 8], [41, 8], [43, 8], [43, 4], [43, 4], [43, 8], [48, 4]
  ])).concat(seq([
    [48, 4], [48, 4], [48, 4], [48, 4], [48, 4], [48, 4], [48, 4], [48, 4], [48, 4], [48, 4],
    [48, 4], [48, 4], [48, 4], [48, 4], [48, 4], [48, 4], [43, 4], [48, 4]
  ])).concat(seq([
    [48, 16], [43, 16], [48, 16], [43, 16],
    [48, 16], [41, 24], [42, 8], [43, 16]
  ]));
  function currentTrack() { return state.mode === "cover" || state.mode === "finishing" || state.mode === "done" ? "wedding" : "game"; }
  var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var silentAudio = null;
  function silentWavUrl(sampleRate) {
    var ab = new ArrayBuffer(10), dv = new DataView(ab);
    dv.setUint32(0, sampleRate, true); dv.setUint32(4, sampleRate, true); dv.setUint16(8, 1, true);
    var tail = window.btoa(String.fromCharCode.apply(null, new Uint8Array(ab))).slice(0, 13);
    return "data:audio/wav;base64,UklGRisAAABXQVZFZm10IBAAAAABAAEA" + tail + "AgAZGF0YQcAAACAgICAgICAAAA=";
  }
  function setupAudioSession() {
    if (!isIOS) return;
    var sessionReady = false;
    try {
      if (navigator.audioSession) {
        navigator.audioSession.type = "playback";
        sessionReady = navigator.audioSession.type === "playback";
      }
    } catch (e) {}
    if (sessionReady) return;
    try {
      if (!silentAudio) {
        silentAudio = document.createElement("audio");
        silentAudio.setAttribute("x-webkit-airplay", "deny");
        silentAudio.setAttribute("playsinline", "");
        silentAudio.preload = "auto";
        silentAudio.loop = true;
        silentAudio.src = silentWavUrl((audioCtx && audioCtx.sampleRate) || 44100);
        silentAudio.load();
      }
      if (silentAudio.paused) {
        var p = silentAudio.play();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
  }
  function unlockTone() {
    if (!audioCtx) return;
    try {
      var buf = audioCtx.createBuffer(1, Math.max(1, Math.floor(audioCtx.sampleRate * 0.05)), audioCtx.sampleRate);
      var src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.connect(audioCtx.destination);
      src.start();
    } catch (e) {}
  }
  function initAudio() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (audioCtx && audioCtx.state !== "running" && audioGesture && !ctxBornInGesture) {
      try { var oldCtx = audioCtx; audioCtx = null; if (oldCtx.close) oldCtx.close().catch(function () {}); } catch (e) { audioCtx = null; }
    }
    if (!audioCtx) {
      try { audioCtx = new AC(); } catch (e) { return; }
      ctxBornInGesture = audioGesture;
      pulse25Wave = makePulse(0.25); noiseBuf = makeNoiseBuf();
      audioCtx.onstatechange = function () { if (audioCtx && audioCtx.state === "running" && musicOn) setBgm(); };
    }
    if (audioCtx.state !== "running") {
      unlockTone();
      var p = null;
      try { p = audioCtx.resume(); } catch (e) {}
      if (p && p.then) p.then(function () { unlockTone(); if (musicOn) setBgm(); }).catch(function () {});
      setTimeout(function () { if (audioCtx && audioCtx.state === "running" && musicOn) setBgm(); }, 350);
    }
  }
  var pulse25Wave = null, noiseBuf = null, bgmNextTime = 0;
  function makePulse(duty) {
    if (!audioCtx || !audioCtx.createPeriodicWave) return null;
    var n = 32, re = new Float32Array(n), im = new Float32Array(n), i;
    for (i = 1; i < n; i++) im[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty);
    try { return audioCtx.createPeriodicWave(re, im); } catch (e) { return null; }
  }
  function makeNoiseBuf() {
    if (!audioCtx) return null;
    try {
      var len = Math.floor(audioCtx.sampleRate * 0.5), buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate), d = buf.getChannelData(0), i;
      for (i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return buf;
    } catch (e) { return null; }
  }
  function toneAt(freq, dur, type, vol, t, sweepTo) {
    if (!audioCtx || !musicOn) return null;
    var osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    if (type === "pulse") { if (pulse25Wave) osc.setPeriodicWave(pulse25Wave); else osc.type = "square"; }
    else osc.type = type || "square";
    osc.frequency.setValueAtTime(freq, t);
    if (sweepTo) osc.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    g.gain.setValueAtTime(vol || 0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc._g = g;
    osc.connect(g); g.connect(audioCtx.destination); osc.start(t); osc.stop(t + dur + 0.02);
    return osc;
  }
  function tone(freq, dur, type, vol, when, sweepTo) {
    if (!audioCtx) return null;
    return toneAt(freq, dur, type, vol, audioCtx.currentTime + (when || 0), sweepTo);
  }
  function noiseBurst(dur, vol, when, cutoff) {
    if (!audioCtx || !musicOn || !noiseBuf) return;
    var t = audioCtx.currentTime + (when || 0);
    var src = audioCtx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    var flt = audioCtx.createBiquadFilter(); flt.type = "lowpass"; flt.frequency.value = cutoff || 1000;
    var g = audioCtx.createGain();
    g.gain.setValueAtTime(vol || 0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt); flt.connect(g); g.connect(audioCtx.destination);
    src.start(t); src.stop(t + dur + 0.02);
  }
  function registerVoice(osc) {
    if (!osc) return;
    bgmVoices.push(osc);
    osc.onended = function () { var i = bgmVoices.indexOf(osc); if (i >= 0) bgmVoices.splice(i, 1); };
  }
  function sfxJump() { tone(280, 0.18, "pulse", 0.09, 0, 720); }
  var coinVoices = [];
  function sfxCoin(step) {
    if (!audioCtx || !musicOn) return;
    var now = audioCtx.currentTime;
    coinVoices.forEach(function (v) {
      try { if (v._g) { v._g.gain.cancelScheduledValues(now); v._g.gain.setTargetAtTime(0.0001, now, 0.012); } v.stop(now + 0.05); } catch (e) {}
    });
    coinVoices = [];
    var base = 988 * Math.pow(2, Math.min(step || 0, 10) / 12);
    var a = tone(base, 0.06, "square", 0.036);
    var b = tone(base * 1.335, 0.12, "square", 0.034, 0.055);
    if (a) coinVoices.push(a);
    if (b) coinVoices.push(b);
  }
  function sfxMushroom() { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.1, i === 3 ? "pulse" : "triangle", 0.12, i * 0.07); }); }
  function sfxFall() { tone(600, 0.45, "sawtooth", 0.07, 0, 110); }
  function sfxFanfare() { [523, 523, 523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, 0.16, "pulse", 0.1, i * 0.13); }); }
  function sfxBump() { tone(150, 0.07, "square", 0.1, 0, 90); }
  function sfxLand() { tone(160, 0.08, "triangle", 0.12, 0, 70); noiseBurst(0.05, 0.04, 0, 500); }
  function sfxTick() { tone(1200, 0.05, "pulse", 0.06); }
  function sfxFireworkLaunch() { tone(300, 0.4, "sine", 0.045, 0, 1200); noiseBurst(0.3, 0.02, 0, 2000); }
  function sfxFireworkBurst() { noiseBurst(0.45, 0.16, 0, 900); tone(90, 0.3, "sine", 0.1, 0, 40); }
  function startBgm() {
    if (!audioCtx || audioCtx.state !== "running" || bgmTimer || !musicOn) return;
    var track = currentTrack();
    bgmTrack = track; bgmStep = 0;
    var wed = track === "wedding";
    var stepDur = wed ? WEDDING_MS / 1000 : 0.17;
    bgmNextTime = audioCtx.currentTime + 0.06;
    bgmTimer = setInterval(function () {
      if (!musicOn || !audioCtx) return;
      if (bgmNextTime < audioCtx.currentTime - 0.2) bgmNextTime = audioCtx.currentTime + 0.06;
      while (bgmNextTime < audioCtx.currentTime + 0.14) {
        var t = bgmNextTime;
        if (wed) {
          var ev = WM_MELODY[bgmStep % WM_MELODY.length], bv = WM_BASS[bgmStep % WM_BASS.length];
          if (ev) registerVoice(toneAt(hz(ev.m), ev.steps * stepDur * 0.92, "pulse", 0.05, t));
          if (bv) registerVoice(toneAt(hz(bv.m), bv.steps * stepDur * 0.95, "triangle", 0.075, t));
        } else {
          var m = MELODY[bgmStep % MELODY.length], b = BASS[bgmStep % BASS.length];
          if (m) registerVoice(toneAt(m, 0.16, "pulse", 0.045, t));
          if (b) registerVoice(toneAt(b, 0.16, "triangle", 0.07, t));
        }
        bgmStep++; bgmNextTime += stepDur;
      }
    }, 27);
  }
  function stopBgm() {
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    var now = audioCtx ? audioCtx.currentTime : 0, voices = bgmVoices.slice();
    voices.forEach(function (o) {
      try {
        if (o._g && audioCtx) { o._g.gain.cancelScheduledValues(now); o._g.gain.setTargetAtTime(0.0001, now, 0.015); }
        o.stop(now + 0.08);
      } catch (e) {}
    });
    bgmVoices = []; bgmTrack = ""; bgmNextTime = 0;
  }
  function setBgm() {
    if (!musicOn) return;
    if (!audioCtx || audioCtx.state !== "running") { initAudio(); return; }
    if (bgmTimer && bgmTrack === currentTrack()) return;
    stopBgm(); startBgm();
  }
  var state = { mode: "cover", x: 70, y: GROUND_Y, baseY: GROUND_Y, airT: 0, airDur: 0, jumpFrom: 0, jumpTo: 0, peak: 0, blockedBy: null, bonusCoins: 0, falls: 0, startAt: 0, elapsed: 0, flagAnim: 0, castleFlag: 0, fwCount: 0, dropVy: 0, finishT: 0, finishStartX: 0, finishStartY: GROUND_Y, flagHeight: 0, flagScore: 0, fallVx: 0, particles: [], camX: 0, lastTs: 0, time: 0, landT: 9, jumpId: 0, coinCombo: 0, lastCoinAt: -9, shake: 0, floaters: [], qCoins: [], fireworks: [], confettiDone: false, runDustT: 0, lastTickSec: 99, lastHudScore: -1 };
  var clearedBefore = localStorage.getItem("weddingCleared") === "1";
  var el = function (id) { return document.getElementById(id); };
  var hudCoins = el("hudCoins"), hudMush = el("hudMush"), hudScore = el("hudScore"), hudTime = el("hudTime");
  var coverOverlay = el("coverOverlay"), fallOverlay = el("fallOverlay");
  var musicBtn = el("musicBtn");
  musicBtn.addEventListener("click", function () { musicOn = !musicOn; musicBtn.classList.toggle("is-muted", !musicOn); musicBtn.setAttribute("aria-pressed", musicOn ? "true" : "false"); if (musicOn) { initAudio(); setBgm(); } else stopBgm(); });
  function counts() { var c = 0, m = 0; coins.forEach(function (k) { if (k.got) c++; }); mushrooms.forEach(function (k) { if (k.got) m++; }); return { coins: c + state.bonusCoins, mushrooms: m }; }
  function remainingNow() { if (!state.startAt) return PAR_TIME; return Math.max(0, Math.round(PAR_TIME - state.elapsed)); }
  function flagScoreFor(h) { return Math.round(Math.max(0, Math.min(FLAG_POLE_H, h)) / FLAG_POLE_H * FLAG_BONUS_MAX / 10) * 10; }
  function liveScore() { var c = counts(); return Math.max(0, c.coins * 10 + c.mushrooms * 50 + remainingNow() * 10 + (state.falls === 0 ? 100 : 0) - state.falls * 50 + state.flagScore); }
  function updateHud() {
    var c = counts(), rem = remainingNow(), sc = liveScore();
    hudCoins.textContent = c.coins + "/" + (coins.length + qBlocks.length); hudMush.textContent = c.mushrooms + "/" + mushrooms.length; hudScore.textContent = sc; hudTime.textContent = rem;
    hudTime.classList.toggle("is-urgent", rem <= 5 && rem > 0 && !!state.startAt && ["running", "jumping", "dropping"].indexOf(state.mode) >= 0);
    if (rem !== state.lastTickSec) { state.lastTickSec = rem; if (rem <= 5 && rem > 0 && state.startAt && ["running", "jumping", "dropping"].indexOf(state.mode) >= 0) sfxTick(); }
    if (state.lastHudScore >= 0 && sc > state.lastHudScore) { hudScore.classList.remove("is-pop"); void hudScore.offsetWidth; hudScore.classList.add("is-pop"); }
    state.lastHudScore = sc;
  }
  function resetRun() {
    state.x = 70; state.y = GROUND_Y; state.baseY = GROUND_Y; state.airT = 0; state.airDur = 0; state.blockedBy = null; state.bonusCoins = 0; state.falls = 0; state.elapsed = 0; state.flagAnim = 0; state.castleFlag = 0; state.fwCount = 0; state.dropVy = 0; state.finishT = 0; state.finishStartX = 0; state.finishStartY = GROUND_Y; state.flagHeight = 0; state.flagScore = 0; state.fallVx = 0; state.particles = []; state.fireworks = []; state.floaters = []; state.qCoins = []; state.landT = 9; state.coinCombo = 0; state.lastCoinAt = -9; state.shake = 0; state.confettiDone = false; state.runDustT = 0.2; state.lastTickSec = 99; state.lastHudScore = -1; state.startAt = performance.now();
    coins.forEach(function (k) { k.got = false; });
    mushrooms.forEach(function (k) { k.got = false; });
    qBlocks.forEach(function (q) { q.used = false; q.bump = 0; });
    state.mode = "running"; updateHud();
  }
  function startGame() { coverOverlay.hidden = true; fallOverlay.hidden = true; el("scoreSection").hidden = true; resetRun(); initAudio(); setBgm(); }
  var startWaiting = false;
  function startFromTop() {
    if (startWaiting) return;
    if (window.scrollY <= 2) { startGame(); return; }
    startWaiting = true;
    var settled = false, timer = null, hard = null;
    function go() {
      if (settled) return;
      settled = true;
      clearTimeout(timer); clearTimeout(hard);
      window.removeEventListener("scroll", onScroll);
      startWaiting = false;
      startGame();
    }
    function onScroll() { clearTimeout(timer); timer = setTimeout(go, 120); }
    window.addEventListener("scroll", onScroll, { passive: true });
    hard = setTimeout(go, 1200);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function startNormalJump() {
    if (state.mode !== "running") return;
    state.mode = "jumping"; state.blockedBy = null; state.baseY = state.y; state.jumpId++; state.landT = 9;
    addDust(state.x - 8, state.y, 3);
    state.jumpFrom = state.x; state.jumpTo = state.x + JUMP_DIST; state.peak = JUMP_PEAK; state.airT = 0; state.airDur = JUMP_AIR; sfxJump();
  }
  function addSparkle(x, y) { state.particles.push({ x: x, y: y, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 120 - 30, life: 0.5, heart: false, color: "#ffd23e" }); }
  function burst(x, y, n, heart) { for (var i = 0; i < n; i++) state.particles.push({ x: x, y: y, vx: (Math.random() - 0.5) * 320, vy: -Math.random() * 320 - 60, life: 1 + Math.random() * 0.8, heart: heart, color: ["#ff5d8f", "#ffd23e", "#5c94fc", "#2fae4e", "#e7402e"][i % 5] }); }
  function addDust(x, y, n) { for (var i = 0; i < n; i++) state.particles.push({ x: x + (Math.random() - 0.5) * 16, y: y - 2, vx: (Math.random() - 0.5) * 70, vy: -20 - Math.random() * 40, grav: 90, life: 0.35 + Math.random() * 0.2, dust: true, size: 4, color: "#e8dcc0" }); }
  function addFloater(x, y, text, color) { state.floaters.push({ x: x, y: y, text: text, color: color, life: 0.8 }); }
  function onLand(x) { state.landT = 0; sfxLand(); addDust(x, surfaceYAt(x), 5); }
  function coinSound() { if (state.time - state.lastCoinAt > 0.9) state.coinCombo = 0; sfxCoin(state.coinCombo); state.coinCombo++; state.lastCoinAt = state.time; }
  function pressJump() {
    if (state.mode === "fallen") { retryFromPit(); return; }
    if (state.mode === "running") startNormalJump();
  }
  function checkpointFor(x) {
    var cp = 70;
    segments.forEach(function (s) { var ox = s.type === "gap" ? s.gapStart : s.x; if (x > ox) cp = Math.max(cp, ox - 170); });
    return cp;
  }
  function fallInto() {
    state.fallVx = state.mode === "jumping" ? JUMP_DIST / JUMP_AIR : SPEED;
    state.mode = "fallen"; state.falls++; sfxFall();
    var title = el("fallTitle"); if (title) title.textContent = "哎呀，掉坑啦！";
    setTimeout(function () { if (state.mode === "fallen") fallOverlay.hidden = false; }, 450);
    updateHud();
  }
  function retryFromPit() {
    var cp = checkpointFor(state.x);
    state.x = cp; state.y = surfaceYAt(cp); state.baseY = state.y; state.airT = 0; state.blockedBy = null;
    coins.forEach(function (k) { if (k.x > cp) k.got = false; });
    mushrooms.forEach(function (k) { if (k.x > cp) k.got = false; });
    qBlocks.forEach(function (q) { if (q.x > cp) { if (q.used) state.bonusCoins = Math.max(0, state.bonusCoins - 1); q.used = false; q.bump = 0; } });
    state.mode = "running"; fallOverlay.hidden = true; updateHud();
  }
  function finishLevel() {
    if (state.mode === "finishing" || state.mode === "done") return;
    if (state.startAt) state.elapsed = (performance.now() - state.startAt) / 1000;
    state.mode = "finishing"; state.finishT = 0; state.finishStartX = state.x; state.finishStartY = Math.max(state.y, GROUND_Y - FLAG_POLE_H); state.blockedBy = null; state.flagAnim = 0; state.castleFlag = 0; state.fwCount = 0; state.confettiDone = false; state.fireworks = []; state.shake = 2;
    state.flagHeight = Math.max(0, Math.min(FLAG_POLE_H, GROUND_Y - state.finishStartY));
    state.flagScore = flagScoreFor(state.flagHeight);
    updateHud();
    stopBgm(); sfxFanfare(); sfxMushroom();
    setTimeout(function () { if (state.mode === "finishing" || state.mode === "done") setBgm(); }, 1100);
    burst(FLAG_X, state.y - 46, 14, true);
  }
  var finalResult = null;
  function paintResult(r) {
    el("finalCoins").textContent = r.coins;
    el("finalMush").textContent = r.mushrooms;
    el("finalFalls").textContent = r.falls;
    el("finalFlag").textContent = r.flagScore || 0;
    el("finalScore").textContent = r.score;
    el("scoreSection").hidden = false;
  }
  function completeFinish() {
    var c = counts(), rem = remainingNow(), perfect = state.falls === 0;
    var score = Math.max(0, c.coins * 10 + c.mushrooms * 50 + rem * 10 + (perfect ? 100 : 0) - state.falls * 50 + state.flagScore);
    finalResult = { coins: c.coins, mushrooms: c.mushrooms, falls: state.falls, remaining: rem, perfect: perfect ? 1 : 0, flagHeight: state.flagHeight, flagScore: state.flagScore, score: score };
    localStorage.setItem("weddingCleared", "1");
    localStorage.setItem("weddingLastScore", JSON.stringify(finalResult));
    paintResult(finalResult);
    state.mode = "done";
    setTimeout(function () { el("scoreSection").scrollIntoView({ behavior: "smooth", block: "start" }); }, 80);
  }
  function update(dt) {
    state.time += dt;
    if (state.startAt && ["running", "jumping", "dropping", "fallen"].indexOf(state.mode) >= 0) state.elapsed = (performance.now() - state.startAt) / 1000;
    if (state.landT < 9) state.landT += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 22 * dt);
    if (state.time - state.lastCoinAt > 0.9) state.coinCombo = 0;
    for (var pi = state.particles.length - 1; pi >= 0; pi--) {
      var p = state.particles[pi]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav === undefined ? 500 : p.grav) * dt;
      if (p.confetti) { p.x += Math.sin(state.time * 6 + p.phase) * 34 * dt; if (p.vy > 55) p.vy = 55; }
      if (p.life <= 0) state.particles.splice(pi, 1);
    }
    for (var fi = state.floaters.length - 1; fi >= 0; fi--) { var fl2 = state.floaters[fi]; fl2.life -= dt; fl2.y -= 30 * dt; if (fl2.life <= 0) state.floaters.splice(fi, 1); }
    for (var qi = state.qCoins.length - 1; qi >= 0; qi--) { var qc = state.qCoins[qi]; qc.life -= dt; qc.y -= 95 * dt; if (qc.life <= 0) state.qCoins.splice(qi, 1); }
    for (var ri = state.fireworks.length - 1; ri >= 0; ri--) {
      var rk = state.fireworks[ri]; rk.t += dt;
      var ru = Math.min(1, rk.t / rk.dur), re2 = 1 - (1 - ru) * (1 - ru);
      rk.x = rk.x0 + (rk.x1 - rk.x0) * re2; rk.y = rk.y0 + (rk.y1 - rk.y0) * re2;
      state.particles.push({ x: rk.x, y: rk.y + 6, vx: (Math.random() - 0.5) * 40, vy: 60 + Math.random() * 40, grav: 120, life: 0.3, size: 3, color: "#ffd23e" });
      if (ru >= 1) { burstFirework(rk); state.fireworks.splice(ri, 1); }
    }
    if (state.mode === "running") {
      state.runDustT -= dt;
      if (state.runDustT <= 0) { state.runDustT = 0.24; addDust(state.x - 12, state.y, 1); }
    }
    qBlocks.forEach(function (q) { if (q.bump > 0) q.bump = Math.max(0, q.bump - dt * 3); });
    if (state.mode === "running") {
      state.x += SPEED * dt;
      var hitPipe = null;
      for (var i = 0; i < segments.length; i++) {
        var s = segments[i];
        if (s.type === "pipe" && state.x + 16 >= s.x && state.x < s.x + s.w) { hitPipe = s; break; }
      }
      if (hitPipe) { if (state.blockedBy !== hitPipe) { state.shake = 3; sfxBump(); } state.x = hitPipe.x - 18; state.blockedBy = hitPipe; }
      else {
        if (state.blockedBy && state.x > state.blockedBy.x + state.blockedBy.w + 24) state.blockedBy = null;
        if (!groundExistsAt(state.x - 21)) fallInto();
        else if (state.mode === "running") {
          if (state.x >= RAMP_X + RAMP_W && state.y < GROUND_Y - 4) { state.mode = "dropping"; state.dropVy = 0; }
          else { state.y = surfaceYAt(state.x); state.baseY = state.y; }
        }
      }
    } else if (state.mode === "jumping") {
      state.airT += dt; var u = Math.min(1, state.airT / state.airDur);
      state.x = state.jumpFrom + (state.jumpTo - state.jumpFrom) * u;
      state.y = state.baseY - 4 * state.peak * u * (1 - u);
      qBlocks.forEach(function (q) {
        if (Math.abs(state.x - (q.x + 20)) <= 28 && state.y - 68 <= q.y + 43) {
          q.bump = Math.max(q.bump, 1);
          if (!q.used) {
            q.used = true; q.hitJump = state.jumpId; state.bonusCoins++; coinSound();
            state.qCoins.push({ x: q.x + 20, y: q.y - 10, life: 0.45 });
            addFloater(q.x + 20, q.y - 18, "+10", "#ffd23e");
            addSparkle(q.x + 20, q.y - 6); addSparkle(q.x + 30, q.y - 4); updateHud();
          } else if (q.hitJump !== state.jumpId) {
            q.hitJump = state.jumpId; sfxBump();
          }
        }
      });
      if (u >= 1) {
        if (!groundExistsAt(state.x + 8)) fallInto();
        else {
          state.y = surfaceYAt(state.x); state.baseY = state.y;
          state.mode = "running"; state.blockedBy = null; onLand(state.x);
        }
      }
    } else if (state.mode === "dropping") {
      state.x += SPEED * dt;
      state.dropVy += 2000 * dt; state.y += state.dropVy * dt;
      if (state.y >= GROUND_Y) { state.y = GROUND_Y; state.baseY = GROUND_Y; state.dropVy = 0; state.mode = "running"; onLand(state.x); }
    } else if (state.mode === "fallen") {
      var nx = state.x + state.fallVx * dt;
      for (var gi = 0; gi < gaps.length; gi++) { var gp = gaps[gi]; if (state.x > gp.gapStart && nx > gp.gapEnd - 21) nx = Math.max(state.x, gp.gapEnd - 21); }
      state.x = nx; state.fallVx = Math.max(0, state.fallVx - 300 * dt); state.y += 260 * dt;
    }
    else if (state.mode === "finishing") {
      state.finishT += dt;
      var ft = state.finishT;
      if (ft < 1.0) {
        var slideK = Math.min(1, ft / 0.14);
        state.x = state.finishStartX + (FLAG_X + 24 - state.finishStartX) * slideK;
        state.y = state.finishStartY + (GROUND_Y - state.finishStartY) * (ft / 1.0);
        state.flagAnim = Math.min(1, ft / 1.0);
      } else if (ft < 2.0) {
        state.flagAnim = 1; state.y = GROUND_Y;
        state.x = (FLAG_X + 24) + ((CASTLE_X + 119) - (FLAG_X + 24)) * ((ft - 1.0) / 1.0);
      } else {
        state.flagAnim = 1; state.x = CASTLE_X + 65; state.y = GROUND_Y;
        state.castleFlag = Math.min(1, (ft - 2.0) / 1.0);
      }
      var fwLaunch = [2.05, 2.4, 2.75, 3.1, 3.45];
      var fwPos = [[CASTLE_X - 40, 150], [CASTLE_X + 200, 120], [CASTLE_X + 70, 80], [CASTLE_X + 240, 200], [CASTLE_X - 20, 230]];
      var fwColors = ["#ff5d8f", "#ffd23e", "#ff8fab", "#5c94fc", "#2fae4e"];
      while (state.fwCount < fwLaunch.length && ft >= fwLaunch[state.fwCount]) {
        var fp = fwPos[state.fwCount];
        state.fireworks.push({ x0: CASTLE_X + 65, y0: GROUND_Y - 130, x1: fp[0], y1: fp[1], x: CASTLE_X + 65, y: GROUND_Y - 130, t: 0, dur: 0.55, color: fwColors[state.fwCount % fwColors.length], heart: state.fwCount === 2 });
        sfxFireworkLaunch(); state.fwCount++;
      }
      if (ft >= 3.0 && !state.confettiDone) {
        state.confettiDone = true;
        for (var ci2 = 0; ci2 < 36; ci2++) state.particles.push({ x: CASTLE_X - 20 + Math.random() * 170, y: GROUND_Y - 190 - Math.random() * 90, vx: (Math.random() - 0.5) * 30, vy: 20 + Math.random() * 30, grav: 28, life: 2.4, confetti: true, phase: Math.random() * 6.28, size: 5, color: ["#ff5d8f", "#ffd23e", "#5c94fc", "#2fae4e", "#ff8fab"][ci2 % 5] });
      }
      if (ft >= 6.4) completeFinish();
    }
    if ((state.mode === "running" || state.mode === "jumping" || state.mode === "dropping") && state.x >= FLAG_X - 6) finishLevel();
    if (state.mode === "running" || state.mode === "jumping" || state.mode === "dropping") {
      var centers = [{ cx: state.x, cy: state.y - 34 }, { cx: state.x - 54, cy: state.y - 30 }];
      function touched(tx, ty, r) { return centers.some(function (c) { var dx = c.cx - tx, dy = c.cy - ty; return dx * dx + dy * dy < r * r; }); }
      coins.forEach(function (k) { if (!k.got && touched(k.x, k.y, 46)) { k.got = true; coinSound(); addFloater(k.x, k.y - 20, "+10", "#ffd23e"); addSparkle(k.x, k.y - 10); } });
      mushrooms.forEach(function (m) { if (!m.got && touched(m.x, m.y - 12, 48)) { m.got = true; sfxMushroom(); addFloater(m.x, m.y - 34, "+50", "#ff8fab"); burst(m.x, m.y - 20, 14, false); } });
      updateHud();
    }
  }
  function burstFirework(rk) {
    sfxFireworkBurst();
    state.particles.push({ x: rk.x1, y: rk.y1, vx: 0, vy: 0, grav: 0, life: 0.09, flash: true, color: "#ffffff" });
    if (rk.heart) {
      for (var hi2 = 0; hi2 < 30; hi2++) {
        var a = (hi2 / 30) * Math.PI * 2;
        var hx2 = 16 * Math.pow(Math.sin(a), 3), hy2 = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
        state.particles.push({ x: rk.x1 + hx2 * 2.4, y: rk.y1 + hy2 * 2.4, vx: hx2 * 2.2, vy: hy2 * 2.2 - 12, grav: 180, life: 1.1 + Math.random() * 0.4, size: 6, twinkle: true, phase: Math.random() * 6.28, color: rk.color });
      }
    } else {
      for (var bi = 0; bi < 34; bi++) {
        var ang = (bi / 34) * Math.PI * 2 + Math.random() * 0.12, sp = 90 + Math.random() * 85;
        state.particles.push({ x: rk.x1, y: rk.y1, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, grav: 260, life: 0.95 + Math.random() * 0.5, size: 5, twinkle: true, phase: Math.random() * 6.28, color: bi % 5 === 0 ? "#ffffff" : rk.color });
      }
    }
  }
  function drawCloud(x, y, s) { ctx.fillStyle = "#ffffff"; ctx.fillRect(x, y, 64 * s, 20 * s); ctx.fillRect(x + 14 * s, y - 14 * s, 36 * s, 16 * s); ctx.fillRect(x + 8 * s, y + 14 * s, 48 * s, 10 * s); }
  function drawBrick(x, y, w, h) {
    ctx.fillStyle = "#c84c0c"; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#000000"; ctx.fillRect(x, y + h - 3, w, 3); ctx.fillRect(x, y, w, 3);
    ctx.fillStyle = "rgba(0,0,0,.35)"; for (var bx = x + 8; bx < x + w - 4; bx += 20) ctx.fillRect(bx, y + 4, 3, h - 8);
  }
  function drawPipe(x) {
    var h = 72, topY = GROUND_Y - h;
    ctx.fillStyle = "#00a800"; ctx.fillRect(x, topY, 56, h);
    ctx.fillStyle = "#80d010"; ctx.fillRect(x + 6, topY, 12, h);
    ctx.fillStyle = "#005800"; ctx.fillRect(x + 48, topY, 8, h);
    ctx.fillStyle = "#00a800"; ctx.fillRect(x - 6, topY, 68, 22);
    ctx.fillStyle = "#80d010"; ctx.fillRect(x, topY, 12, 22);
    ctx.fillStyle = "#000"; ctx.fillRect(x - 6, topY + 20, 68, 3);
  }
  function drawCoin(x, y) {
    var st = Math.floor(((state.time * 3 + x * 0.04) % 4 + 4) % 4);
    var cw = [21, 14, 5, 14][st], ch = 27, cx0 = Math.round(x), cy0 = Math.round(y);
    var rows = [0.62, 1, 1, 1, 0.62], rh = ch / 5, i, w2;
    for (i = 0; i < 5; i++) {
      w2 = Math.max(3, Math.round(cw * rows[i]));
      ctx.fillStyle = "#9c6b00"; ctx.fillRect(cx0 - Math.round(w2 / 2), Math.round(cy0 - ch / 2 + i * rh), w2, Math.ceil(rh));
      var wi = Math.max(1, w2 - 6);
      ctx.fillStyle = "#f8b800"; ctx.fillRect(cx0 - Math.round(wi / 2), Math.round(cy0 - ch / 2 + 2 + i * rh), wi, Math.max(1, Math.ceil(rh) - 3));
    }
    if (cw > 12) { ctx.fillStyle = "#ffe27a"; ctx.fillRect(cx0 - 2, cy0 - 8, 3, 16); }
  }
  function drawMushroom(x, y) {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = "#f8ecd8"; ctx.fillRect(x - 9, y - 8, 18, 16);
    ctx.fillStyle = "#000"; ctx.fillRect(x - 6, y - 2, 3, 4); ctx.fillRect(x + 4, y - 2, 3, 4);
    ctx.fillStyle = "#e7402e";
    ctx.fillRect(x - 10, y - 28, 20, 6); ctx.fillRect(x - 17, y - 22, 34, 6); ctx.fillRect(x - 21, y - 16, 42, 6); ctx.fillRect(x - 21, y - 10, 42, 4);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x - 13, y - 24, 6, 5); ctx.fillRect(x + 1, y - 27, 7, 5); ctx.fillRect(x + 12, y - 19, 6, 5);
  }
  function drawCastle(x) {
    var base = GROUND_Y;
    var poleX = x + 65, poleTop = GROUND_Y - 275;
    ctx.fillStyle = "#888888"; ctx.fillRect(poleX - 2, poleTop, 4, 130);
    if ((state.mode === "finishing" || state.mode === "done") && state.finishT >= 2.0) {
      var fy = GROUND_Y - 165 - state.castleFlag * 95;
      ctx.fillStyle = "#ff5d8f"; ctx.beginPath(); ctx.moveTo(poleX, fy); ctx.lineTo(poleX + 34, fy + 11); ctx.lineTo(poleX, fy + 22); ctx.closePath(); ctx.fill();
      pxHeart(poleX + 12, fy + 11, 2, "#ffffff");
    }
    drawBrick(x, base - 120, 130, 120); drawBrick(x + 18, base - 165, 34, 50); drawBrick(x + 78, base - 165, 34, 50);
    ctx.fillStyle = "#c84c0c"; [0, 22, 44, 66, 88, 110].forEach(function (dx) { ctx.fillRect(x + dx, base - 138, 14, 18); });
    ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(x + 65, base - 62, 22, Math.PI, 0); ctx.fill(); ctx.fillRect(x + 43, base - 62, 44, 62);
    var wins = [[26, -150], [86, -150], [14, -102], [98, -102], [57, -106]];
    var endNow = state.mode === "finishing" || state.mode === "done";
    for (var wi2 = 0; wi2 < wins.length; wi2++) {
      var lit = endNow && state.castleFlag > wi2 / wins.length;
      var wx3 = x + wins[wi2][0], wy3 = base + wins[wi2][1];
      ctx.fillStyle = lit ? "#ffd23e" : "#2b3a55"; ctx.fillRect(wx3, wy3, 16, 20);
      ctx.fillStyle = "#111111"; ctx.fillRect(wx3 + 7, wy3, 2, 20); ctx.fillRect(wx3, wy3 + 9, 16, 2);
      if (lit) { ctx.fillStyle = "#fff2b3"; ctx.fillRect(wx3 + 2, wy3 + 2, 4, 4); }
    }
  }
  function drawFlag() {
    var x = Math.round(state.camX >= 0 ? FLAG_X - state.camX : FLAG_X), top = GROUND_Y - 280;
    ctx.fillStyle = "#888"; ctx.fillRect(x - 3, top, 6, 280);
    ctx.fillStyle = "#ffd23e";
    ctx.fillRect(x - 5, top - 16, 10, 4); ctx.fillRect(x - 9, top - 12, 18, 5); ctx.fillRect(x - 11, top - 7, 22, 5); ctx.fillRect(x - 9, top - 2, 18, 4);
    ctx.fillStyle = "#fff2b3"; ctx.fillRect(x - 6, top - 13, 5, 5);
    ctx.fillStyle = "#e7402e"; ctx.fillRect(x - 26, GROUND_Y - 14, 52, 14);
    var fy = top + 18 + state.flagAnim * 205;
    ctx.fillStyle = "#ff5d8f"; ctx.beginPath(); ctx.moveTo(x - 4, fy); ctx.lineTo(x - 58, fy + 20); ctx.lineTo(x - 4, fy + 40); ctx.closePath(); ctx.fill();
    pxHeart(x - 26, fy + 20, 3, "#ffffff");
  }
  function drawRamp() {
    var rx = RAMP_X - state.camX, edgeX = RAMP_X + RAMP_W - state.camX;
    if (edgeX < -160 || rx > VW + 80) return;
    function rampPath() {
      ctx.beginPath();
      ctx.moveTo(rx, GROUND_Y);
      ctx.lineTo(rx + RAMP_W, GROUND_Y - RAMP_H);
      ctx.lineTo(edgeX, GROUND_Y - RAMP_H);
      ctx.lineTo(edgeX, GROUND_Y);
      ctx.closePath();
    }
    rampPath();
    ctx.fillStyle = "#d98a2b"; ctx.fill();
    ctx.strokeStyle = "#000000"; ctx.lineWidth = 3; ctx.stroke();
    ctx.save(); rampPath(); ctx.clip();
    ctx.strokeStyle = "rgba(0,0,0,.24)"; ctx.lineWidth = 2;
    for (var bx = rx - RAMP_H; bx < edgeX + 40; bx += 36) { ctx.beginPath(); ctx.moveTo(bx, GROUND_Y); ctx.lineTo(bx + RAMP_H, GROUND_Y - RAMP_H); ctx.stroke(); }
    for (var ly = GROUND_Y - 26; ly > GROUND_Y - RAMP_H; ly -= 26) { ctx.beginPath(); ctx.moveTo(rx, ly); ctx.lineTo(edgeX, ly); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(rx, GROUND_Y - 2); ctx.lineTo(rx + RAMP_W, GROUND_Y - RAMP_H); ctx.lineTo(edgeX, GROUND_Y - RAMP_H); ctx.stroke();
    var ax = Math.round(rx + RAMP_W * 0.62), ay = Math.round(GROUND_Y - RAMP_H * 0.52 - 12);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(ax - 2, ay - 10, 4, 6); ctx.fillRect(ax - 5, ay - 4, 10, 3); ctx.fillRect(ax - 8, ay - 1, 16, 3); ctx.fillRect(ax - 2, ay + 2, 4, 9);
  }
  function draw() {
    var camX = Math.max(0, Math.min(WORLD_END - VW, state.x - VW * 0.34));
    state.camX = camX;
    var ending0 = state.mode === "finishing" || state.mode === "done";
    var duskK = ending0 ? Math.max(0, Math.min(1, (state.finishT - 1.2) / 1.8)) : 0;
    var shX = state.shake > 0.2 ? Math.round(Math.sin(state.time * 95) * state.shake) : 0;
    var shY = state.shake > 0.2 ? Math.round(Math.cos(state.time * 83) * state.shake * 0.7) : 0;
    ctx.save(); ctx.translate(shX, shY);
    function mixColor(a, b, k) {
      var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16), out = "#", i, va, vb, vv;
      for (i = 2; i >= 0; i--) { va = (pa >> (i * 8)) & 255; vb = (pb >> (i * 8)) & 255; vv = Math.round(va + (vb - va) * k); out += ("0" + vv.toString(16)).slice(-2); }
      return out;
    }
    function gradBand(stops, k) {
      if (k < 0.6) return mixColor(stops[0], stops[1], k / 0.6);
      return mixColor(stops[1], stops[2], (k - 0.6) / 0.4);
    }
    var dayStops = ["#5c94fc", "#8fc7ff", "#cfeaff"], duskStops = ["#1b2350", "#7a3a6e", "#f2905e"];
    for (var bi2 = 0; bi2 < 12; bi2++) {
      var bk = bi2 / 11;
      ctx.fillStyle = mixColor(gradBand(dayStops, bk), gradBand(duskStops, bk), duskK);
      ctx.fillRect(-8, Math.round(bi2 * VH / 12) - 2, VW + 16, Math.ceil(VH / 12) + 3);
    }
    if (duskK > 0.35) {
      ctx.globalAlpha = duskK;
      ctx.fillStyle = "#ffffff";
      for (var si = 0; si < 42; si++) { if (si % 3 === 0 && Math.floor(state.time * 2 + si) % 2 === 0) continue; ctx.fillRect((si * 97) % VW, (si * 53) % 280, 3, 3); }
      ctx.globalAlpha = 1;
    }
    var sunCY = Math.round(58 + duskK * 150), sunR = Math.round(22 - duskK * 7);
    var sunRows = [0.62, 1, 1, 1, 0.62];
    ctx.fillStyle = duskK > 0.5 ? "#f2905e" : "#ffe27a";
    for (var sri = 0; sri < 5; sri++) { var srw = Math.round(2 * sunR * sunRows[sri]); ctx.fillRect(358 - Math.round(srw / 2), Math.round(sunCY - sunR + sri * 2 * sunR / 5), srw, Math.ceil(2 * sunR / 5)); }
    if (duskK < 0.4) { ctx.fillStyle = "#fff2b3"; ctx.fillRect(350, sunCY - 10, 12, 12); }
    if (duskK > 0.65) {
      ctx.fillStyle = "#f4f6ff";
      var moonRows = ["..XXXX", ".XXXXX", "XXXX..", "XXX...", "XXX...", "XXXX..", ".XXXXX", "..XXXX"];
      for (var mii = 0; mii < moonRows.length; mii++) for (var mjj = 0; mjj < 6; mjj++) if (moonRows[mii][mjj] === "X") ctx.fillRect(352 + mjj * 4, 40 + mii * 4, 4, 4);
    }
    for (var ci = 0; ci < 7; ci++) { var cxp = Math.round(((ci * 290 - camX * 0.3) % (VW + 220) + VW + 220) % (VW + 220) - 110); drawCloud(cxp, 52 + (ci % 3) * 44, 0.9); }
    function drawPixelHill(hcx, baseY, hw, hh) {
      ctx.fillStyle = "#7dd069";
      var steps = 5, s3, ww3, yy3;
      for (s3 = 0; s3 < steps; s3++) { ww3 = Math.round(hw * (1 - s3 / steps * 0.55)); yy3 = Math.round(baseY - hh * (s3 + 1) / steps); ctx.fillRect(Math.round(hcx - ww3 / 2), yy3, ww3, Math.ceil(hh / steps) + 1); }
    }
    for (var hi = 0; hi < 6; hi++) { var hx = Math.round(hi * 340 - (camX * 0.55 % 340) - 60); drawPixelHill(hx + 90, GROUND_Y + 14, 200, 86); drawPixelHill(hx + 230, GROUND_Y + 14, 140, 58); }
    var sx = function (wx) { return Math.round(wx - camX); };
    var startTile = Math.floor(camX / TILE) * TILE;
    for (var gx = startTile; gx < camX + VW + TILE; gx += TILE) {
      if (!groundExistsAt(gx + TILE / 2)) { ctx.fillStyle = "#000"; ctx.fillRect(sx(gx), GROUND_Y, TILE, VH - GROUND_Y); continue; }
      for (var row = 0; row < 3; row++) {
        var gy = GROUND_Y + row * 34;
        ctx.fillStyle = row === 0 ? "#e2703a" : "#c84c0c"; ctx.fillRect(sx(gx), gy, TILE, 34);
        ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.fillRect(sx(gx), gy + 30, TILE, 4);
        if ((gx / TILE + row) % 2 === 0) ctx.fillRect(sx(gx) + 8, gy + 10, 10, 6);
      }
      ctx.fillStyle = "#2fae4e"; ctx.fillRect(sx(gx), GROUND_Y - 6, TILE, 8);
    }
    segments.forEach(function (s) { if (s.type === "pipe" && s.x > camX - 90 && s.x < camX + VW + 90) drawPipe(sx(s.x)); });
    var qChar = ["?", "♥", "喜", "?"][Math.floor(state.time * 2) % 4];
    qBlocks.forEach(function (q) {
      if (q.x < camX - 70 || q.x > camX + VW + 70) return;
      var bumpY = q.bump > 0 ? Math.sin(q.bump * Math.PI) * -10 : 0;
      var qx = sx(q.x), qy = Math.round(q.y + bumpY);
      if (q.used) {
        ctx.fillStyle = "#b5651d"; ctx.fillRect(qx, qy, 40, 40);
        ctx.fillStyle = "#8a4d16"; ctx.fillRect(qx + 5, qy + 5, 30, 30);
        ctx.fillStyle = "#5e340d"; ctx.fillRect(qx + 7, qy + 7, 4, 4); ctx.fillRect(qx + 29, qy + 7, 4, 4); ctx.fillRect(qx + 7, qy + 29, 4, 4); ctx.fillRect(qx + 29, qy + 29, 4, 4);
      } else {
        ctx.fillStyle = "#f8b800"; ctx.fillRect(qx, qy, 40, 40);
        ctx.fillStyle = "#ffe27a"; ctx.fillRect(qx + 4, qy + 4, 32, 6);
      }
      ctx.strokeStyle = "#000"; ctx.lineWidth = 3; ctx.strokeRect(qx + 1, qy + 1, 38, 38);
      if (!q.used) { ctx.fillStyle = "#fff"; ctx.font = '24px "Fusion Pixel 12", sans-serif'; ctx.textAlign = "center"; ctx.fillText(qChar, qx + 20, qy + 30); ctx.textAlign = "left"; }
    });
    coins.forEach(function (k) { if (!k.got && k.x > camX - 40 && k.x < camX + VW + 40) drawCoin(sx(k.x), k.y + Math.sin(state.time * 3 + k.x) * 2); });
    mushrooms.forEach(function (m) { if (!m.got && m.x > camX - 60 && m.x < camX + VW + 60) drawMushroom(sx(m.x), m.y); });
    drawRamp();
    if (FLAG_X > camX - 140 && FLAG_X < camX + VW + 160) drawFlag();
    if (CASTLE_X > camX - 220 && CASTLE_X < camX + VW + 220) drawCastle(sx(CASTLE_X));
    if (state.mode === "running") {
      if (state.blockedBy) {
        var bx = sx(state.x) - 18;
        ctx.save();
        ctx.font = '16px "Fusion Pixel 12", sans-serif';
        ctx.textAlign = "center";
        ctx.lineWidth = 5;
        ctx.strokeStyle = "#ffffff";
        ctx.strokeText("水管挡住啦！点一下跳过去", bx, GROUND_Y - 122);
        ctx.fillStyle = "#b92c1a";
        ctx.fillText("水管挡住啦！点一下跳过去", bx, GROUND_Y - 122);
        ctx.restore();
      }
    }
    var pose = state.mode === "cover" ? "runB" : (state.mode === "jumping" || state.mode === "dropping" || (state.mode === "finishing" && state.finishT < 1.0)) ? "jump" : (Math.floor(state.time * 10) % 2 === 0 ? "runA" : "runB");
    var bob = state.mode === "running" ? Math.abs(Math.sin(state.time * 18)) * 3 : state.mode === "cover" ? Math.sin(state.time * 2.2) * 1.5 : 0;
    var feetY = state.y - bob;
    var ending = state.mode === "finishing" || state.mode === "done";
    var brideIn = ending && state.finishT >= 2.0, groomIn = ending && state.x >= CASTLE_X + 65;
    function drawShadow(wx, baseW) {
      if (!groundExistsAt(wx)) return;
      var gy = surfaceYAt(wx), airH = Math.max(0, gy - state.y), k = Math.max(0.35, 1 - airH / 340);
      var w3 = Math.max(6, Math.round(baseW * k));
      ctx.fillStyle = "rgba(0,0,0," + (0.3 * k).toFixed(2) + ")";
      ctx.fillRect(sx(wx) - Math.round(w3 / 2), Math.round(gy + 8), w3, 4);
      ctx.fillRect(sx(wx) - Math.round(w3 / 2) + 4, Math.round(gy + 5), Math.max(4, w3 - 8), 3);
      ctx.fillRect(sx(wx) - Math.round(w3 / 2) + 7, Math.round(gy + 12), Math.max(4, w3 - 14), 2);
    }
    if (!groomIn) drawShadow(state.x, 48);
    if (!brideIn) drawShadow(state.x - 54, 44);
    if (!brideIn) drawBride(sx(state.x - 54), feetY, pose);
    if (!groomIn) drawGroom(sx(state.x), feetY, pose);
    if (ending && state.finishT >= 3.25) {
      var waveOff = Math.floor(state.time * 6) % 2 === 0 ? 0 : -5;
      var waveBob = Math.round(Math.abs(Math.sin(state.time * 6)) * 3);
      var gx2 = sx(CASTLE_X + 26), bx2 = sx(CASTLE_X + 104);
      drawShadow(CASTLE_X + 26, 48); drawShadow(CASTLE_X + 104, 44);
      drawBride(bx2, GROUND_Y - waveBob, "runB");
      drawGroom(gx2, GROUND_Y - waveBob, "runB");
      ctx.fillStyle = PAL.C; ctx.fillRect(gx2 + 18, GROUND_Y - 54 + waveOff - waveBob, 12, 5);
      ctx.fillStyle = PAL.S; ctx.fillRect(gx2 + 28, GROUND_Y - 56 + waveOff - waveBob, 6, 6);
      ctx.fillStyle = PAL.Q; ctx.fillRect(bx2 - 30, GROUND_Y - 52 + waveOff - waveBob, 12, 5);
      ctx.fillStyle = PAL.S; ctx.fillRect(bx2 - 34, GROUND_Y - 54 + waveOff - waveBob, 6, 6);
    }
    state.particles.forEach(function (p) {
      var ppx = sx(p.x), ppy = Math.round(p.y);
      if (p.flash) {
        ctx.fillStyle = "#ffffff"; ctx.fillRect(ppx - 18, ppy - 3, 36, 6); ctx.fillRect(ppx - 3, ppy - 18, 6, 36);
        ctx.fillStyle = "#ffe27a"; ctx.fillRect(ppx - 8, ppy - 8, 16, 16);
      } else if (p.heart) { pxHeart(ppx, ppy, 2, p.color); }
      else if (p.confetti) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.color;
        var cw2 = Math.floor(state.time * 10 + p.phase) % 2 === 0 ? 6 : 3;
        ctx.fillRect(ppx - 3, ppy - 2, cw2, 4);
        ctx.globalAlpha = 1;
      } else {
        var sz = p.size || 6;
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life)) * (p.twinkle && Math.floor(state.time * 12 + p.phase) % 3 === 0 ? 0.45 : 1);
        ctx.fillStyle = p.color; ctx.fillRect(ppx - Math.round(sz / 2), ppy - Math.round(sz / 2), sz, sz); ctx.globalAlpha = 1;
      }
    });
    state.qCoins.forEach(function (qc) { drawCoin(sx(qc.x), qc.y); });
    state.fireworks.forEach(function (rk) {
      ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(sx(rk.x)) - 3, Math.round(rk.y) - 3, 6, 6);
      ctx.fillStyle = rk.color; ctx.fillRect(Math.round(sx(rk.x)) - 2, Math.round(rk.y) + 3, 4, 5);
    });
    state.floaters.forEach(function (fl3) {
      ctx.globalAlpha = Math.max(0, Math.min(1, fl3.life * 2));
      ctx.font = '14px "Fusion Pixel 12", sans-serif'; ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "#111111";
      ctx.strokeText(fl3.text, sx(fl3.x), Math.round(fl3.y));
      ctx.fillStyle = fl3.color; ctx.fillText(fl3.text, sx(fl3.x), Math.round(fl3.y));
      ctx.textAlign = "left"; ctx.globalAlpha = 1;
    });
    if (ending && state.finishT < 2.4) {
      var flagText = "降旗 +" + state.flagScore + " 分";
      ctx.font = '20px "Fusion Pixel 12", sans-serif'; ctx.textAlign = "center"; ctx.lineWidth = 5; ctx.strokeStyle = "#000000";
      ctx.strokeText(flagText, VW / 2, 150); ctx.fillStyle = "#ffd23e"; ctx.fillText(flagText, VW / 2, 150); ctx.textAlign = "left";
    }
    if (ending && state.finishT >= 2.8) {
      ctx.font = '26px "Fusion Pixel 12", sans-serif'; ctx.textAlign = "center"; ctx.lineWidth = 6; ctx.strokeStyle = "#000000";
      ctx.strokeText("欢迎来喝喜酒！", VW / 2, VH - 26); ctx.fillStyle = "#ffd23e"; ctx.fillText("欢迎来喝喜酒！", VW / 2, VH - 26); ctx.textAlign = "left";
    }
    ctx.restore();
  }
  function frame(ts) { var dt = Math.min(0.05, (ts - state.lastTs) / 1000 || 0.016); state.lastTs = ts; update(dt); draw(); requestAnimationFrame(frame); }
  requestAnimationFrame(frame);
  var stage = el("stageWrap");
  stage.addEventListener("pointerdown", function (e) { if (state.mode === "cover" || !coverOverlay.hidden) return; e.preventDefault(); pressJump(); });
  canvas.addEventListener("touchstart", function (e) { e.preventDefault(); }, { passive: false });
  window.addEventListener("keydown", function (e) {
    if (e.code === "Escape" && !el("rankModal").hidden) { closeRankModal(); return; }
    if (e.code !== "Space") return;
    if (!el("rankModal").hidden) return;
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON") return;
    e.preventDefault();
    if (state.mode === "cover") startGame(); else pressJump();
  });
  el("startBtn").addEventListener("click", startFromTop);
  el("retryBtn").addEventListener("click", retryFromPit);
  fallOverlay.addEventListener("pointerdown", function () { retryFromPit(); });
  el("skipBtn").addEventListener("click", function () { resumeAudio(); el("inviteSection").scrollIntoView({ behavior: "smooth" }); });
  var brandLogo = document.querySelector(".logo");
  if (brandLogo) {
    var brandHoldTimer = 0;
    var cancelBrandHold = function () { if (brandHoldTimer) { clearTimeout(brandHoldTimer); brandHoldTimer = 0; } };
    brandLogo.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      cancelBrandHold();
      brandHoldTimer = setTimeout(function () {
        brandHoldTimer = 0;
        try { localStorage.clear(); } catch (err) {}
        location.reload();
      }, 1000);
    });
    brandLogo.addEventListener("pointerup", cancelBrandHold);
    brandLogo.addEventListener("pointercancel", cancelBrandHold);
    brandLogo.addEventListener("pointerleave", cancelBrandHold);
    brandLogo.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }
  function resumeAudio(fromGesture) { if (fromGesture) { audioGesture = true; setupAudioSession(); } initAudio(); if (audioCtx && audioCtx.state === "running") setBgm(); }
  setupAudioSession();
  document.addEventListener("pointerdown", function () { resumeAudio(true); }, { capture: true });
  document.addEventListener("touchstart", function () { resumeAudio(true); }, { capture: true, passive: true });
  document.addEventListener("touchend", function () { resumeAudio(true); }, { capture: true, passive: true });
  document.addEventListener("click", function () { resumeAudio(true); }, { capture: true });
  document.addEventListener("keydown", function () { resumeAudio(true); }, { capture: true });
  document.addEventListener("WeixinJSBridgeReady", function () { resumeAudio(false); }, false);
  window.addEventListener("pageshow", function (e) {
    resumeAudio(false);
    if (!e.persisted) return;
    var hasPendingOAuth = false;
    try {
      var pageState = new URLSearchParams(location.search).get("state") || "";
      var savedOAuthState = sessionStorage.getItem("wxOAuthState") || "";
      hasPendingOAuth = !!(pageState && savedOAuthState && pageState === savedOAuthState);
    } catch (err) {}
    if (hasPendingOAuth) handleWxOAuthCallback();
    else if (oauthBusy) { oauthBusy = false; setOAuthSplash(false); }
  });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) resumeAudio(false); });
  if (window.WeixinJSBridge) resumeAudio(false);
  if (clearedBefore) {
    var overlayBtns = document.querySelector(".overlay-btns");
    var overlayRow = overlayBtns && overlayBtns.querySelector(".overlay-row");
    var startBtnEl = el("startBtn"), skipBtnEl = el("skipBtn"), rankBtnEl = el("coverRankBtn");
    startBtnEl.textContent = "再来一次";
    if (overlayBtns && overlayRow && rankBtnEl) {
      startBtnEl.classList.remove("primary");
      skipBtnEl.classList.add("primary");
      overlayBtns.insertBefore(skipBtnEl, overlayRow);
      overlayRow.insertBefore(startBtnEl, rankBtnEl);
    }
    el("clearedHint").hidden = false;
    var pendingOAuthState = "";
    try { pendingOAuthState = sessionStorage.getItem("wxOAuthState") || ""; } catch (e) {}
    var pageOAuthState = new URLSearchParams(location.search).get("state") || "";
    if (!(pendingOAuthState && pageOAuthState === pendingOAuthState)) {
      setTimeout(function () { el("inviteSection").scrollIntoView(); }, 150);
    }
  }
  updateHud();
  function setText(id, v) { var n = el(id); if (n && v) n.textContent = v; }
  setText("groomName", W.groomName);
  setText("brideName", W.brideName);
  setText("inviteCopy", W.inviteCopy);
  setText("dateText", [W.dateText, [W.weekText, W.sessionText].filter(Boolean).join(" · ")].filter(Boolean).join("\n"));
  setText("startTimeText", W.startTimeText);
  setText("venueText", W.venueText);
  var pageTitle = W.shareTitle || document.title;
  var pageDesc = W.shareDesc || "";
  document.title = pageTitle;
  function setMeta(selector, value) {
    var meta = document.querySelector(selector);
    if (meta && value) meta.setAttribute("content", value);
  }
  setMeta('meta[name="description"]', pageDesc);
  setMeta('meta[property="og:title"]', pageTitle);
  setMeta('meta[property="og:description"]', pageDesc);
  setMeta('meta[name="twitter:title"]', pageTitle);
  setMeta('meta[name="twitter:description"]', pageDesc);
  setMeta('meta[itemprop="name"]', pageTitle);
  setMeta('meta[itemprop="description"]', pageDesc);
  // 微信 JS-SDK 自定义分享（聊天 + 朋友圈）；后端未配置公众号时返回 503，前端静默跳过走 og 卡片兜底。
  var wxSdkReady = false, wxSdkError = false;
  if (isWeChat && window.wx) {
    var shareUrl = location.href.split("#")[0];
    var shareImg = location.origin + "/assets/share-cover.png";
    fetch("/api/wx-signature?url=" + encodeURIComponent(shareUrl))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (sig) {
        if (!sig || !sig.appId || !sig.signature) return;
        wx.config({
          debug: false,
          appId: sig.appId,
          timestamp: sig.timestamp,
          nonceStr: sig.nonceStr,
          signature: sig.signature,
          jsApiList: ["updateAppMessageShareData", "updateTimelineShareData", "openLocation"]
        });
        wx.ready(function () {
          wxSdkReady = true;
          wxSdkError = false;
          var appData = { title: pageTitle, desc: pageDesc, link: shareUrl, imgUrl: shareImg };
          var tlData = { title: pageTitle + "｜" + (pageDesc.split("——")[0] || ""), link: shareUrl, imgUrl: shareImg };
          if (wx.updateAppMessageShareData) wx.updateAppMessageShareData(appData);
          else if (wx.onMenuShareAppMessage) wx.onMenuShareAppMessage(appData);
          if (wx.updateTimelineShareData) wx.updateTimelineShareData(tlData);
          else if (wx.onMenuShareTimeline) wx.onMenuShareTimeline(tlData);
          syncWeChatNav();
        });
        wx.error(function () { wxSdkReady = false; wxSdkError = true; syncWeChatNav(); });
      })
      .catch(function () {});
  }
  function initPhotoCarousel() {
    var mat = el("photoMat"), track = el("photoTrack"), cap = el("photoPlaceholder");
    if (!mat || !track) return;
    var prev = el("photoPrev"), next = el("photoNext"), dots = el("photoDots"), counter = el("photoCounter");
    var raw = Array.isArray(W.photoSrc) ? W.photoSrc : (W.photoSrc ? [W.photoSrc] : []);
    var requested = raw.map(function (src) { return typeof src === "string" ? src.trim() : ""; }).filter(Boolean);
    var count = 0, index = 0, press = null, lastX = 0, lastT = 0, velocity = 0, autoTimer = null;
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function width() { return mat.clientWidth || 1; }
    function setOffset(x, animate) {
      track.classList.toggle("is-animating", !!animate);
      track.style.transform = "translate3d(" + x + "px, 0, 0)";
    }
    function updateUi() {
      if (counter) counter.textContent = count > 1 ? (index + 1) + " / " + count : "";
      if (dots) {
        for (var i = 0; i < dots.children.length; i++) {
          if (i === index) dots.children[i].setAttribute("aria-current", "true");
          else dots.children[i].removeAttribute("aria-current");
        }
      }
    }
    function stopAuto() { if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; } }
    function restartAuto() {
      stopAuto();
      if (count < 2 || reduceMotion) return;
      autoTimer = setTimeout(function () {
        autoTimer = null;
        if (document.hidden || (press && press.active)) { restartAuto(); return; }
        var modal = el("rankModal");
        if (modal && !modal.hidden) { restartAuto(); return; }
        goTo(index + 1, true);
      }, 5000);
    }
    function goTo(target, animate) {
      if (count < 2) return;
      index = ((target % count) + count) % count;
      setOffset(-index * width(), animate !== false);
      updateUi();
      restartAuto();
    }
    function makeSlide(src, i) {
      var slide = document.createElement("div");
      slide.className = "photo-slide";
      if (count > 1) {
        slide.setAttribute("role", "group");
        slide.setAttribute("aria-roledescription", "幻灯片");
        slide.setAttribute("aria-label", "第 " + (i + 1) + " 张，共 " + count + " 张");
      }
      var img = document.createElement("img");
      img.src = src;
      img.alt = count > 1 ? "新人合照 " + (i + 1) : "新人合照";
      img.draggable = false;
      slide.appendChild(img);
      return slide;
    }
    function showFallback() {
      stopAuto();
      count = 0; index = 0; press = null;
      mat.classList.remove("has-multi", "is-dragging");
      track.classList.remove("is-animating");
      track.innerHTML = "";
      var img = document.createElement("img");
      img.id = "couplePhoto"; img.src = "assets/couple-photo.svg"; img.alt = "新人合照"; img.draggable = false;
      var slide = document.createElement("div"); slide.className = "photo-slide"; slide.appendChild(img); track.appendChild(slide);
      track.style.transform = "translate3d(0px, 0, 0)";
      if (cap) cap.hidden = false;
      if (prev) prev.hidden = true;
      if (next) next.hidden = true;
      if (dots) { dots.hidden = true; dots.innerHTML = ""; }
      if (counter) { counter.hidden = true; counter.textContent = ""; }
    }
    function build(sources) {
      count = sources.length;
      if (!count) { showFallback(); return; }
      track.innerHTML = "";
      sources.forEach(function (src, i) { track.appendChild(makeSlide(src, i)); });
      if (cap) cap.hidden = true;
      var multi = count > 1;
      mat.classList.toggle("has-multi", multi);
      if (prev) prev.hidden = !multi;
      if (next) next.hidden = !multi;
      if (dots) {
        dots.hidden = !multi;
        dots.innerHTML = "";
        if (multi) {
          sources.forEach(function (_, i) {
            var dot = document.createElement("button");
            dot.type = "button"; dot.className = "photo-dot"; dot.setAttribute("aria-label", "查看第 " + (i + 1) + " 张照片");
            dot.addEventListener("click", function () { goTo(i, true); });
            dots.appendChild(dot);
          });
        }
      }
      if (counter) counter.hidden = !multi;
      index = 0;
      setOffset(0, false);
      updateUi();
      requestAnimationFrame(function () { if (count > 1) setOffset(-index * width(), false); });
      restartAuto();
    }
    function probe(list, done) {
      if (!list.length) { done([]); return; }
      var ok = [], left = list.length;
      list.forEach(function (src, i) {
        var img = new Image();
        function finish(valid) {
          if (valid) ok[i] = true;
          left--;
          if (left) return;
          done(list.filter(function (_, j) { return ok[j]; }));
        }
        img.onload = function () { finish(true); };
        img.onerror = function () { finish(false); };
        img.src = src;
      });
    }
    if (prev) prev.addEventListener("click", function () { goTo(index - 1, true); });
    if (next) next.addEventListener("click", function () { goTo(index + 1, true); });
    track.addEventListener("pointerdown", function (e) {
      if (count < 2 || (e.pointerType === "mouse" && e.button !== 0)) return;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, base: -index * width(), active: false };
      lastX = e.clientX; lastT = performance.now(); velocity = 0;
    });
    track.addEventListener("pointermove", function (e) {
      if (!press || e.pointerId !== press.id) return;
      var dx = e.clientX - press.x, dy = e.clientY - press.y;
      if (!press.active) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dy) >= Math.abs(dx)) { press = null; return; }
        press.active = true;
        mat.classList.add("is-dragging");
        try { track.setPointerCapture(e.pointerId); } catch (err) {}
      }
      var now = performance.now(), dt = now - lastT;
      if (dt > 0) velocity = (e.clientX - lastX) / dt;
      lastX = e.clientX; lastT = now;
      var w = width(), pos = press.base + dx, min = -(count - 1) * w;
      if (pos > 0) pos *= 0.35;
      else if (pos < min) pos = min + (pos - min) * 0.35;
      setOffset(pos, false);
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    track.addEventListener("pointerup", function (e) {
      if (!press || e.pointerId !== press.id) return;
      var p = press, dx = e.clientX - p.x;
      press = null;
      mat.classList.remove("is-dragging");
      if (!p.active) return;
      try { track.releasePointerCapture(p.id); } catch (err) {}
      var threshold = Math.max(36, width() * 0.14), target = index;
      if (dx <= -threshold || velocity < -0.35) target = index + 1;
      else if (dx >= threshold || velocity > 0.35) target = index - 1;
      goTo(target, true);
    });
    track.addEventListener("pointercancel", function (e) {
      if (!press || e.pointerId !== press.id) return;
      var p = press; press = null;
      mat.classList.remove("is-dragging");
      if (!p.active) return;
      try { track.releasePointerCapture(p.id); } catch (err) {}
      goTo(index, true);
    });
    track.addEventListener("dragstart", function (e) { e.preventDefault(); });
    window.addEventListener("resize", function () { if (count > 1) setOffset(-index * width(), false); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) restartAuto(); });
    probe(requested, build);
  }
  initPhotoCarousel();
  function inviteMsg(t) { el("inviteMsg").textContent = t || ""; }
  function hasMapCoords() {
    if (W.locationLat === "" || W.locationLng === "" || W.locationLat == null || W.locationLng == null) return false;
    var lat = Number(W.locationLat), lng = Number(W.locationLng);
    return isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
  }
  function syncWeChatNav() {
    var main = el("actionMain");
    if (!main) return;
    var show = !!(isWeChat && hasMapCoords() && !wxSdkError && window.wx && typeof window.wx.openLocation === "function");
    main.hidden = !show;
  }
  function openWeddingMap() {
    if (!isWeChat) { inviteMsg("请分享到微信里打开，再点地点即可微信地图导航"); return; }
    if (!wxSdkReady) { inviteMsg(wxSdkError ? "微信地图暂时不可用，请稍后再试" : "微信地图正在加载，请稍后再点"); return; }
    if (!hasMapCoords() || !window.wx || typeof window.wx.openLocation !== "function") { inviteMsg("微信地图位置还没配好，请稍后再试"); return; }
    window.wx.openLocation({
      latitude: Number(W.locationLat),
      longitude: Number(W.locationLng),
      name: W.venueText || "婚礼地点",
      address: W.addressText || W.venueText || "",
      scale: 16,
      success: function () { inviteMsg(""); },
      fail: function (res) {
        var msg = (res && res.errMsg) || "";
        if (msg.indexOf("cancel") >= 0) return;
        inviteMsg("微信地图没打开，请稍后再试");
      }
    });
  }
  el("navWeChat").addEventListener("click", openWeddingMap);
  el("venueNav").addEventListener("click", openWeddingMap);
  el("venueNav").addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") { e.preventDefault(); openWeddingMap(); }
  });
  syncWeChatNav();
  var oauthBusy = false, oauthHideTimer = null;
  var wxOAuthConfigPromise = null;
  function getWxOAuthConfig() {
    if (wxOAuthConfigPromise) return wxOAuthConfigPromise;
    wxOAuthConfigPromise = fetch("/api/wx-oauth/config")
      .then(function (r) { if (!r.ok) throw new Error("config " + r.status); return r.json(); })
      .catch(function () { wxOAuthConfigPromise = null; return null; });
    return wxOAuthConfigPromise;
  }
  function setOAuthSplash(show, text) {
    var root = document.documentElement;
    var splash = document.getElementById("oauthSplash");
    var textNode = document.getElementById("oauthSplashText");
    if (show) {
      if (oauthHideTimer) { clearTimeout(oauthHideTimer); oauthHideTimer = null; }
      if (text && textNode) textNode.textContent = text;
      root.classList.remove("oauth-leaving");
      root.classList.add("oauth-pending");
      if (splash) splash.setAttribute("aria-hidden", "false");
      return;
    }
    if (!root.classList.contains("oauth-pending")) return;
    root.classList.add("oauth-leaving");
    if (splash) splash.setAttribute("aria-hidden", "true");
    if (oauthHideTimer) clearTimeout(oauthHideTimer);
    oauthHideTimer = setTimeout(function () {
      root.classList.remove("oauth-pending", "oauth-leaving");
      oauthHideTimer = null;
    }, 200);
  }
  function jumpToNode(node) {
    if (!node) return;
    var root = document.documentElement;
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    try { node.scrollIntoView({ block: "start" }); } finally { root.style.scrollBehavior = prev; }
  }
  function jumpToY(y) {
    var root = document.documentElement;
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    try { window.scrollTo(0, Math.max(0, y)); } finally { root.style.scrollBehavior = prev; }
  }
  function saveOAuthScroll(target) {
    try {
      var y = Math.round(window.scrollY || window.pageYOffset || 0);
      var node = target === "score" ? el("scoreSection") : el("inviteSection");
      sessionStorage.setItem("wxOAuthScrollY", String(y));
      sessionStorage.setItem("wxOAuthRelY", String(node ? Math.round(-node.getBoundingClientRect().top) : y));
      sessionStorage.setItem("wxOAuthScoreOpen", el("scoreSection").hidden ? "0" : "1");
    } catch (e) {}
  }
  var scoreNameInput = el("scoreName"), danmakuNameInput = el("danmakuName");
  function refreshWxNameButtons() {
    var saved = "";
    try { saved = localStorage.getItem("weddingName") || ""; } catch (e) {}
    ["wxNameBtnScore", "wxNameBtnDanmaku"].forEach(function (id) {
      var btn = el(id); if (!btn) return;
      btn.hidden = !isWeChat;
      btn.classList.toggle("is-refresh", !!saved);
      btn.textContent = saved ? "重新获取" : "一键取微信名";
    });
  }
  function rememberName(raw) {
    var v = (raw || "").trim().slice(0, 16);
    if (scoreNameInput.value !== v) scoreNameInput.value = v;
    if (danmakuNameInput.value !== v) danmakuNameInput.value = v;
    try { if (v) localStorage.setItem("weddingName", v); else localStorage.removeItem("weddingName"); } catch (e) {}
    refreshWxNameButtons();
  }
  function nameMsgNode(target) { return target === "score" ? el("scoreMsg") : el("danmakuMsg"); }
  function showNameMsg(target, text) { var node = nameMsgNode(target); if (node) node.textContent = text || ""; }
  function startWxOAuth(target) {
    if (!isWeChat) { showNameMsg(target, "请在微信中打开后再取微信昵称"); return; }
    if (oauthBusy) return;
    oauthBusy = true;
    saveOAuthScroll(target);
    showNameMsg(target, "");
    setOAuthSplash(true, "正在穿过水管去取微信昵称…");
    getWxOAuthConfig()
      .then(function (cfg) {
        if (!cfg || !cfg.appId) { wxOAuthConfigPromise = null; oauthBusy = false; setOAuthSplash(false); showNameMsg(target, "微信昵称授权暂未配置好"); return; }
        var state = Math.random().toString(36).slice(2) + Date.now().toString(36);
        sessionStorage.setItem("wxOAuthState", state);
        sessionStorage.setItem("wxOAuthReturn", target);
        var redirect = encodeURIComponent(location.origin + "/");
        location.replace("https://open.weixin.qq.com/connect/oauth2/authorize?appid=" + encodeURIComponent(cfg.appId) + "&redirect_uri=" + redirect + "&response_type=code&scope=snsapi_userinfo&state=" + encodeURIComponent(state) + "#wechat_redirect");
      })
      .catch(function () { oauthBusy = false; setOAuthSplash(false); showNameMsg(target, "网络开小差，稍后再试"); });
  }
  function restoreLastScore() {
    try {
      var savedResult = JSON.parse(localStorage.getItem("weddingLastScore") || "null");
      if (savedResult && typeof savedResult.score === "number") { finalResult = savedResult; paintResult(savedResult); return true; }
    } catch (e) {}
    return false;
  }
  function handleWxOAuthCallback() {
    var params = new URLSearchParams(location.search);
    var state = params.get("state") || "", code = params.get("code") || "";
    var savedState = "";
    try { savedState = sessionStorage.getItem("wxOAuthState") || ""; } catch (e) {}
    if (!state || !savedState || state !== savedState) return;
    oauthBusy = false;
    setOAuthSplash(true, "正在取回微信昵称…");
    var target = "danmaku";
    var savedScrollY = null, savedRelY = null, savedScoreOpen = false;
    try {
      target = sessionStorage.getItem("wxOAuthReturn") || "danmaku";
      var rawY = sessionStorage.getItem("wxOAuthScrollY");
      var rawRel = sessionStorage.getItem("wxOAuthRelY");
      if (rawY !== null && rawY !== "" && isFinite(Number(rawY))) savedScrollY = Math.max(0, Number(rawY));
      if (rawRel !== null && rawRel !== "" && isFinite(Number(rawRel))) savedRelY = Number(rawRel);
      savedScoreOpen = sessionStorage.getItem("wxOAuthScoreOpen") === "1";
      ["wxOAuthState", "wxOAuthReturn", "wxOAuthScrollY", "wxOAuthRelY", "wxOAuthScoreOpen"].forEach(function (k) { sessionStorage.removeItem(k); });
    } catch (e) {}
    function cleanUrl() {
      var u = new URL(location.href);
      u.searchParams.delete("code"); u.searchParams.delete("state");
      history.replaceState(null, "", u.pathname + (u.searchParams.toString() ? "?" + u.searchParams.toString() : "") + u.hash);
    }
    function finishToTarget() {
      setOAuthSplash(false);
      if (savedScoreOpen || target === "score") {
        if (!restoreLastScore()) el("scoreSection").hidden = false;
      }
      var node = target === "score" ? el("scoreSection") : el("inviteSection");
      var y = null;
      if (savedRelY !== null && node) y = node.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0) + savedRelY;
      else if (savedScrollY !== null) y = savedScrollY;
      if (y !== null) jumpToY(y);
      else jumpToNode(node);
    }
    if (!code) { cleanUrl(); showNameMsg(target, "微信授权未完成，可再点一次按钮"); finishToTarget(); return; }
    fetch("/api/wx-oauth/userinfo?code=" + encodeURIComponent(code))
      .then(function (r) { return r.json().then(function (data) { return { ok: r.ok, data: data }; }); })
      .then(function (res) {
        cleanUrl();
        if (!res.ok || !res.data || !res.data.nickname) { showNameMsg(target, (res.data && res.data.error) || "获取微信昵称失败"); finishToTarget(); return; }
        rememberName(res.data.nickname);
        showNameMsg(target, "已填入微信昵称：" + res.data.nickname);
        finishToTarget();
      })
      .catch(function () { cleanUrl(); showNameMsg(target, "网络开小差，昵称没取到"); finishToTarget(); });
  }
  var savedName = localStorage.getItem("weddingName") || "";
  if (savedName) { scoreNameInput.value = savedName; danmakuNameInput.value = savedName; }
  scoreNameInput.addEventListener("input", function () { rememberName(scoreNameInput.value); });
  danmakuNameInput.addEventListener("input", function () { rememberName(danmakuNameInput.value); });
  [["wxNameBtnScore", "score"], ["wxNameBtnDanmaku", "danmaku"]].forEach(function (pair) {
    var btn = el(pair[0]); if (!btn) return;
    btn.addEventListener("click", function () { startWxOAuth(pair[1]); });
  });
  refreshWxNameButtons();
  if (isWeChat) {
    try { if (!sessionStorage.getItem("wxOAuthState")) getWxOAuthConfig(); } catch (e) { getWxOAuthConfig(); }
  }
  function fallbackCopy(txt) { var ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e) {} document.body.removeChild(ta); }
  el("shareBtn").addEventListener("click", function () {
    if (isWeChat) { inviteMsg("点右上角「···」→ 发送给朋友 / 分享到朋友圈，标题和封面已配好！"); return; }
    var data = { title: W.shareTitle || "我们结婚啦！", text: W.shareDesc || "", url: location.href };
    if (navigator.share) navigator.share(data).then(function () { inviteMsg("分享成功，谢谢！"); }, function () {});
    else { fallbackCopy(location.href); inviteMsg("链接已复制！微信里请点右上角「···」分享到朋友圈/好友"); }
  });
  el("replayBtn").addEventListener("click", function () { el("gameSection").scrollIntoView({ behavior: "smooth" }); setTimeout(startGame, 350); });
  var dmList = [], myEntryId = localStorage.getItem("weddingEntryId") || "";
  var dmStage = el("danmakuStage");
  function fmtTime(ts) { var d = new Date(ts); function p(n) { return (n < 10 ? "0" : "") + n; } return p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes()); }
  var lastScores = [], rankModal = el("rankModal"), rankReturnFocus = null;
  function renderLeaderboard(scores) {
    lastScores = Array.isArray(scores) ? scores : [];
    [el("leaderboard"), el("rankModalList")].forEach(function (ol) {
      if (!ol) return;
      ol.innerHTML = "";
      if (!lastScores.length) { ol.innerHTML = "<li class='empty'><span class='lb-name'>还没有人上榜，快来拿第一！</span></li>"; return; }
      lastScores.forEach(function (s) {
        var li = document.createElement("li"); if (s.id === myEntryId) li.className = "me";
        var left = document.createElement("span"); left.className = "lb-name"; left.textContent = s.name;
        var right = document.createElement("span"); right.textContent = s.score + " 分 · 金币" + s.coins + " · 降旗" + (s.flagScore || 0) + " · 剩" + s.remaining + "s" + (s.perfect ? " · 零掉坑" : "");
        li.appendChild(left); li.appendChild(right); ol.appendChild(li);
      });
    });
  }
  function openRankModal(trigger) {
    rankReturnFocus = trigger || document.activeElement;
    rankModal.hidden = false;
    document.documentElement.classList.add("rank-open");
    var msg = el("rankModalMsg");
    msg.textContent = lastScores.length ? "" : "正在读取排行榜…";
    el("rankModalClose").focus();
    fetchState().then(function (data) {
      if (rankModal.hidden) return;
      msg.textContent = data ? "" : "网络开小差，排行榜没刷出来";
    });
  }
  function closeRankModal() {
    if (rankModal.hidden) return;
    rankModal.hidden = true;
    document.documentElement.classList.remove("rank-open");
    if (rankReturnFocus && rankReturnFocus.focus) rankReturnFocus.focus();
    rankReturnFocus = null;
  }
  el("coverRankBtn").addEventListener("click", function () { openRankModal(this); });
  el("inviteRankBtn").addEventListener("click", function () { openRankModal(this); });
  el("rankModalClose").addEventListener("click", closeRankModal);
  rankModal.addEventListener("click", function (e) { if (e.target === rankModal) closeRankModal(); });
  function renderDanmakuList() {
    var ul = el("danmakuList"); ul.innerHTML = "";
    dmList.slice().reverse().slice(0, 30).forEach(function (d) {
      var li = document.createElement("li");
      var main = document.createElement("span");
      var nm = document.createElement("span"); nm.className = "dm-name"; nm.textContent = d.name + "：";
      var tx = document.createElement("span"); tx.textContent = d.text;
      var tm = document.createElement("span"); tm.className = "dm-time"; tm.textContent = fmtTime(d.createdAt);
      main.appendChild(nm); main.appendChild(tx); main.appendChild(document.createTextNode("  ")); main.appendChild(tm);
      li.appendChild(main);
      ul.appendChild(li);
    });
  }
  function spawnFlyDanmaku(item) {
    if (!dmStage || !item) return;
    var div = document.createElement("div"); div.className = "danmaku-fly";
    div.textContent = item.name + "：" + item.text;
    div.style.top = (8 + Math.random() * 70) + "%";
    div.style.animationDuration = (9 + Math.random() * 5) + "s";
    div.style.color = ["#fff", "#ffd23e", "#ffb3c6", "#b3e5fc"][Math.floor(Math.random() * 4)];
    dmStage.appendChild(div);
    setTimeout(function () { div.remove(); }, 15000);
  }
  function fetchState() {
    return fetch("/api/state").then(function (r) { if (!r.ok) throw new Error("state " + r.status); return r.json(); }).then(function (data) { dmList = data.danmaku || []; renderLeaderboard(data.scores || []); renderDanmakuList(); return data; }).catch(function () { return null; });
  }
  fetchState();
  setInterval(function () { if (dmList.length && Math.random() < 0.8) spawnFlyDanmaku(dmList[Math.floor(Math.random() * dmList.length)]); }, 3200);
  setInterval(function () { var r = el("inviteSection").getBoundingClientRect(); if (r.top < window.innerHeight && r.bottom > 0 && dmList.length && Math.random() < 0.6) spawnFlyDanmaku(dmList[Math.floor(Math.random() * dmList.length)]); }, 2000);
  el("scoreForm").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!finalResult) { el("scoreMsg").textContent = "先通关一次，再上榜哦！"; return; }
    var rawName = el("scoreName").value.trim();
    var name = rawName || localStorage.getItem("weddingName") || "匿名亲友";
    if (rawName) rememberName(rawName);
    fetch("/api/score", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign({ name: name }, finalResult)) })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.error) { el("scoreMsg").textContent = data.error; return; }
        myEntryId = data.entry.id; localStorage.setItem("weddingEntryId", myEntryId);
        renderLeaderboard(data.scores || []);
        var rank = (data.scores || []).findIndex(function (s) { return s.id === myEntryId; }) + 1;
        el("scoreMsg").textContent = "上榜成功！当前第 " + rank + " 名，恭喜" + name + "！";
      })
      .catch(function () { el("scoreMsg").textContent = "网络开小差，纪录先留在本地啦"; });
  });
  var QUICK = ["新婚快乐！", "百年好合！", "早生贵子！", "天长地久！", "恭喜恭喜！", "来喝喜酒！"];
  var quickBox = el("quickPhrases");
  QUICK.forEach(function (t) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.addEventListener("click", function () { sendDanmaku(t); }); quickBox.appendChild(b); });
  el("danmakuText").addEventListener("input", function () { el("danmakuCount").textContent = el("danmakuText").value.length + "/30"; });
  el("danmakuForm").addEventListener("submit", function (e) { e.preventDefault(); sendDanmaku(el("danmakuText").value.trim()); });
  var dmBusy = false;
  function sendDanmaku(text) {
    if (dmBusy) { el("danmakuMsg").textContent = "慢一点，5 秒后再发"; return; }
    if (!text) { el("danmakuMsg").textContent = "先写一句祝福吧"; return; }
    var rawName = el("danmakuName").value.trim();
    var name = rawName || "匿名亲友";
    if (rawName) rememberName(rawName);
    dmBusy = true;
    fetch("/api/danmaku", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name, text: text.slice(0, 30) }) })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.error) { dmBusy = false; el("danmakuMsg").textContent = data.error; return; }
        dmList = data.danmaku || dmList; renderDanmakuList();
        if (data.entry) spawnFlyDanmaku(data.entry);
        el("danmakuText").value = ""; el("danmakuCount").textContent = "0/30";
        el("danmakuMsg").textContent = "祝福已发射！";
      })
      .catch(function () { el("danmakuMsg").textContent = "网络开小差，稍后再试"; })
      .then(function () { setTimeout(function () { dmBusy = false; }, 5000); });
  }
  handleWxOAuthCallback();
  resumeAudio();
})();
