/* Bangalore from golden hour into dusk (hero) and "Then, one city" (interlude).
   Both scenes are pure functions of scroll position, so scrolling back up plays them backwards. */
(function () {
  'use strict';
  var C = window.INVITE;
  // Numbers are in the art's own pixels (layers are 4800 wide, ground = bottom edge)
  var K = {
    width: 4800,
    far: 'img/blr/far-day.webp', farDusk: 'img/blr/far-dusk.webp', farLights: 'img/blr/far-glow.webp', farH: 1100,
    mid: 'img/blr/mid-day.webp', midDusk: 'img/blr/mid-dusk.webp', midH: 640,
    front: 'img/blr/front-day.webp', frontDusk: 'img/blr/front-dusk.webp', frontH: 620,
    deckTop: 267,
    viaStart: 2331,
    train: 'img/blr/train.webp', trainH: 96, trainSink: 10,
    bike: 'img/blr/bike.webp', bikeW: 430,
    blossoms: ['img/blr/petal-1.webp', 'img/blr/petal-2.webp', 'img/blr/petal-3.webp', 'img/blr/petal-4.webp',
      'img/blr/petal-5.webp', 'img/blr/petal-6.webp', 'img/blr/petal-7.webp'],
    crane: [2597, 137],
    pair: [[2946, 536], [3588, 547]],
    winSize: [8, 9],
    towers: [[10, 329], [329, 648], [648, 964], [964, 1356], [1356, 1752], [1752, 2148], [2760, 3091], [3091, 3425], [3480, 3796], [3820, 4561], [4561, 4810]]
  };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var ease = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  var soft = function (k) { return k * k * (3 - 2 * k); };
  var span = function (p, a, b) { return clamp((p - a) / (b - a), 0, 1); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) document.documentElement.classList.add('rm');
  var LW = K.width || 4800;   // layer width in art pixels

  /* =================== HERO =================== */
  var hero = $('#top'), pin = $('#heroPin'), city = $('#city'), grp = $('#skyGrp');
  var lines = $('#heroLines'), tag = $('#cityTag'), cue = $('#cueWrap'), skyPlate = $('#skyPlate'), duskSky = $('#duskSky');
  var tc = $('#threadCanvas'), tx = tc.getContext('2d');

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
  function img(src, cls) { var i = new Image(); i.src = src; i.alt = ''; i.decoding = 'async'; if (cls) i.className = cls; return i; }

  // build the layers: each has a dusk copy underneath and a golden-hour copy on top that fades away
  var far = el('div', 'ly far'), mid = el('div', 'ly mid'), front = el('div', 'ly front');
  far.appendChild(img(K.farDusk, 'base'));
  var farDay = img(K.far, 'base day'); far.appendChild(farDay);
  var strips = K.towers.map(function (t, i) {
    var s = el('div', 'blr-lit'); s.appendChild(img(K.farLights)); far.appendChild(s);
    return { el: s, a: t[0], b: t[1], at: 0 };
  });
  // light the buildings in a scattered order, not left to right
  var order = strips.map(function (s, i) { return i; }).sort(function (a, b) { return ((a * 7919) % 13) - ((b * 7919) % 13); });
  order.forEach(function (idx, n) { strips[idx].at = 0.27 + 0.26 * n / Math.max(1, order.length - 1); });
  var crane = el('i', 'crane-light'); far.appendChild(crane);
  var winA = el('i', 'win'), winB = el('i', 'win'); far.appendChild(winA); far.appendChild(winB);
  mid.appendChild(img(K.midDusk, 'base'));
  var midDay = img(K.mid, 'base day'); mid.appendChild(midDay);
  // the train runs on the deck, which begins behind the big jacaranda; the track clips it there
  var trainTrack = el('div', 'train-track'), train = el('div', 'train');
  train.appendChild(img(K.train)); trainTrack.appendChild(train); front.appendChild(trainTrack);
  var trainTag = el('span', 'train-tag'); trainTag.textContent = (C.opening || {}).trainSign || ''; train.appendChild(trainTag);
  front.appendChild(img(K.frontDusk, 'base'));
  var frontDay = img(K.front, 'base day'); front.appendChild(frontDay);
  var road = el('div', 'road');   // the street the bike rides on (covers the pillar feet)
  var bike = el('div', 'bike'); bike.appendChild(img(K.bike)); bike.appendChild(el('i', 'bike-shadow'));
  var petals = el('div', 'petals');
  for (var i = 0; i < 7; i++) {
    var pe = img(K.blossoms[i % K.blossoms.length], 'petal');
    pe.style.left = (6 + i * 13 + (i % 3) * 4) + '%';
    pe.style.setProperty('--dur', (9 + (i * 37 % 7)) + 's');
    pe.style.setProperty('--del', (-(i * 1.9)) + 's');
    pe.style.setProperty('--sz', (16 + (i * 13 % 13)) + 'px');
    pe.style.setProperty('--sway', ((i % 2 ? 1 : -1) * (30 + i * 7 % 40)) + 'px');
    petals.appendChild(pe);
  }
  var dim = el('div', 'dim'), ground = el('div', 'ground');
  [far, mid, front, road, bike, petals, dim, ground].forEach(function (n) { city.appendChild(n); });

  var vw, vh, s, cityBottom, trainW, bikeW, bikeH;
  function layout() {
    vw = pin.clientWidth; vh = pin.clientHeight;
    var wide = vw >= 700, cityH = vh * (wide ? 0.42 : 0.46);
    s = Math.max(cityH / K.farH, 1.2 * vw / LW);
    if (K.farH * s > vh * 0.6) s = vh * 0.6 / K.farH;
    [[far, K.farH], [mid, K.midH], [front, K.frontH]].forEach(function (L) {
      L[0].style.width = LW * s + 'px'; L[0].style.height = L[1] * s + 'px';
    });
    strips.forEach(function (st) {
      st.el.style.left = st.a * s + 'px'; st.el.style.width = (st.b - st.a) * s + 'px';
      var im = st.el.firstChild; im.style.width = LW * s + 'px'; im.style.left = -st.a * s + 'px';
    });
    function put(e, p, w, h) { e.style.left = (p[0] * s - w / 2) + 'px'; e.style.top = (p[1] * s - h / 2) + 'px'; e.style.width = w + 'px'; e.style.height = h + 'px'; }
    put(crane, K.crane, 5, 5);
    var ww = Math.max(4, K.winSize[0] * s * 1.4), wh = Math.max(5, K.winSize[1] * s * 1.4);
    put(winA, K.pair[0], ww, wh); put(winB, K.pair[1], ww, wh);
    var tImg = train.firstChild, ratio = (tImg.naturalWidth || 973) / (tImg.naturalHeight || 150);
    var th = K.trainH * s; trainW = th * ratio;
    train.style.height = th + 'px'; train.style.width = trainW + 'px';
    trainTag.style.fontSize = Math.max(13, th * 0.36).toFixed(1) + 'px';
    var deck = (K.deckTop + K.trainSink) * s;
    trainTrack.style.left = K.viaStart * s + 'px'; trainTrack.style.width = (LW - K.viaStart) * s + 'px'; trainTrack.style.height = deck + 'px';
    train.style.top = deck - th + 'px';
    var bImg = bike.firstChild, ar = (bImg.naturalWidth || 600) / (bImg.naturalHeight || 341);
    bikeW = K.bikeW * s; bikeH = bikeW / ar;
    bike.style.width = bikeW + 'px'; bike.style.height = bikeH + 'px';
    var roadH = Math.max(10, 36 * s);
    road.style.height = roadH.toFixed(1) + 'px'; bike.style.bottom = (roadH * 0.4).toFixed(1) + 'px';
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    tc.width = vw * dpr; tc.height = vh * dpr; tx.setTransform(dpr, 0, 0, dpr, 0, 0);
    update();
  }

  var P = 0, lastP = -1;
  function heroProgress() {
    var r = hero.getBoundingClientRect(), len = hero.offsetHeight - pin.offsetHeight;
    return len > 0 ? clamp(-r.top / len, 0, 1) : 1;
  }
  function pan(L, f, e) {
    var lw = LW * s, start = vw / 2 / s, end = (K.pair[0][0] + K.pair[1][0]) / 2;
    var c = start + Math.max(0, end - start) * f * e;
    return clamp(vw / 2 - c * s, Math.min(0, vw - lw), 0);
  }
  // little sounds as the scene plays (js/sound.js; silent unless the guest chose sound)
  var cueP = 0, heard = {};
  function cueSound(name, at, p) {
    if (cueP < at && p >= at && window.RRsound && (!heard[name] || Date.now() - heard[name] > 6000)) { heard[name] = Date.now(); RRsound.sfx(name); }
  }
  function update() {
    var p = reduce ? 0.74 : P;
    if (!reduce) { cueSound('metro', 0.36, p); cueSound('chime', 0.77, p); cueP = p; }
    // the names lift and make room; the three lines give way to the city's name
    var up = ease(span(p, 0.03, 0.3));
    var wideNow = vw >= 700;
    grp.style.transform = 'translate3d(0,' + (-up * vh * (wideNow ? 0.17 : 0.12)).toFixed(1) + 'px,0) scale(' + (1 - up * (wideNow ? 0.3 : 0.16)).toFixed(4) + ')';
    lines.style.opacity = (1 - span(p, 0.04, 0.13)).toFixed(3);
    tag.style.opacity = (span(p, 0.3, 0.4) * (1 - span(p, 0.9, 0.98))).toFixed(3);
    cue.style.opacity = (1 - span(p, 0.005, 0.03)).toFixed(3);
    // the sun goes down: the painted sky gives way to dusk, and each layer loses its golden light, back to front
    var d = soft(span(p, 0.12, 0.5));
    skyPlate.style.opacity = (1 - d).toFixed(3); duskSky.style.opacity = d.toFixed(3);
    farDay.style.opacity = (1 - soft(span(p, 0.14, 0.5))).toFixed(3);
    midDay.style.opacity = (1 - soft(span(p, 0.17, 0.53))).toFixed(3);
    frontDay.style.opacity = (1 - soft(span(p, 0.2, 0.56))).toFixed(3);
    // the city rises in three layers, then the camera drifts east
    var e = ease(span(p, 0.04, 0.7));
    var rf = ease(span(p, 0.03, 0.27)), rm = ease(span(p, 0.06, 0.3)), rfr = ease(span(p, 0.09, 0.33));
    far.style.transform = 'translate3d(' + pan(far, 1, e).toFixed(1) + 'px,' + ((1 - rf) * (K.farH * s + 40)).toFixed(1) + 'px,0)';
    mid.style.transform = 'translate3d(' + pan(mid, 1.35, e).toFixed(1) + 'px,' + ((1 - rm) * (K.midH * s + 60)).toFixed(1) + 'px,0)';
    var fx = pan(front, 1.8, e);
    front.style.transform = 'translate3d(' + fx.toFixed(1) + 'px,' + ((1 - rfr) * (K.frontH * s + 80)).toFixed(1) + 'px,0)';
    // windows switch on, building by building
    strips.forEach(function (st) { st.el.style.opacity = span(p, st.at, st.at + 0.04).toFixed(3); });
    city.classList.toggle('awake', p > 0.3);
    // one metro crossing: out from behind the jacaranda and along the deck (moves on its own, on top of the pan)
    var tk = span(p, 0.34, 0.66);
    var tScreen = -trainW - 20 + tk * (vw + trainW * 1.4 + 40);
    train.style.transform = 'translate3d(' + (tScreen - fx - K.viaStart * s).toFixed(1) + 'px,0,0)';
    train.style.opacity = tk > 0 && tk < 1 ? 1 : 0;
    // the two of them on the bike, along the street the other way, her shawl streaming behind
    var bk = span(p, 0.42, 0.84);
    // reduced motion: a still frame, so park the two of them whole, just right of centre
    var bx = reduce ? Math.min(vw - bikeW - 8, Math.max(8, vw * 0.6 - bikeW / 2)) : vw + 10 - bk * (vw + bikeW + 40);
    bike.style.transform = 'translate3d(' + bx.toFixed(1) + 'px,0,0)';
    bike.style.opacity = reduce || (bk > 0 && bk < 1) ? 1 : 0;
    petals.style.opacity = (span(p, 0.28, 0.4) * (1 - span(p, 0.92, 1))).toFixed(3);
    // two windows glow warmer than the rest
    var wa = soft(span(p, 0.58, 0.66)) * (1 - 0.35 * span(p, 0.86, 0.95));
    winA.style.opacity = winB.style.opacity = wa.toFixed(3);
    winA.style.transform = winB.style.transform = 'scale(' + (0.6 + 0.4 * wa).toFixed(3) + ')';
    // hand-off: the city dims before Chapter I
    dim.style.opacity = (span(p, 0.9, 1) * 0.6).toFixed(3);
    thread(p, performance.now());
  }

  /* the gold thread: a sound wave between the two windows that lifts into the constellation */
  var threadOn = false;
  function thread(p, t) {
    tx.clearRect(0, 0, vw, vh);
    var draw = soft(span(p, 0.64, 0.77)), lift = ease(span(p, 0.78, 0.92));
    window.RRsky.boost = soft(span(lift, 0.65, 1)) * (1 - span(p, 0.93, 1));
    threadOn = draw > 0 && lift < 1;
    if (!threadOn) return;
    var pr = pin.getBoundingClientRect(), ra = winA.getBoundingClientRect(), rb = winB.getBoundingClientRect();
    var A = { x: ra.left + ra.width / 2 - pr.left, y: ra.top + ra.height / 2 - pr.top }, B = { x: rb.left + rb.width / 2 - pr.left, y: rb.top + rb.height / 2 - pr.top };
    var con = window.RRsky.points().map(function (q) { return { x: q.x - pr.left, y: q.y - pr.top }; });
    // cumulative lengths along the constellation, to place points evenly
    var seg = [0];
    for (var i = 1; i < con.length; i++) seg.push(seg[i - 1] + Math.hypot(con[i].x - con[i - 1].x, con[i].y - con[i - 1].y));
    function onCon(u) {
      if (!con.length) return { x: vw / 2, y: vh * 0.2 };
      var d = u * seg[seg.length - 1];
      for (var j = 1; j < con.length; j++) if (seg[j] >= d) { var f = (d - seg[j - 1]) / ((seg[j] - seg[j - 1]) || 1); return { x: con[j - 1].x + (con[j].x - con[j - 1].x) * f, y: con[j - 1].y + (con[j].y - con[j - 1].y) * f }; }
      return con[con.length - 1];
    }
    var dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    var amp = Math.min(16, len * 0.08) * (1 - lift * 0.8), n = 120, end = Math.floor(n * draw);
    var arch = len * 0.28 * (1 - lift);          // the thread bows up between the towers
    var alpha = (1 - Math.pow(lift, 3)) * (1 - 0.45 * Math.sin(Math.PI * lift));
    [[1, 1.4, 0], [0.5, 0.8, 1.7]].forEach(function (L) {
      tx.globalAlpha = L[0] * alpha; tx.lineWidth = L[1];
      tx.strokeStyle = '#E2C487'; tx.shadowColor = 'rgba(226,196,135,.8)'; tx.shadowBlur = 10;
      tx.beginPath();
      for (var k = 0; k <= end; k++) {
        var u = k / n, env = Math.sin(Math.PI * u);
        var w = env * amp * (Math.sin(u * 26 + t * 0.005 + L[2]) * 0.6 + Math.sin(u * 61 - t * 0.008) * 0.4);
        var x = A.x + dx * u + nx * w, y = A.y + dy * u + ny * w - env * arch;
        var c = onCon(u), lx = x + (c.x - x) * lift, ly = y + (c.y - y) * lift;
        k ? tx.lineTo(lx, ly) : tx.moveTo(lx, ly);
      }
      tx.stroke();
    });
    // a bright bead travels along the thread while it draws
    if (draw < 1 && lift === 0) {
      var u2 = end / n, env2 = Math.sin(Math.PI * u2);
      var bx = A.x + dx * u2, by = A.y + dy * u2 - env2 * arch;
      var g = tx.createRadialGradient(bx, by, 0, bx, by, 10);
      g.addColorStop(0, 'rgba(255,240,205,.95)'); g.addColorStop(1, 'rgba(226,196,135,0)');
      tx.globalAlpha = 1; tx.shadowBlur = 0; tx.fillStyle = g; tx.beginPath(); tx.arc(bx, by, 10, 0, 6.283); tx.fill();
    }
    tx.globalAlpha = 1; tx.shadowBlur = 0;
  }

  var ticking = false, visible = true;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; P = heroProgress(); if (P !== lastP || threadOn) { lastP = P; update(); } });
  }
  // the thread breathes while it is on screen, even when the guest stops scrolling
  function loop() { requestAnimationFrame(loop); if (threadOn && visible && !document.hidden) thread(P, performance.now()); }
  new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(hero);

  if (reduce) { hero.classList.add('still'); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', layout);
  window.addEventListener('load', layout);
  train.firstChild.addEventListener('load', layout);
  bike.firstChild.addEventListener('load', layout);
  P = heroProgress(); layout();
  if (!reduce) requestAnimationFrame(loop);

  /* =================== THEN, ONE CITY =================== */
  var oc = $('#onecity'), track = $('#ocTrack'), home = $('#ocHome'), endLine = $('#ocEnd');
  function esc(t) { var d = document.createElement('div'); d.textContent = t || ''; return d.innerHTML.replace(/"/g, '&quot;'); }
  var spots = ((C.oneCity || {}).spots || []).filter(function (sp) { return sp && sp.picture; }).map(function (sp) {
    var f = el('figure', 'oc-spot', '<div class="oc-art"><img src="' + esc(sp.picture) + '"' + (/^img\/blr\//.test(sp.picture) ? '' : ' class="is-photo"') + ' alt="" width="640" height="640" loading="lazy" decoding="async"></div><figcaption>' + esc(sp.name) + '</figcaption>');
    track.insertBefore(f, home);
    return f;
  });
  // the blueprint grid behind the house
  (function grid() {
    var g = $('.bp-grid', home), d = '';
    for (var x = 20; x <= 400; x += 20) d += 'M' + x + ' 40V300';
    for (var y = 40; y <= 300; y += 20) d += 'M20 ' + y + 'H400';
    g.innerHTML = '<path d="' + d + '"/>';
  })();
  var bp = Array.prototype.slice.call(home.querySelectorAll('.bp-lines path'));

  function ocUpdate() {
    var r = oc.getBoundingClientRect(), vh2 = window.innerHeight, len = oc.offsetHeight - vh2;
    var p = reduce ? 1 : (len > 0 ? clamp(-r.top / len, 0, 1) : 1);
    var tw = track.scrollWidth, vw2 = track.parentNode.clientWidth, maxT = Math.max(0, tw - vw2);
    var items = spots.concat([home]);
    if (!reduce) {
      // stop on each drawing: rest for the first part of every step, then glide to the next one
      var stops = [0].concat(items.map(function (f) { return clamp(f.offsetLeft + f.offsetWidth / 2 - vw2 / 2, 0, maxT); }));
      var t = span(p, 0.02, 0.64) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(t)), fr = t - i;
      var g = i === 0 ? soft(fr) : soft(clamp((fr - 0.35) / 0.65, 0, 1));
      track.style.transform = 'translate3d(' + (-(stops[i] + (stops[i + 1] - stops[i]) * g)).toFixed(1) + 'px,0,0)';
    }
    items.forEach(function (f) {
      var fr = f.getBoundingClientRect(), d = (fr.left + fr.width / 2 - vw2 / 2) / vw2;
      var k = reduce ? 1 : soft(clamp((0.62 - d) / 0.5, 0, 1));
      f.style.setProperty('--k', k.toFixed(3));
    });
    var draw = reduce ? 1 : span(p, 0.64, 0.84);
    bp.forEach(function (path, i) {
      var a = i / bp.length * 0.6, k = clamp((draw - a) / 0.4, 0, 1);
      path.style.strokeDashoffset = (1 - k).toFixed(3);
    });
    home.classList.toggle('lit', draw >= 1 && (reduce || p > 0.86));
    endLine.classList.toggle('is-in', reduce || p > 0.9);
  }
  var t2 = false;
  window.addEventListener('scroll', function () { if (!t2) { t2 = true; requestAnimationFrame(function () { t2 = false; ocUpdate(); }); } }, { passive: true });
  window.addEventListener('resize', ocUpdate);
  window.addEventListener('load', ocUpdate);
  ocUpdate();
})();
