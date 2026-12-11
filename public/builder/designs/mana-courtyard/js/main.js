/* Into the courtyard: all motion and forms. Content comes from the settings. */
(function () {
  'use strict';
  var C = window.MANA, d = document;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var q = new URLSearchParams(location.search);
  var guest = { to: (q.get('to') || '').trim().slice(0, 40), recOnly: false };
  var entered = false;
  function esc(s) { var x = d.createElement('div'); x.textContent = s; return x.innerHTML; }

  /* ---------- content from config ---------- */
  var W = C.wedding, R = C.reception, TZ = C.timezone || 'Asia/Kolkata';
  function fmt(v, o) { var x = new Date(v); if (isNaN(x)) return ''; o.timeZone = TZ; return new Intl.DateTimeFormat('en-GB', o).format(x); }
  function clock(v) { return fmt(v, { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase(); }
  function join(a) { return a.filter(Boolean).join(' · '); }
  W.time = clock(W.start); R.time = [clock(R.start), clock(R.end)].filter(Boolean).join(' – ');
  var made = {
    longDay: fmt(W.start, { weekday: 'long' }) + ', ' + fmt(W.start, { day: 'numeric', month: 'long', year: 'numeric' }),
    venueLine: join([W.venue, W.place]), dd: fmt(W.start, { day: 'numeric' }), day: fmt(W.start, { weekday: 'long' }),
    month: fmt(W.start, { month: 'long' }), year: fmt(W.start, { year: 'numeric' }), monthYear: fmt(W.start, { month: 'long', year: 'numeric' }),
    recDay: fmt(R.start, { weekday: 'long' }) + ', ' + fmt(R.start, { day: 'numeric', month: 'long' }),
    footLine: join([fmt(W.start, { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, ' · '), W.venue])
  };
  function get(p) { return p[0] === '@' ? made[p.slice(1)] : p.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, C); }
  // a line left empty takes no room
  $$('[data-t]').forEach(function (el) { var v = get(el.dataset.t); el.textContent = v || ''; if (!v) el.hidden = true; });
  $$('[data-ml]').forEach(function (el) { el.textContent = (C.labels || {})[el.dataset.ml] || ''; });
  function put(sel, v) { var el = $(sel); el.textContent = v || ''; el.hidden = !v; }
  function maps(el, u) { el.href = u || '#'; el.hidden = !u; }
  put('#mhTime', W.time); put('#mhArrive', W.arrive); put('#mhNote', W.note); put('#mhHl', W.highlight); put('#mhSadhya', W.feast);
  $('#mhVenue').innerHTML = esc(W.venue || '') + '<span>' + esc(W.place || '') + '</span>';
  maps($('#mhMap'), W.map); maps($('#rcMap'), R.map);
  put('#rcTime', R.time); put('#rcDress', R.dress);
  $('#rcVenue').innerHTML = esc(R.venue || '') + '<span>' + esc(R.place || '') + '</span>';
  put('#blInv', C.blessing.invocation); put('#blShloka', C.blessing.shloka); put('#blFaith', C.blessing.line);
  if (guest.to) $('#gDear').textContent = 'Dear ' + guest.to + ',';

  // families
  function fam(f) {
    var par = (f.parents || []).filter(function (p) { return p.name; }).map(function (p) {
      return p.remembered ? '<span class="late">the late ' + esc(p.name) + ' <i class="diya" title="In loving memory"></i></span>' : esc(p.name);
    }).join(' <em>&amp;</em> ');
    return '<p class="lbl">' + esc(f.label) + '</p><p class="nm">' + esc(f.name) + '</p><p class="rel">' + esc(f.relation) + '</p>' +
      '<p class="par">' + par + '</p><p class="hs">' + esc(f.house) + '</p>' + (f.siblings ? '<p class="sib">' + esc(f.siblings) + '</p>' : '');
  }
  $('#fmBride').innerHTML = fam(C.families.bride);
  $('#fmGroom').innerHTML = fam(C.families.groom);

  // travel cards
  var T = C.travel, cards = [];
  function card(k, t, p, more) { if (t) cards.push('<div class="tv-card r"><p class="k">' + k + '</p><h3>' + esc(t) + '</h3>' + (p ? '<p>' + esc(p) + '</p>' : '') + (more || '') + '</div>'); }
  card('By air', T.byAir, T.byAirNote); card('By train', T.byTrain, T.byTrainNote);
  card('Between the two', T.between && 'Morning to evening', T.between, T.route ? '<div class="acts"><a class="btn line" target="_blank" rel="noopener" href="' + esc(T.route) + '">See the route</a></div>' : '');
  $$('[data-stop]').forEach(function (p) { var s = (T.stops || [])[+p.dataset.stop]; if (!s || !s.name) { p.hidden = true; return; } $('b', p).textContent = s.name; $('small', p).textContent = s.note || ''; });
  if (T.hotels && T.hotels.length) cards.push('<div class="tv-card r"><p class="k">Where to stay</p><h3>Rooms nearby</h3><ul>' +
    T.hotels.map(function (h) { return '<li>' + (h.map ? '<a target="_blank" rel="noopener" href="' + esc(h.map) + '">' + esc(h.name) + '</a>' : esc(h.name)) + '</li>'; }).join('') + '</ul></div>');
  T.contacts = (T.contacts || []).filter(function (c) { return c.name && /\d/.test(c.phone); }).map(function (c) { return { name: c.name, show: c.phone, phone: c.phone.replace(/\D/g, '') }; });
  if (T.contacts.length) cards.push('<div class="tv-card r"><p class="k">Need help?</p><h3>Call or WhatsApp</h3><ul>' +
    T.contacts.map(function (c) { return '<li>' + esc(c.name) + ' · <a href="https://wa.me/' + c.phone + '" target="_blank" rel="noopener">' + esc(c.show) + '</a></li>'; }).join('') + '</ul></div>');
  $('#tvCards').innerHTML = cards.join('');
  if (T.contacts && T.contacts.length) {
    var c0 = T.contacts[0];
    $('#contactLine').innerHTML = 'Questions? ' + esc(c0.name) + ' · <a href="https://wa.me/' + c0.phone + '" target="_blank" rel="noopener">WhatsApp</a>';
    $('#contactLine').hidden = false;
  }

  // story frames
  $('#stFrames').innerHTML = C.story.frames.map(function (s, i, all) {
    return '<div class="st-f' + (i === all.length - 1 ? ' last' : '') + '"><i class="nail"></i><div class="hang"><div class="st-pic">' +
      '<div class="ph"><img src="' + esc(s.photo) + '" alt="' + esc(s.text) + '" decoding="async" style="object-position:50% 30%"></div>' +
      '<img class="fr" src="img/frame.webp" alt=""><i class="glow"></i></div>' +
      '<p class="st-cap"><b>' + esc(s.year) + '</b><span>' + esc(s.text) + '</span></p></div></div>';
  }).join('');

  /* ---------- letter-by-letter ---------- */
  $$('[data-split]').forEach(function (el) {
    var i = 0;
    el.innerHTML = el.textContent.split('').map(function (ch) {
      return '<span class="ch" style="--i:' + (i++) + '">' + (ch === ' ' ? ' ' : esc(ch)) + '</span>';
    }).join('');
  });

  /* ---------- sound: a soft temple bell (synthesised) and the flute track ---------- */
  var AC = window.AudioContext || window.webkitAudioContext;
  var actx = null, soundOn = false, music = null, mGain = null, musicWanted = false, musicBtn = $('#music');
  function audio() { if (!actx && AC) { try { actx = new AC(); } catch (e) {} } if (actx && actx.state === 'suspended') actx.resume(); return actx; }
  function bell(when, base, vol) {
    if (!actx) return;
    var t = actx.currentTime + (when || 0), out = actx.createGain();
    out.gain.value = vol || 0.22; out.connect(actx.destination);
    [[1, 1, 4.5], [2.01, .5, 3.2], [2.76, .35, 2.6], [5.4, .18, 1.6], [8.93, .08, 1]].forEach(function (p) {
      var o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = (base || 523) * p[0]; o.type = 'sine';
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p[1], t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + p[2]);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + p[2] + .1);
    });
  }
  function chime() { if (soundOn) { bell(0, 784, .1); bell(.18, 1046, .08); } }
  // the music runs through a gain node so it can fade on phones too (iOS ignores audio.volume)
  function musicLevel(v, secs) {
    if (mGain) {
      var t = actx.currentTime, g = mGain.gain;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + secs);
    } else if (music) music.volume = v;
  }
  function playMusic(slow) {
    if (!C.music) return;
    audio();
    if (!music) {
      music = new Audio(); music.src = C.music; music.loop = true; music.preload = 'auto'; music.setAttribute('playsinline', '');
      if (actx) { try { var src = actx.createMediaElementSource(music); mGain = actx.createGain(); mGain.gain.value = 0; src.connect(mGain); mGain.connect(actx.destination); } catch (e) { mGain = null; } }
      if (!mGain) music.volume = 0;
    }
    musicWanted = true; setMusicUI();
    var pr = music.play();
    if (pr && pr.catch) pr.catch(function () { musicWanted = false; setMusicUI(); });
    musicLevel(.75, slow ? 4 : 1.2);
  }
  function stopMusic() {
    musicWanted = false; setMusicUI();
    if (!music) return;
    musicLevel(0, .6);
    setTimeout(function () { if (!musicWanted) music.pause(); }, 650);
  }
  function setMusicUI() {
    musicBtn.classList.toggle('on', musicWanted);
    musicBtn.setAttribute('aria-pressed', musicWanted);
    musicBtn.setAttribute('aria-label', musicWanted ? 'Pause music' : 'Play music');
  }
  musicBtn.addEventListener('click', function () { if (musicWanted) stopMusic(); else { soundOn = true; playMusic(false); } });
  d.addEventListener('visibilitychange', function () {
    if (!music || !musicWanted) return;
    if (d.hidden) music.pause(); else { var pr = music.play(); if (pr && pr.catch) pr.catch(function () {}); }
  });

  /* ---------- 0 · Gate: the doors swing in and we walk through the doorway ---------- */
  var gate = $('#gate'), stage = $('#gStage'), gDoor = $('#gDoor'), gateK = 0, G = {};
  function fitGate() {
    if (gate.classList.contains('open')) return;
    var vw = innerWidth, vh = innerHeight, ar = 864 / 1536;
    var w = Math.max(vw, vh * ar), h = w / ar;
    var top = clamp(vh * 0.56 - h * 0.5273, vh - h, 0), left = (vw - w) / 2;
    stage.style.width = w + 'px'; stage.style.height = h + 'px';
    stage.style.left = left + 'px'; stage.style.top = top + 'px';
    G = { cx: left + w * .5, cy: top + h * .5273, hw: w * 252 / 864, hh: h * 408 / 1536 };
    gDoor.style.setProperty('--persp', Math.round(G.hw * 2.2) + 'px');
  }
  fitGate(); addEventListener('resize', fitGate);
  function petals(box, n) {
    if (reduce) return;
    for (var i = 0; i < n; i++) {
      var p = d.createElement('img');
      p.className = 'petal'; p.alt = ''; p.src = 'img/jasmine-' + (1 + (i * 4) % 9) + '.webp';
      p.style.left = (5 + Math.random() * 90) + '%';
      p.style.width = (14 + Math.random() * 16) + 'px';
      p.style.setProperty('--t', (13 + Math.random() * 9) + 's');
      p.style.setProperty('--d', (-Math.random() * 18) + 's');
      p.style.setProperty('--sx', (Math.random() * 120 - 60) + 'px');
      box.appendChild(p);
    }
  }
  petals($('#gPetals'), 9);
  // the names on the gate write in
  setTimeout(function () { $$('.g-names .nm').forEach(function (n) { n.classList.add('on'); }); }, 500);

  function ease(z) { return z < .5 ? 4 * z * z * z : 1 - Math.pow(-2 * z + 2, 3) / 2; }
  function openGate(withSound) {
    if (gate.classList.contains('open')) return;
    if (withSound) {
      if (audio()) { soundOn = true; bell(0.15, 523, .2); bell(2.1, 392, .12); }
      playMusic(true);
    }
    gate.classList.add('open');
    // the entrance animations hold opacity, so fade the words out with a later animation
    [$('.g-text'), $('.g-act')].forEach(function (el) {
      if (el.animate) el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: 600, fill: 'forwards' });
    });
    if (reduce) { finishGate(); return; }
    // camera move: from the gate, through the doorway, into the courtyard behind it
    var vw = innerWidth, vh = innerHeight, S = Math.max(vw / G.hw, vh / G.hh) * 1.12;
    var dx = vw / 2 - G.cx, dy = vh / 2 - G.cy, t0 = performance.now(), Z0 = 700, ZD = 2700, inside = false;
    (function walk(now) {
      var z = clamp((now - t0 - Z0) / ZD, 0, 1), e = ease(z);
      stage.style.transform = 'translate(' + (dx * e).toFixed(1) + 'px,' + (dy * e).toFixed(1) + 'px) scale(' + Math.pow(S, e).toFixed(4) + ')';
      stage.style.opacity = (1 - clamp((z - .8) / .2, 0, 1)).toFixed(3);
      gateK = e; courtyard();
      if (z > .72 && !inside) { inside = true; enter(); }
      if (z < 1) requestAnimationFrame(walk); else finishGate();
    })(t0);
    // a hidden tab gets no animation frames: make sure the guest still gets in
    setTimeout(function () { if (!gate.classList.contains('gone')) finishGate(); }, Z0 + ZD + 900);
  }
  function finishGate() { gateK = 1; gate.classList.add('gone'); d.body.classList.remove('locked'); enter(); }
  $('#gOpen').addEventListener('click', function () { openGate(true); });
  $('#gQuiet').addEventListener('click', function () { openGate(false); });
  var ty = null;
  gate.addEventListener('touchstart', function (e) { ty = e.touches[0].clientY; }, { passive: true });
  gate.addEventListener('touchmove', function (e) { if (ty !== null && ty - e.touches[0].clientY > 50) openGate(false); }, { passive: true });
  gate.addEventListener('wheel', function (e) { if (e.deltaY > 20) openGate(false); }, { passive: true });
  addEventListener('keydown', function (e) { if (!entered && (e.key === 'Enter' || e.key === ' ')) { if (d.activeElement === d.body) openGate(false); } });
  function enter() {
    if (entered) return;
    entered = true; d.body.classList.remove('locked');
    scrollTo(0, 0); sy = 0; measure(); update();
    if (C.music) musicBtn.hidden = false;
    kick();
  }

  /* ---------- helpers ----------
     All motion reads a smoothed scroll position (sy) and section boxes measured once,
     so nothing asks the browser for layout while animating. */
  var sy = scrollY, SVH = innerHeight, probe = d.createElement('div');
  probe.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:100svh;visibility:hidden;pointer-events:none';
  d.body.appendChild(probe);
  function box(el) { if (!el || !el.isConnected) return null; var r = el.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; }
  function prog(b) {       // 0..1 through a pinned section
    if (!b) return 0;
    var len = b.h - SVH;
    return len > 0 ? clamp((sy - b.top) / len, 0, 1) : 0;
  }
  function seen(b) {       // 0 when the top enters the bottom of the screen, 1 when the bottom leaves the top
    return b ? clamp((SVH - (b.top - sy)) / (SVH + b.h), 0, 1) : 0;
  }
  function vis(b) { return b && b.top - sy < SVH + 60 && b.top + b.h - sy > -60; }
  var revs = new Map();
  function stepReveal(sec, p) {
    var list = revs.get(sec);
    if (!list) { list = $$('.r[data-at]', sec).map(function (el) { return { el: el, at: +el.dataset.at, on: false }; }); revs.set(sec, list); }
    list.forEach(function (o) { var on = p >= o.at; if (on !== o.on) { o.on = on; o.el.classList.toggle('on', on); } });
  }
  function css(el, k, v) { if (el['_' + k] !== v) { el['_' + k] = v; el.style[k] = v; } }

  /* ---------- 1 · Courtyard: light shaft, rain ---------- */
  var cy = $('#courtyard'), cyImg = $('#cyImg'), shaft = $('#cyShaft'), cv = $('#cyRain'), cx2 = cv.getContext('2d');
  var drops = [], ripples = [], specks = [], rainI = 0, cyP = 0, cyS = 1, cyT = 0;
  function sizeRain() {
    var dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; cx2.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  sizeRain(); addEventListener('resize', sizeRain);
  // painting coordinates (0..1 of courtyard.webp) -> screen, following object-fit:cover and the stage's scale
  var CY_AR = 864 / 1536, SKY = .118, FLOOR0 = .585, FLOOR1 = .655;
  function cyPt(fx, fy, W, H) {
    var dw, dh; if (W / H > CY_AR) { dw = W; dh = W / CY_AR; } else { dh = H; dw = H * CY_AR; }
    var x = (W - dw) * .5 + fx * dw, y = (H - dh) * .4 + fy * dh + cyT * H;
    return [W / 2 + cyS * (x - W / 2), H / 2 + cyS * (y - H / 2), cyS * dh / 1536];
  }
  function newDrop(o) {
    o = o || {}; o.fx = .23 + Math.random() * .54; o.fy = FLOOR0 + Math.random() * (FLOOR1 - FLOOR0);
    o.d = (o.fy - FLOOR0) / (FLOOR1 - FLOOR0); o.f = -Math.random() * .5; o.v = .016 + Math.random() * .008; o.a = .3 + Math.random() * .35;
    return o;
  }
  function rain() {
    var w = cv.clientWidth, h = cv.clientHeight;
    cx2.clearRect(0, 0, w, h);
    var want = Math.round(70 * rainI);
    while (drops.length < want) drops.push(newDrop());
    cx2.lineWidth = 1; cx2.lineCap = 'round';
    for (var i = drops.length - 1; i >= 0; i--) {
      var o = drops[i];
      o.f += o.v;
      var top = cyPt(o.fx - .03, SKY, w, h), bot = cyPt(o.fx, o.fy, w, h), k = bot[2];
      if (o.f >= 1) {                       // it lands on the stone floor: a ring and a few flecks
        var sc = k * (.7 + .6 * o.d);
        ripples.push({ x: bot[0], y: bot[1], r: 1, s: sc, a: .5 * (.6 + .4 * o.d) });
        for (var q = 0; q < 2 + (Math.random() * 2 | 0); q++) specks.push({ x: bot[0], y: bot[1], vx: (Math.random() - .5) * 2.4 * sc, vy: -(1.2 + Math.random() * 1.6) * sc, g: .22 * sc, y0: bot[1], a: .7 });
        if (drops.length > want) drops.splice(i, 1); else newDrop(o);
        continue;
      }
      if (o.f < 0) continue;
      var x = top[0] + (bot[0] - top[0]) * o.f, y = top[1] + (bot[1] - top[1]) * o.f;
      var len = (14 + 16 * o.d) * k * 1.6, lit = clamp(1 - Math.abs(x - w / 2) / (w * .3), 0, 1);
      var tail = Math.min(len, (bot[1] - top[1]) * o.f);
      cx2.strokeStyle = 'rgba(255,' + Math.round(226 + 20 * lit) + ',' + Math.round(170 + 50 * lit) + ',' + (o.a * (.45 + .55 * o.d) * (.5 + .5 * lit)).toFixed(3) + ')';
      cx2.beginPath(); cx2.moveTo(x, y); cx2.lineTo(x - tail * .06, y - tail); cx2.stroke();
    }
    for (var j = ripples.length - 1; j >= 0; j--) {
      var rp = ripples[j]; rp.r += .55; rp.a -= .018;
      if (rp.a <= 0) { ripples.splice(j, 1); continue; }
      cx2.strokeStyle = 'rgba(255,235,195,' + rp.a.toFixed(3) + ')';
      cx2.beginPath(); cx2.ellipse(rp.x, rp.y, rp.r * 2.4 * rp.s, rp.r * .55 * rp.s, 0, 0, Math.PI * 2); cx2.stroke();
    }
    cx2.fillStyle = 'rgba(255,240,210,.7)';
    for (var m = specks.length - 1; m >= 0; m--) {
      var sp = specks[m]; sp.x += sp.vx; sp.y += sp.vy; sp.vy += sp.g;
      if (sp.y > sp.y0) { specks.splice(m, 1); continue; }
      cx2.fillRect(sp.x, sp.y, 1.4, 1.4);
    }
  }
  var cyHint = $('#cyHint');
  function courtyard() {
    var p = cyP = prog(L.cy);
    // gateK: 0 while seen through the doorway, 1 once inside; the courtyard drifts closer as we walk in
    cyS = 1 + .16 * gateK - .16 * p; cyT = p * -.02;
    css(cyImg, 'transform', 'scale(' + cyS.toFixed(4) + ') translateY(' + (p * -2).toFixed(3) + '%)');
    css(shaft, 'opacity', (clamp(p * 4, 0, 1) * (1 - clamp((p - .75) * 4, 0, 1)) * .95).toFixed(3));
    rainI = reduce ? 0 : clamp(.25 + Math.sin(Math.PI * clamp(p * 1.1, 0, 1)) * .75, 0, 1);
    if (entered) stepReveal(cy, p + .001);
    css(cyHint, 'opacity', p > .03 ? '0' : '1');
  }

  /* ---------- 2 · Blessing: five wicks, then the candle ---------- */
  var bl = $('#blessing'), flames = $$('.bl-lamp .fl'), candleF = $('#blCandle .fl'), blShadow = $('#blShadow'), blWarm = $('#blWarm'), blDark = $('#blDark'), blDisc = $('#blDisc');
  function blessing() {
    var p = prog(L.bl), lit = 0;
    css(blShadow, 'transform', 'translateX(' + (-30 + p * 150).toFixed(2) + 'vw) skewX(-14deg)');
    flames.forEach(function (f, i) { var on = p >= .06 + i * .07 || reduce; if (f._on !== on) { f._on = on; f.classList.toggle('lit', on); } if (on) lit++; });
    if (C.candle) candleF.classList.toggle('lit', p >= .46 || reduce);
    // the room starts in the courtyard's dusk and fills with lamplight as the wicks catch
    var glow = clamp((p - .05) / .34, 0, 1), dark = reduce ? '0' : (1 - clamp((p - .36) / .08, 0, 1)).toFixed(3);
    css(blDisc, 'transform', 'scale(' + (3.6 * Math.pow(glow, 1.5)).toFixed(4) + ')');
    css(blDark, 'opacity', dark); css(blDisc, 'opacity', dark);
    css(blWarm, 'opacity', (lit / 5 * .9).toFixed(2));
    stepReveal(bl, p);
  }

  /* ---------- 3 · Muhurtham: kasavu border draws, sun and roof rise ---------- */
  var mh = $('#muhurtham'), frame = $('#mhFrame'), framed = false, mhSun = $('#mhSun'), mhMandap = $('#mhMandap');
  function sizeFrame() {
    if (!mh.isConnected) return;
    var w = frame.clientWidth, h = frame.clientHeight;
    [[$('.k1', frame), 0], [$('.k2', frame), 7]].forEach(function (a) {
      var r = a[0], i = a[1];
      r.setAttribute('x', i); r.setAttribute('y', i); r.setAttribute('width', w - 2 * i); r.setAttribute('height', h - 2 * i); r.setAttribute('rx', 4);
      var len = 2 * (w + h - 4 * i);
      r.style.strokeDasharray = len; if (!framed) r.style.strokeDashoffset = reduce ? 0 : len;
    });
  }
  sizeFrame(); addEventListener('resize', sizeFrame);
  function muhurtham() {
    if (!mh.isConnected) return;
    var s = seen(L.mh);
    css(mhSun, 'transform', 'translate(-50%,' + (60 - s * 90).toFixed(2) + '%)');
    var up = reduce ? 1 : clamp(s * 1.7, 0, 1), ue = 1 - Math.pow(1 - up, 3);
    css(mhMandap, 'transform', 'translate(-50%,' + (30 - ue * 30).toFixed(2) + '%) scale(' + (.94 + ue * .06).toFixed(4) + ')');
    css(mhMandap, 'opacity', Math.min(1, up * 2.2).toFixed(3));
    if (!framed && s > .18) {
      framed = true;
      $$('rect', frame).forEach(function (r, i) { r.style.transition = 'stroke-dashoffset ' + (3.2 + i * .6) + 's cubic-bezier(.4,0,.2,1)'; r.style.strokeDashoffset = 0; });
      chime();
    }
  }

  /* ---------- 4 · Story: frames on a cord, sliding sideways ---------- */
  var st = $('#story'), track = $('#stTrack'), fr = $$('.st-f'), swing = fr.map(function () { return 0; });
  var garland = $('#stGarland'), stW = 0, stLast = 0, stVel = 0, stPad = 0, stFw = 0, hangs = fr.map(function (f) { return $('.hang', f); }), stVW = 0, stVH = 0;
  function sizeStory() {
    var vw = innerWidth, vh = SVH;
    if (vw === stVW && Math.abs(vh - stVH) < 2) return;   // ignore the phone URL bar sliding
    stVW = vw; stVH = vh;
    var fw = Math.min(vw * .74, 380), trackH = vh * .58;
    // jasmine garland: two swags per frame, nails where they meet
    var sw = fw / 2, gw = sw / .9133, gh = gw * 411 / 900, gx = gw * .0428, gy = gw * 14 / 900, ny = 24;
    var drop = Math.round(ny - gy + gh + 14 - 30);
    var pw = Math.min(fw * .86, (trackH - 110 - drop) * 906 / 1182);
    var pad = (vw - fw) / 2; stPad = pad; stFw = fw;
    fr.forEach(function (f) { f.style.setProperty('--fw', fw + 'px'); f.style.setProperty('--pw', pw + 'px'); f.style.setProperty('--drop', drop + 'px'); });
    $('#stFrames').style.paddingLeft = pad + 'px';
    stW = pad * 2 + fr.length * fw;
    $('#stFrames').style.width = stW + 'px';
    if (!reduce) st.style.height = (vh + (stW - vw) * 1.25 + vh * .35) + 'px';
    var html = '', nails = '', m = 0, x0 = pad + fw / 2;
    while (x0 - m * sw > -sw) m++;
    for (var x = x0 - m * sw, k = -m; x < stW + sw; x += sw, k++) {
      html += '<img src="img/garland.webp" alt="" decoding="async" style="left:' + (x - gx).toFixed(1) + 'px;top:' + (ny - gy).toFixed(1) + 'px;width:' + gw.toFixed(1) + 'px">';
      if (k % 2) nails += '<i style="left:' + x.toFixed(1) + 'px;top:' + ny + 'px"></i>';
    }
    garland.innerHTML = html + nails;
  }
  function story() {
    var p = prog(L.st), vw = innerWidth;
    stepReveal(st, p);
    if (reduce) return;
    var hold = .12, t = clamp((p - hold) / (1 - hold * 2), 0, 1);
    var x = -t * (stW - vw);
    stVel = stVel * .8 + (x - stLast) * .2; stLast = x;
    css(track, 'transform', 'translate3d(' + x.toFixed(1) + 'px,0,0)');
    css(garland, 'transform', 'scaleY(' + (1 + clamp(Math.abs(stVel) * .006, 0, .1)).toFixed(3) + ')');
    fr.forEach(function (f, i) {
      var dc = (stPad + i * stFw + stFw / 2 + x - vw / 2) / vw;
      var target = clamp(-dc * 10 + stVel * .25, -14, 14);
      swing[i] += (target - swing[i]) * .14;
      if (Math.abs(target - swing[i]) < .02) swing[i] = target;
      css(hangs[i], 'transform', 'rotate(' + swing[i].toFixed(2) + 'deg)');
      var on = Math.abs(dc) < .3; if (f._on !== on) { f._on = on; f.classList.toggle('on', on); }
    });
  }

  /* ---------- 5 · Reception: dusk to night, lanterns light ---------- */
  var rc = $('#reception'), lans = $$('.lan'), rcNight = $('#rcNight'), rcImg = $('#rcImg'), rcFade = $('#rcFade');
  function reception() {
    var p = prog(L.rc), n = clamp((p - .04) / .5, 0, 1);
    css(rcFade, 'opacity', (1 - clamp(p * 7, 0, 1)).toFixed(3));
    css(rcNight, 'opacity', (n * .75).toFixed(3));
    css(rcImg, 'transform', 'scale(' + (1.1 - p * .1).toFixed(4) + ')');
    lans.forEach(function (l, i) { var on = p >= .1 + i * .06 || reduce; if (l._on !== on) { l._on = on; l.classList.toggle('lit', on); } });
    stepReveal(rc, p);
  }

  /* ---------- 6 · Families: gold threads meet at one lamp ---------- */
  var fm = $('#families'), fmMid = $('.fm-mid'), th = $('#fmThread'), thA = $('.a', th), thB = $('.b', th), thLen = [0, 0];
  function sizeThread() {
    var box = $('#fmWings').getBoundingClientRect(), b = $('#fmBride').getBoundingClientRect(), g = $('#fmGroom').getBoundingClientRect(), m = $('.fm-mid').getBoundingClientRect();
    var mx = m.left + m.width / 2 - box.left, my = m.top + m.height / 2 - box.top, a, bb;
    if (innerWidth >= 760) {
      var y1 = b.top + b.height / 2 - box.top;
      a = 'M' + (b.right - box.left + 6) + ' ' + y1 + ' C' + (mx - 30) + ' ' + y1 + ' ' + (mx - 40) + ' ' + my + ' ' + (m.left - box.left + 4) + ' ' + my;
      bb = 'M' + (g.left - box.left - 6) + ' ' + y1 + ' C' + (mx + 30) + ' ' + y1 + ' ' + (mx + 40) + ' ' + my + ' ' + (m.right - box.left - 4) + ' ' + my;
    } else {
      var y0 = b.bottom - box.top + 4, y1b = m.top - box.top + 10, y2 = g.top - box.top - 4, y3 = m.bottom - box.top - 4, h1 = (y0 + y1b) / 2, h2 = (y2 + y3) / 2;
      a = 'M' + mx + ' ' + y0 + ' L' + mx + ' ' + y1b;
      bb = 'M' + mx + ' ' + y2 + ' L' + mx + ' ' + y3; void h1; void h2;
    }
    thA.setAttribute('d', a); thB.setAttribute('d', bb);
    thLen = [thA.getTotalLength(), thB.getTotalLength()];
    [thA, thB].forEach(function (pth, i) { pth.style.strokeDasharray = thLen[i]; });
  }
  // the little nilavilakku between the two families lights wick by wick when it reaches the middle of the screen
  var fmIO = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return; fmIO.disconnect();
    $$('.fl', fmMid).forEach(function (f, i) { f.style.transitionDelay = (i * .22) + 's'; f.classList.add('lit'); });
  }, { rootMargin: '0px 0px -35% 0px', threshold: .6 });
  fmIO.observe(fmMid);
  function families() {
    var s = seen(L.fw), t = reduce ? 1 : clamp((s - .2) / .35, 0, 1);
    css(thA, 'strokeDashoffset', (thLen[0] * (1 - t)).toFixed(1));
    css(thB, 'strokeDashoffset', (thLen[1] * (1 - t)).toFixed(1));
    css(fmMid, 'transform', 'scale(' + (.6 + .4 * t).toFixed(3) + ')');
    css(fmMid, 'opacity', (.3 + .7 * t).toFixed(3));
  }

  /* ---------- 7 · Travel: the route draws, pins drop ---------- */
  var map = $('#tvMap'), route = $('#tvRoute'), rLen = route.getTotalLength(), pins = $$('.pin-pt', map);
  route.style.strokeDasharray = rLen;
  pins.forEach(function (p) { var b = p.querySelector('b'), s = p.querySelector('small'); var w = d.createElement('span'); p.insertBefore(w, b); w.appendChild(b); if (s) w.appendChild(s); });
  var tvPaint = $('#tvPaint');
  function travel() {
    if (!vis(L.map)) return;
    var t = reduce ? 1 : clamp((SVH * .8 - (L.map.top - sy)) / (L.map.h * .9), 0, 1);
    css(route, 'strokeDashoffset', (rLen * (1 - t)).toFixed(1));
    if (tvPaint) css(tvPaint, 'transform', 'scale(' + (1.05 - .05 * (1 - Math.pow(1 - t, 2))).toFixed(4) + ')');
    pins.forEach(function (p) { var on = t >= +p.dataset.at; if (p._on !== on) { p._on = on; p.classList.toggle('on', on); } });
  }

  /* ---------- reveal for the non-pinned sections ---------- */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('on'); io.unobserve(e.target);
      if (e.target.id === 'lotus') chime();
    });
  }, { threshold: .15, rootMargin: '0px 0px -8% 0px' });
  ['#muhurtham', '#families', '#travel', '#rsvp'].forEach(function (s) {
    var sec = $(s); if (!sec) return;
    $$('.r:not([data-at])', sec).forEach(function (el, i) { el.style.transitionDelay = (i % 6) * .12 + 's'; io.observe(el); });
  });
  io.observe($('#families')); io.observe($('#lotus'));

  /* ---------- the loop ----------
     One animation-frame loop. It eases sy toward the real scroll position, so every
     scroll-driven value glides instead of stepping, and it sleeps when nothing moves. */
  var L = {};
  function measure() {
    SVH = probe.clientHeight || innerHeight;
    L.cy = box(cy); L.bl = box(bl); L.mh = box(mh); L.st = box(st); L.rc = box(rc); L.fm = box(fm); L.fw = box($('#fmWings')); L.map = box(map);
  }
  function update() {
    if (vis(L.cy)) courtyard();
    if (vis(L.bl)) blessing();
    if (vis(L.mh)) muhurtham();
    if (vis(L.st)) story();
    if (vis(L.rc)) reception();
    if (vis(L.fm)) families();
    travel();
  }
  var running = false, lastT = 0, lastFrame = 0, fine = matchMedia('(pointer: fine)').matches && !reduce;
  var wheelOn = false, wTo = 0, wCur = 0;
  function kick() { if (!running) { running = true; lastT = performance.now(); requestAnimationFrame(loop); } }
  function loop(now) {
    var dt = Math.min(64, Math.max(1, now - lastT)); lastT = lastFrame = now;
    if (wheelOn) {     // desktop mouse wheel: glide to where the wheel asked
      wCur += (wTo - wCur) * (1 - Math.exp(-dt / 95));
      if (Math.abs(wTo - wCur) < .5) { wCur = wTo; wheelOn = false; }
      scrollTo(0, wCur);
    }
    var target = scrollY;
    sy = reduce ? target : sy + (target - sy) * (1 - Math.exp(-dt / 75));
    if (Math.abs(target - sy) < .25) sy = target;
    update();
    var busy = entered && !reduce && ((vis(L.cy) && rainI > 0) || vis(L.st));
    if (busy && vis(L.cy)) rain();
    if (wheelOn || sy !== target || busy) requestAnimationFrame(loop); else running = false;
  }
  var fbTimer = 0;
  addEventListener('scroll', function () {
    kick();
    // hidden tabs get no frames: settle straight away so nothing is left half-drawn
    clearTimeout(fbTimer);
    fbTimer = setTimeout(function () { if (performance.now() - lastFrame > 150) { sy = scrollY; update(); } }, 160);
  }, { passive: true });
  if (fine) {
    addEventListener('wheel', function (e) {
      if (!entered || e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.target.closest && e.target.closest('textarea, select, .cal-menu')) return;
      e.preventDefault();
      if (!wheelOn) wCur = scrollY;
      var dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
      wTo = clamp((wheelOn ? wTo : scrollY) + dy, 0, d.documentElement.scrollHeight - innerHeight);
      wheelOn = true; kick();
    }, { passive: false });
    ['keydown', 'mousedown', 'touchstart'].forEach(function (ev) { addEventListener(ev, function () { wheelOn = false; }, { passive: true }); });
  }
  function relayout() { sizeStory(); sizeThread(); measure(); kick(); }
  addEventListener('resize', function () { SVH = probe.clientHeight || innerHeight; sizeThread(); measure(); sizeStory(); kick(); });
  if (window.ResizeObserver) new ResizeObserver(function () { measure(); kick(); }).observe(d.body);
  addEventListener('load', function () { sizeFrame(); relayout(); });
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(relayout);
  SVH = probe.clientHeight || innerHeight; sizeStory(); sizeThread(); measure(); update();

  /* ---------- countdown ---------- */
  var target = new Date(W.start).getTime();
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    $('#cD').textContent = Math.floor(s / 86400); $('#cH').textContent = pad(Math.floor(s % 86400 / 3600));
    $('#cM').textContent = pad(Math.floor(s % 3600 / 60)); $('#cS').textContent = pad(s % 60);
  }
  tick(); setInterval(tick, 1000);

  /* ---------- add to calendar ---------- */
  var menu = $('#calMenu');
  function stamp(v) { return new Date(v).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'; }
  var couple = C.bride + ' & ' + C.groom;
  d.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cal]'); if (!b) return;
    var ev = C[b.dataset.cal], title = couple + ' · ' + ev.title, where = ev.venue + ', ' + ev.place;
    var s = stamp(ev.start), en = stamp(ev.end || +new Date(ev.start) + 3 * 36e5);
    $('#calTitle').textContent = ev.title + ' · ' + ev.time;
    $('#calG').href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) +
      '&dates=' + s + '/' + en + '&location=' + encodeURIComponent(where) + '&details=' + encodeURIComponent(ev.map || '');
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Wedding Invite Co//EN', 'BEGIN:VEVENT', 'UID:' + b.dataset.cal + '-' + stamp(ev.start) + '@theweddinginviteco.xyz',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', 'DTSTART:' + s, 'DTEND:' + en,
      'SUMMARY:' + title, 'LOCATION:' + where.replace(/,/g, '\\,'), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = $('#calI'); a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics); a.download = 'the-' + b.dataset.cal + '.ics';
    menu.hidden = false;
  });
  $('#calX').addEventListener('click', function () { menu.hidden = true; });

  /* ---------- RSVP ---------- */
  function send(params) {
    var to = (C.rsvp || {}).endpoint;
    if (!to) return new Promise(function (r) { setTimeout(r, 700); });
    return fetch(to, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(params) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.ok === false) throw new Error(j.error || ''); }); });
  }
  (function rsvpForm() {
    var form = $('#rsvpForm'), guests = $('#guests'), err = $('#rsvpErr');
    form.addEventListener('click', function (e) {
      var b = e.target.closest('[data-step]'); if (!b) return;
      guests.textContent = clamp(+guests.textContent + +b.dataset.step, 1, 12);
    });
    form.addEventListener('change', function () {
      var yes = form.attending.value === 'Yes';
      $('#evChecks').hidden = !yes; $('#guestsField').hidden = !yes;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); err.textContent = '';
      var name = form.name.value.trim(), yes = form.attending.value === 'Yes';
      var evs = $$('input[name=ev]:checked', form).map(function (i) { return i.value; });
      if (!name) { err.textContent = 'Please tell us your name.'; form.name.focus(); return; }
      if (yes && !evs.length) { err.textContent = 'Please choose at least one celebration.'; return; }
      var btn = $('button[type=submit]', form); btn.disabled = true; btn.textContent = 'Sending…';
      send({ type: 'rsvp', name: name, attending: form.attending.value, events: yes ? evs : [], guests: yes ? guests.textContent : '0',
        phone: form.phone.value.trim(), message: form.message.value.trim() })
        .then(function () {
          $('#rsvpThanksH').textContent = 'Thank you, ' + name.split(' ')[0] + '.';
          $('#rsvpThanksB').textContent = yes ? C.rsvp.thanks : 'You will be missed. Thank you for letting us know.';
          $('#rsvpThanks').hidden = false; chime();
        })
        .catch(function (x) { err.textContent = (x && x.message && !/fetch/i.test(x.message) && x.message) || 'That didn’t go through. Please check your connection and try again.'; })
        .then(function () { btn.disabled = false; btn.textContent = 'Send RSVP'; });
    });
  })();

  /* ---------- Blessings (wishes) ---------- */
  (function wishForm() {
    var form = $('#wishForm'), wall = $('#wall'), err = $('#wishErr');
    function card(w, pending) {
      return '<article class="wish">' + '<p>' + esc(w.message) + '</p><b>' + esc(w.name) + (pending ? '<span class="pending">· waiting to be read</span>' : '') + '</b></article>';
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault(); err.textContent = '';
      var name = form.name.value.trim(), msg = form.message.value.trim();
      if (!name || !msg) { err.textContent = 'Please add your name and a blessing.'; return; }
      var btn = $('button[type=submit]', form); btn.disabled = true; btn.textContent = 'Sending…';
      send({ type: 'blessing', name: name, message: msg })
        .then(function () {
          wall.insertAdjacentHTML('afterbegin', card({ name: name, message: msg }, false));
          form.reset(); $('#wallNote').hidden = true;
          btn.textContent = 'Thank you'; chime();
          setTimeout(function () { btn.textContent = 'Send blessing'; btn.disabled = false; }, 2600);
        })
        .catch(function () { err.textContent = 'That didn’t go through. Please try again.'; btn.disabled = false; btn.textContent = 'Send blessing'; });
    });
    if (C.rsvp.endpoint) {
      fetch(C.rsvp.endpoint + (C.rsvp.endpoint.indexOf('?') < 0 ? '?' : '&') + 'action=blessings').then(function (r) { return r.json(); }).then(function (x) {
        if (x && x.blessings && x.blessings.length) { wall.innerHTML = x.blessings.map(function (w) { return card(w, false); }).join(''); $('#wallNote').hidden = true; }
      }).catch(function () {});
    }
  })();

  // links with ?go=rsvp skip the gate (handy for testing and for reminder messages)
  if (q.get('go')) {
    gate.classList.add('gone', 'open'); gateK = 1; entered = true; d.body.classList.remove('locked');
    if (C.music) musicBtn.hidden = false;
    var tgt = d.getElementById(q.get('go'));
    setTimeout(function () { if (tgt) scrollTo(0, tgt.getBoundingClientRect().top + scrollY); sy = scrollY; measure(); update(); kick(); }, 80);
  }
})();
