/* Mosquito Killer - plain HTML/canvas game. No framework, no network calls. */
(function () {
  "use strict";

  var CFG = GAME_CONFIG;
  var HIT_RADIUS = 34;      // tap distance (in CSS px, at 800px screen height) that counts as a hit
  var BEAM_TIME = 0.2;      // seconds a shot stays on screen
  var GROUP_STEP_Y = 44;    // px between members of one group, height (x U); above HIT_RADIUS so taps pick one

  function $(id) { return document.getElementById(id); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ---------------------------------------------------------------------------
  // Level rules (also written in README.md)
  // ---------------------------------------------------------------------------
  function levelCount(level) { return 10 + 2 * (level - 1); }                  // L1 = 10, L100 = 208
  // Distance a mosquito flies from off-screen on one side to off-screen on the other (px).
  function flightWidth() { return W + 120 * U; }
  // Mosquito speed in px/s. Level 1 is set so the flight lasts exactly as long as the
  // buzz clips at BASE_RATE (config.js MOSQUITO_SYNC). Each level after is 1/60 faster.
  function levelSpeed(level) { return level1MosquitoSpeed(flightWidth()) * (1 + (level - 1) / 60); }
  function levelSpawnGap(level) { return Math.max(420, 1100 - 7 * (level - 1)); } // ms between spawns (one spawn = one group)
  function levelGroupSize(level) {                                            // 1, 2 or 3 mosquitoes in one spawn (rule in config.js)
    for (var i = 0; i < MOSQUITO_GROUPS.length; i++) {
      var b = MOSQUITO_GROUPS[i];
      if (level < b.fromLevel || level > b.toLevel) continue;
      var r = Math.random();
      if (r < b.tripleChance) return 3;
      if (r < b.tripleChance + b.pairChance) return 2;
      return 1;
    }
    return 1;
  }
  function scoreFor(kills, missed) { return Math.max(0, 10 * kills - 25 * missed); }

  // ---------------------------------------------------------------------------
  // Storage: this device only (browser localStorage). Nothing is sent anywhere.
  // ---------------------------------------------------------------------------
  var Store = {
    data: { profiles: {}, lastKey: null },
    load: function () {
      var d = null;
      try { d = JSON.parse(localStorage.getItem(CFG.STORAGE_KEY) || "null"); } catch (e) { d = null; }
      if (!d || typeof d !== "object" || !d.profiles || typeof d.profiles !== "object") {
        d = { profiles: {}, lastKey: null };
      }
      this.data = d;
    },
    save: function () {
      try { localStorage.setItem(CFG.STORAGE_KEY, JSON.stringify(this.data)); } catch (e) { /* storage full or blocked */ }
    }
  };

  function keyOf(name) { return name.trim().toLowerCase(); }
  function hasProfiles() { return Object.keys(Store.data.profiles).length > 0; }
  function currentProfile() { return Store.data.profiles[Store.data.lastKey] || null; }
  function characterById(id) {
    for (var i = 0; i < CHARACTERS.length; i++) if (CHARACTERS[i].id === id) return CHARACTERS[i];
    return CHARACTERS[0];
  }

  // ---------------------------------------------------------------------------
  // Sound. Mosquito buzz clips come from small pools so they can be reused.
  // Lip sync reads the voice clip's position and a loudness curve computed in config.js.
  // ---------------------------------------------------------------------------
  var Sfx = {
    enabled: true,
    unlocked: false,
    buzzPools: [],
    init: function () {
      var self = this;
      MOSQUITO_BUZZ_SOUNDS.forEach(function (src) {
        var pool = [];
        for (var i = 0; i < 16; i++) {
          var a = new Audio(src);
          a.preload = "auto";
          a.volume = 0.5;
          pool.push(a);
        }
        self.buzzPools.push(pool);
      });
      CHARACTERS.forEach(function (c) {
        c.voiceEl = new Audio(c.voice);
        c.voiceEl.preload = "auto";
        c.img = new Image();
        c.img.src = c.image;
      });
    },
    // Runs on the first tap, so tablet browsers allow sound later on.
    unlock: function () {
      if (this.unlocked) return;
      this.unlocked = true;
      var all = [];
      this.buzzPools.forEach(function (p) { all = all.concat(p); });
      CHARACTERS.forEach(function (c) { all.push(c.voiceEl); });
      all.forEach(function (a) {
        a.muted = true;
        var done = function () { a.pause(); a.currentTime = 0; a.muted = false; };
        var p = a.play();
        if (p && p.then) p.then(done, function () { a.muted = false; });
        else done();
      });
    },
    // index 0 = enter clip (rising pitch), index 1 = exit clip (falling pitch).
    // rate = playbackRate (slower = longer and deeper). The pool grows when every clip is
    // busy, so each mosquito on screen gets its own buzz.
    play: function (index, rate) {
      if (!this.enabled || !this.buzzPools[index]) return null;
      var pool = this.buzzPools[index];
      var a = null;
      for (var i = 0; i < pool.length && !a; i++) if (pool[i].paused) a = pool[i];
      if (!a) {
        a = new Audio(MOSQUITO_BUZZ_SOUNDS[index]);
        a.preload = "auto";
        pool.push(a);
      }
      a.volume = 0.5;
      a.preservesPitch = false; a.mozPreservesPitch = false; a.webkitPreservesPitch = false;
      a.playbackRate = rate || 1;
      try { a.currentTime = 0; } catch (e) { /* not loaded yet */ }
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
      return a;
    }
  };

  // Mouth state for lip sync
  var mouth = { active: false, startMs: 0, char: null, open: 0 };

  function playVoice(c) {
    mouth.active = true;
    mouth.startMs = performance.now();
    mouth.char = c;
    if (!Sfx.enabled || !c.voiceEl) return;
    try {
      c.voiceEl.pause();
      c.voiceEl.currentTime = 0;
      var p = c.voiceEl.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) { /* ignore */ }
  }

  // Mouth opening (0..1) for this moment. While the voice plays, it follows the voice's position.
  // If sound is off or blocked, it follows the clock for the clip length instead.
  // It returns 0 and stops once the clip has ended.
  function mouthTarget(now) {
    if (!mouth.active || !mouth.char) return 0;
    var c = mouth.char, L = c.lipsync, t, v = c.voiceEl;
    if (Sfx.enabled && v && v.ended) { mouth.active = false; return 0; }
    if (Sfx.enabled && v && !v.paused) t = v.currentTime;
    else t = (now - mouth.startMs) / 1000;
    if (t < 0 || t >= L.seconds) { mouth.active = false; return 0; }
    var i = Math.min(Math.floor(t / L.frameSeconds), L.levels.length - 1);
    return L.levels[i] || 0;
  }

  // ---------------------------------------------------------------------------
  // Canvas and layout
  // ---------------------------------------------------------------------------
  var canvas = $("game-canvas");
  var ctx = canvas.getContext("2d");
  var W = 0, H = 0, DPR = 1, U = 1;
  var bed = { x: 0, y: 0, w: 0, h: 0, s: 1 };
  var flyTop = 0, flyBottom = 0;
  var bgGrad = null;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    layout();
  }

  function layout() {
    var c = game ? game.char : CHARACTERS[0];
    var crop = c.bedCrop;
    U = clamp(Math.min(W, H) / 800, 0.5, 2);
    var s = Math.min((W * 0.92) / crop.w, (H * 0.4) / crop.h);
    bed.s = s;
    bed.w = crop.w * s;
    bed.h = crop.h * s;
    bed.x = (W - bed.w) / 2;
    bed.y = H - bed.h - Math.max(6, H * 0.01);
    flyTop = Math.max(H * 0.12, 84);
    flyBottom = bed.y + bed.h * 0.15;
    bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, "#cfe9ff");
    bgGrad.addColorStop(0.7, "#eef7ff");
    bgGrad.addColorStop(1, "#e4efff");
  }

  // Converts a position given in percent of the whole character image (x, y) to screen pixels.
  function pctToScreen(c, p) {
    var crop = c.bedCrop;
    var px = p.x / 100 * c.imageSize.w;
    var py = p.y / 100 * c.imageSize.h;
    return {
      x: bed.x + (px - crop.x) * bed.s,
      y: bed.y + (py - crop.y) * bed.s
    };
  }

  // Where the shot starts and where the aim starts from: the shooting hand (config.js shotOrigin).
  function shotOrigin() {
    return pctToScreen(game.char, game.char.shotOrigin);
  }

  // ---------------------------------------------------------------------------
  // Game state
  // ---------------------------------------------------------------------------
  var game = null;

  function newGame(level, char) {
    return {
      level: level,
      char: char,
      count: levelCount(level),
      kills: 0,
      missed: 0,
      speed: levelSpeed(level),
      gap: levelSpawnGap(level),
      spawnIn: 700,
      mos: [],
      parts: [],
      beams: [],
      state: "playing",   // playing | ending | over
      result: null,       // won | lost
      endIn: 0
    };
  }

  // One spawn event: a single mosquito, or a pair or triple from the group rule.
  // Members share one lane (same direction, height band and wobble), so they keep their
  // spacing and do not overlap. Never more on screen than the level still needs.
  function spawnGroup() {
    var g = game;
    var alive = 0;
    for (var i = 0; i < g.mos.length; i++) if (g.mos[i].alive) alive++;
    var size = Math.min(levelGroupSize(g.level), g.count - g.kills - alive);
    if (size < 1) return;

    var half = (size - 1) / 2 * GROUP_STEP_Y * U;
    var y0 = rand(flyTop, Math.max(flyTop + 1, flyBottom));
    var lane = {
      dir: Math.random() < 0.5 ? 1 : -1,
      baseY: clamp(y0, flyTop + half, Math.max(flyTop + half, flyBottom - half)),
      amp: rand(12, 30) * U,
      freq: rand(1.6, 2.6),
      phase: rand(0, Math.PI * 2)
    };
    for (var k = 0; k < size; k++) spawnMosquito(lane, k, size);
  }

  // Share of each flight spent on the enter clip. The rest is the exit clip.
  function enterShare() {
    return MOSQUITO_SYNC.ENTER_SECONDS / (MOSQUITO_SYNC.ENTER_SECONDS + MOSQUITO_SYNC.EXIT_SECONDS);
  }

  // Creates one mosquito. slot 0 is the leader; the others sit lower or higher on the same start line.
  function spawnMosquito(lane, slot, size) {
    var g = game;
    var dir = lane.dir;
    var y = lane.baseY + (slot - (size - 1) / 2) * GROUP_STEP_Y * U;
    var D = flightWidth();
    var speed = g.speed * rand(0.9, 1.1);
    var m = {
      x: dir > 0 ? -60 * U : W + 60 * U,
      y: y,
      baseY: y,
      dir: dir,
      speed: speed,
      amp: lane.amp,
      freq: lane.freq,
      phase: lane.phase,
      wing: rand(0, Math.PI * 2),
      t: 0,
      alive: true,
      killed: false,
      // Buzz: the enter clip plays until the mosquito reaches its path, then the exit clip
      // plays until it leaves the screen. Both are stretched by the same rate, so the
      // buzz lasts the whole flight.
      stage: "enter",
      travel: 0,
      enterDist: enterShare() * D,
      rate: buzzPlaybackRate(speed, level1MosquitoSpeed(D)),
      buzz: null
    };
    m.buzz = Sfx.play(0, m.rate);
    g.mos.push(m);
  }

  function stopBuzz(m) {
    if (!m.buzz) return;
    try { m.buzz.pause(); m.buzz.currentTime = 0; } catch (e) { /* ignore */ }
    m.buzz = null;
  }

  function stopAllBuzz() {
    if (game) game.mos.forEach(stopBuzz);
  }

  // Moves from the enter clip to the exit clip when the mosquito reaches its path, and
  // fades the exit clip out as the mosquito leaves the screen.
  function updateBuzz(m, D) {
    if (m.stage === "enter" && m.travel >= m.enterDist) {
      stopBuzz(m);
      m.stage = "exit";
      m.buzz = Sfx.play(1, m.rate);
    }
    if (m.stage === "exit" && m.buzz) {
      var left = (D - m.travel) / (D - m.enterDist);
      m.buzz.volume = 0.5 * clamp(left, 0, 1);
    }
  }

  function burst(x, y) {
    var cols = ["#b30000", "#ff3b3b", "#ffd23f", "#ffffff"];
    for (var i = 0; i < 14; i++) {
      var a = rand(0, Math.PI * 2), sp = rand(80, 260) * U;
      game.parts.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.5, max: 0.5, r: rand(2, 4) * U, col: cols[i % cols.length]
      });
    }
  }

  function onMissed() {
    var g = game;
    if (g.state !== "playing") return;
    g.missed++;
    if (g.missed >= CFG.MAX_MISSED) {
      g.state = "ending";
      g.result = "lost";
      g.endIn = 0.8;
    }
  }

  function killMosquito(m) {
    var g = game;
    m.alive = false;
    m.killed = true;
    g.kills++;
    stopBuzz(m);
    burst(m.x, m.y);
    playVoice(g.char);
    if (g.kills >= g.count) {
      g.state = "ending";
      g.result = "won";
      g.endIn = 0.8;
    }
  }

  function fireAt(px, py) {
    var g = game;
    if (!g || g.state !== "playing") return;
    var mz = shotOrigin();
    var target = null, best = Infinity;
    var r = HIT_RADIUS * U;
    for (var i = 0; i < g.mos.length; i++) {
      var m = g.mos[i];
      if (!m.alive) continue;
      var d = Math.hypot(m.x - px, m.y - py);
      if (d <= r && d < best) { best = d; target = m; }
    }
    var ex, ey;
    if (target) {
      ex = target.x; ey = target.y;
    } else {
      var dx = px - mz.x, dy = py - mz.y, len = Math.hypot(dx, dy) || 1;
      ex = mz.x + (dx / len) * (W + H);
      ey = mz.y + (dy / len) * (W + H);
    }
    g.beams.push({ x0: mz.x, y0: mz.y, x1: ex, y1: ey, life: BEAM_TIME });
    if (target) killMosquito(target);
  }

  function finishLevel() {
    var g = game;
    g.state = "over";
    stopAllBuzz();
    var p = currentProfile();
    var score = scoreFor(g.kills, g.missed);
    if (p) {
      var key = String(g.level);
      if (p.best[key] == null || score > p.best[key]) p.best[key] = score;
      if (g.result === "won") {
        p.unlocked = Math.max(p.unlocked, Math.min(CFG.MAX_LEVEL, g.level + 1));
      }
      Store.save();
    }
    showEndOverlay(g, score);
  }

  // ---------------------------------------------------------------------------
  // Update
  // ---------------------------------------------------------------------------
  function update(dt) {
    var g = game;
    if (g.state === "playing") {
      g.spawnIn -= dt * 1000;
      if (g.spawnIn <= 0) {
        spawnGroup();
        g.spawnIn = g.gap * rand(0.8, 1.2);
      }
    }

    var edgeL = -60 * U, edgeR = W + 60 * U;
    var D = flightWidth();
    var live = g.state !== "over";   // after the level ends, no buzz changes
    for (var j = 0; j < g.mos.length; j++) {
      var m = g.mos[j];
      if (!m.alive) continue;
      m.t += dt;
      m.x += m.dir * m.speed * dt;
      m.travel += m.speed * dt;
      m.y = m.baseY + Math.sin(m.t * m.freq + m.phase) * m.amp;
      m.wing += dt * 45;
      if (live) updateBuzz(m, D);
      if ((m.dir > 0 && m.x > edgeR) || (m.dir < 0 && m.x < edgeL)) {
        m.alive = false;
        stopBuzz(m);
        onMissed();
      }
    }
    g.mos = g.mos.filter(function (m) { return m.alive; });

    g.parts.forEach(function (p) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 200 * U * dt;
      p.life -= dt;
    });
    g.parts = g.parts.filter(function (p) { return p.life > 0; });

    g.beams.forEach(function (b) { b.life -= dt; });
    g.beams = g.beams.filter(function (b) { return b.life > 0; });

    if (g.state === "ending") {
      g.endIn -= dt;
      if (g.endIn <= 0) finishLevel();
    }
  }

  // ---------------------------------------------------------------------------
  // Draw
  // ---------------------------------------------------------------------------
  function drawMosquito(m) {
    var s = U;
    var flap = Math.sin(m.wing);
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(m.dir * s, s);
    ctx.lineCap = "round";

    // legs
    ctx.strokeStyle = "#2b1d1d";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(6, 3); ctx.lineTo(14, 14); ctx.lineTo(10, 19);
    ctx.moveTo(0, 3); ctx.lineTo(0, 14); ctx.lineTo(-4, 19);
    ctx.moveTo(-8, 3); ctx.lineTo(-14, 12); ctx.lineTo(-20, 16);
    ctx.stroke();

    // wings
    ctx.fillStyle = "rgba(230, 240, 255, 0.8)";
    ctx.strokeStyle = "rgba(90, 120, 170, 0.8)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(-4, -9, 18, 3 + 6 * Math.abs(flap), -0.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-2, -7, 16, 2.5 + 5 * Math.abs(flap), -0.35, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // body
    ctx.fillStyle = "#3b2a2a";
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(240, 240, 240, 0.85)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    [-12, -6, 0, 6].forEach(function (x) { ctx.moveTo(x, -4); ctx.lineTo(x - 2, 4); });
    ctx.stroke();

    // head, eye, nose
    ctx.fillStyle = "#2b1d1d";
    ctx.beginPath(); ctx.arc(22, -1, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#2b1d1d";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(26, -1); ctx.lineTo(40, 0); ctx.stroke();
    ctx.fillStyle = "#ff4d4d";
    ctx.beginPath(); ctx.arc(23, -2.5, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Dark open mouth on the character's face. Opens with the voice loudness (o, 0..1).
  // Below a small opening nothing is drawn, so the painted mouth shows through.
  function drawMouth(c, o) {
    if (o < 0.03) return;
    var p = pctToScreen(c, c.mouth), k = bed.s;
    ctx.save();
    ctx.fillStyle = "#2a0609";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, (2 + 12 * o) * k, (1 + 7 * o) * k, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function draw(now) {
    var g = game, c = g.char;
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    var img = c.img;
    if (img && img.complete && img.naturalWidth) {
      ctx.globalCompositeOperation = "multiply";
      ctx.drawImage(img, c.bedCrop.x, c.bedCrop.y, c.bedCrop.w, c.bedCrop.h, bed.x, bed.y, bed.w, bed.h);
      ctx.globalCompositeOperation = "source-over";
    }

    var target = mouthTarget(now);
    if (!mouth.active) mouth.open = 0;
    else mouth.open += (target - mouth.open) * Math.min(1, 0.03 * 1000 / 60);
    drawMouth(c, mouth.open);

    g.mos.forEach(drawMosquito);

    var mz = shotOrigin();
    g.beams.forEach(function (b) {
      var a = clamp(b.life / BEAM_TIME, 0, 1);
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(255, 170, 30, " + (0.85 * a).toFixed(3) + ")";
      ctx.lineWidth = 10 * U * a + 2;
      ctx.beginPath(); ctx.moveTo(b.x0, b.y0); ctx.lineTo(b.x1, b.y1); ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, " + a.toFixed(3) + ")";
      ctx.lineWidth = 3 * U * a + 1;
      ctx.beginPath(); ctx.moveTo(b.x0, b.y0); ctx.lineTo(b.x1, b.y1); ctx.stroke();
    });
    g.beams.forEach(function (b) {
      var a = clamp(b.life / BEAM_TIME, 0, 1);
      ctx.fillStyle = "rgba(255, 220, 120, " + (0.8 * a).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(mz.x, mz.y, (10 + 10 * a) * U, 0, Math.PI * 2); ctx.fill();
    });

    g.parts.forEach(function (p) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------------
  // HUD
  // ---------------------------------------------------------------------------
  var hud = { level: $("hud-level"), missed: $("hud-missed"), left: $("hud-left") };
  var hudCache = { level: null, missed: null, left: null };

  function updateHud() {
    var g = game;
    var values = {
      level: "Level " + g.level + " of " + CFG.MAX_LEVEL,
      missed: "Missed " + g.missed + " / " + CFG.MAX_MISSED,
      left: "Left " + Math.max(0, g.count - g.kills)
    };
    ["level", "missed", "left"].forEach(function (k) {
      if (hudCache[k] !== values[k]) {
        hudCache[k] = values[k];
        hud[k].textContent = values[k];
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Screens
  // ---------------------------------------------------------------------------
  var SCREENS = ["screen-start", "screen-profile", "screen-create", "screen-menu", "screen-game"];
  function showScreen(id) {
    SCREENS.forEach(function (s) { $(s).classList.toggle("active", s === id); });
    if (id === "screen-game") resize();
  }

  var endAction = null;
  function showEndOverlay(g, score) {
    var title, text, mainLabel;
    var overlay = $("overlay-end");
    if (g.result === "won") {
      title = "Level " + g.level + " cleared!";
      if (g.level >= CFG.MAX_LEVEL) {
        text = "You cleared all " + CFG.MAX_LEVEL + " levels. Score: " + score + ".";
        mainLabel = "Back to menu";
        endAction = goMenu;
      } else {
        text = "Score: " + score + ". Next up: level " + (g.level + 1) + " with " + levelCount(g.level + 1) + " mosquitoes.";
        mainLabel = "Next level";
        endAction = function () { startLevel(g.level + 1); };
      }
    } else {
      title = "Game over";
      text = "You missed " + CFG.MAX_MISSED + " mosquitoes on level " + g.level + ". Score: " + score + ".";
      mainLabel = "Restart level " + g.level;
      endAction = function () { startLevel(g.level); };
    }
    $("end-title").textContent = title;
    $("end-text").textContent = text;
    $("btn-end-main").textContent = mainLabel;
    overlay.hidden = false;
  }

  function goMenu() {
    stopAllBuzz();
    game = null;
    overlayHide();
    renderMenu();
    showScreen("screen-menu");
  }
  function overlayHide() { $("overlay-end").hidden = true; }

  function startLevel(level) {
    var p = currentProfile();
    if (!p) { renderMenu(); return; }
    Sfx.enabled = !!p.sound;
    stopAllBuzz();
    mouth.open = 0;
    mouth.active = false;
    game = newGame(level, characterById(p.character));
    hudCache = { level: null, missed: null, left: null };
    overlayHide();
    layout();
    showScreen("screen-game");
    updateHud();
  }

  // ---------------------------------------------------------------------------
  // Profiles
  // ---------------------------------------------------------------------------
  // ---------------------------------------------------------------------------
  // One-time notice (18+, abusive words, headphones, volume). Shown once per device,
  // before the first profile screen, and accepted with the button. Text: policy.js.
  // ---------------------------------------------------------------------------
  var noticeNext = null;
  function noticeAccepted() { return Store.data.noticeVersion === POLICY_NOTICE.version; }
  function renderNotice() {
    $("notice-title").textContent = POLICY_NOTICE.title;
    var list = $("notice-list");
    list.innerHTML = "";
    POLICY_NOTICE.points.forEach(function (pt) {
      var li = el("li", "notice-point");
      li.appendChild(el("span", "notice-hi", pt.hinglish));
      li.appendChild(el("span", "notice-en", pt.english));
      list.appendChild(li);
    });
    $("btn-notice-ok").textContent = POLICY_NOTICE.button;
  }
  // Runs next() at once if the notice was accepted; otherwise shows it first.
  function gate(next) {
    if (noticeAccepted()) { next(); return; }
    noticeNext = next;
    renderNotice();
    $("overlay-notice").hidden = false;
    $("btn-notice-ok").focus();
  }
  function acceptNotice() {
    Store.data.noticeVersion = POLICY_NOTICE.version;
    Store.save();
    $("overlay-notice").hidden = true;
    var next = noticeNext;
    noticeNext = null;
    if (next) next();
  }

  function showProfiles() {
    if (!hasProfiles()) { showCreate(); return; }
    renderProfiles();
    $("profile-error").textContent = "";
    showScreen("screen-profile");
  }

  function renderProfiles() {
    var list = $("profile-list");
    list.innerHTML = "";
    var profiles = Store.data.profiles;
    var keys = Object.keys(profiles).sort(function (a, b) {
      return (profiles[a].created || 0) - (profiles[b].created || 0);
    });
    keys.forEach(function (k) {
      var p = profiles[k];
      var li = el("li", "profile-item");
      var card = el("button", "profile-card");
      card.type = "button";
      card.setAttribute("data-action", "select");
      card.setAttribute("data-key", k);
      card.appendChild(el("strong", "pname", p.name));
      card.appendChild(el("span", "plevel", "Level " + p.unlocked + " of " + CFG.MAX_LEVEL));
      var reset = el("button", "link-btn", "Reset progress");
      reset.type = "button";
      reset.setAttribute("data-action", "reset");
      reset.setAttribute("data-key", k);
      li.appendChild(card);
      li.appendChild(reset);
      list.appendChild(li);
    });
  }

  function selectProfile(k) {
    Store.data.lastKey = k;
    Store.save();
    renderMenu();
    showScreen("screen-menu");
  }

  function resetProfile(k) {
    var p = Store.data.profiles[k];
    if (!p) return;
    if (!window.confirm("Reset progress for " + p.name + "? Levels and best scores will go back to the start.")) return;
    p.unlocked = 1;
    p.best = {};
    Store.save();
    renderProfiles();
  }

  // Create-profile form: name and age are required, and the Terms and Privacy Policy must be agreed to.
  function showCreate() {
    $("input-name").value = "";
    $("input-age").value = "";
    $("input-consent").checked = false;
    $("create-error").textContent = "";
    $("btn-create-back").hidden = !hasProfiles();
    showScreen("screen-create");
  }

  function createProfile() {
    var err = $("create-error");
    var name = $("input-name").value.trim().replace(/\s+/g, " ");
    var ageText = $("input-age").value.trim();
    var age = parseInt(ageText, 10);
    err.textContent = "";
    if (!name) { err.textContent = "Please type a name."; return; }
    if (!/^\d{1,3}$/.test(ageText) || age < 1 || age > 120) { err.textContent = "Please type your age."; return; }
    if (age < POLICY_AGE_LIMIT) {
      // No profile is created. The age is not saved.
      err.textContent = "Sorry, only players aged " + POLICY_AGE_LIMIT + " or above can create a profile on this device.";
      return;
    }
    if (!$("input-consent").checked) {
      err.textContent = "Please tick the box to agree to the Terms and Privacy Policy.";
      return;
    }
    var k = keyOf(name);
    if (Store.data.profiles[k]) {
      err.textContent = "That name is already used on this device. Pick it from the list, or type another name.";
      return;
    }
    Store.data.profiles[k] = {
      name: name,
      created: Date.now(),
      agreedAt: new Date().toISOString(),
      policyVersion: POLICY_VERSION,
      unlocked: 1,
      best: {},
      character: CHARACTERS[0].id,
      sound: true
    };
    selectProfile(k);
  }

  // ---------------------------------------------------------------------------
  // Menu
  // ---------------------------------------------------------------------------
  function renderMenu() {
    var p = currentProfile();
    if (!p) { showProfiles(); return; }
    $("menu-who").textContent = p.name + " · Level " + p.unlocked + " of " + CFG.MAX_LEVEL;

    var wrap = $("character-list");
    wrap.innerHTML = "";
    CHARACTERS.forEach(function (c) {
      var card = el("button", "char-card" + (p.character === c.id ? " selected" : ""));
      card.type = "button";
      card.setAttribute("data-char", c.id);
      var pic = el("div", "pic");
      var img = el("img");
      img.src = c.image;
      img.alt = "";
      // Show only the cardCrop part of the image (3:4): the head and shoulders fill the card.
      // Positions are percent of the card: width and left use the card width, top uses the card height (4/3 of width).
      var cc = c.cardCrop;
      img.style.width = (c.imageSize.w / cc.w * 100) + "%";
      img.style.left = (-cc.x / cc.w * 100) + "%";
      img.style.top = (-cc.y / cc.w * 75) + "%";
      pic.appendChild(img);
      card.appendChild(pic);
      card.appendChild(el("span", "cname", c.name));
      card.appendChild(el("span", "csub", CFG.CHARACTER_SUBLINE));
      wrap.appendChild(card);
    });

    $("menu-level").textContent = "Level " + p.unlocked + " of " + CFG.MAX_LEVEL + " (" + levelCount(p.unlocked) + " mosquitoes)";
    var best = p.best[String(p.unlocked)];
    $("menu-best").textContent = best != null ? "Best score on this level: " + best : "Not played this level yet";
    $("btn-play").textContent = "Play level " + p.unlocked;
    $("btn-sound").textContent = "Sound: " + (p.sound ? "on" : "off");
  }

  // ---------------------------------------------------------------------------
  // Events
  // ---------------------------------------------------------------------------
  $("game-name").textContent = CFG.GAME_NAME;
  document.title = CFG.GAME_NAME;
  $("powered-by").textContent = CFG.POWERED_BY;
  $("age-limit-note").textContent = "Only players aged " + POLICY_AGE_LIMIT + " or above can create a profile.";

  $("btn-start").addEventListener("click", function () {
    Sfx.unlock();
    gate(showProfiles);
  });
  $("btn-start").addEventListener("pointerdown", function () { Sfx.unlock(); });
  $("btn-notice-ok").addEventListener("click", function () { acceptNotice(); });
  $("btn-profile-back").addEventListener("click", function () { showScreen("screen-start"); });
  $("btn-profile-new").addEventListener("click", function () { gate(showCreate); });
  $("btn-create-back").addEventListener("click", function () { showProfiles(); });
  $("form-create").addEventListener("submit", function (e) {
    e.preventDefault();
    Sfx.unlock();
    createProfile();
  });
  $("profile-list").addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("button[data-action]") : null;
    if (!btn) return;
    var k = btn.getAttribute("data-key");
    if (btn.getAttribute("data-action") === "select") { Sfx.unlock(); selectProfile(k); }
    else resetProfile(k);
  });
  $("btn-switch").addEventListener("click", function () { showProfiles(); });
  $("character-list").addEventListener("click", function (e) {
    var card = e.target.closest ? e.target.closest("button[data-char]") : null;
    var p = currentProfile();
    if (!card || !p) return;
    p.character = card.getAttribute("data-char");
    Store.save();
    renderMenu();
  });
  $("btn-play").addEventListener("click", function () {
    Sfx.unlock();
    gate(function () {
      var p = currentProfile();
      if (p) startLevel(p.unlocked);
    });
  });
  $("btn-sound").addEventListener("click", function () {
    var p = currentProfile();
    if (!p) return;
    p.sound = !p.sound;
    Sfx.enabled = p.sound;
    Store.save();
    renderMenu();
  });
  $("btn-quit").addEventListener("click", function () { goMenu(); });
  $("btn-end-main").addEventListener("click", function () {
    Sfx.unlock();
    if (endAction) endAction();
  });
  $("btn-end-menu").addEventListener("click", function () { goMenu(); });

  canvas.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    Sfx.unlock();
    if (!game || game.state !== "playing") return;
    fireAt(e.clientX, e.clientY);
  }, { passive: false });
  canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", resize);

  // Main loop: only does work while the game screen is showing
  var last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (!game || !$("screen-game").classList.contains("active")) { last = now; return; }
    var dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (game.state !== "over") update(dt);
    draw(now);
    updateHud();
  }

  // Start
  Store.load();
  Sfx.init();
  mouth.open = 0;
  resize();
  requestAnimationFrame(loop);
})();
