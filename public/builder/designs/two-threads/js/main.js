/* Two Threads — scroll-stitched story invite */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COL = { lilac: '#9B80B4', sage: '#7E9C7A', taupe: '#A8927A', gold: '#B08A52' };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  let uid = 0;


  /* ---------------- the two couples, the events and the reply form ---------------- */
  const X = window.TWO, C = X.C, esc = X.esc;
  $$('[data-people]').forEach(box => {
    const ps = X.people(box.dataset.people);
    box.innerHTML = ps.map(p => `<div class="person"><p class="first script" data-r data-fit>${esc(p.name)}</p>${p.surname ? `<p class="last split" data-r>${esc(p.surname)}</p>` : ""}${p.parents ? `<p class="parents" data-r>${esc(p.parents)}</p>` : ""}${p.house ? `<p class="house" data-r><svg class="mini-house" viewBox="0 0 24 20"><path d="M2 10 L12 3 L22 10 M5 9 V18 H19 V9 M10 18 V13 H14 V18"/></svg>${esc(p.house)}</p>` : ""}</div>`).join('<p class="amp" data-r>&amp;</p>');
    if (!ps.length) box.hidden = true;
  });
  $$('[data-photos]').forEach(box => {
    const side = box.dataset.photos, ph = (C[side].photos || []).filter(p => p && p.photo), [a, b] = X.split(C.couples[side === 'son' ? 'first' : 'second']);
    box.innerHTML = ph.length ? ph.map((p, i) => `<img src="${esc(p.photo)}" alt="${i ? '' : esc([a, b].filter(Boolean).join(' and '))}"${i ? '' : ' class="on"'}>`).join('')
      : `<p class="mono">${esc(X.initial(a))}${b ? `<i>&amp;</i>${esc(X.initial(b))}` : ''}</p>`;
  });

  $('#evs').innerHTML = X.events.map((e, i) => `<div class="card" data-r>
      <img class="flora fl-card" src="assets/art/fl-rose-br.webp" alt="" aria-hidden="true">
      ${X.events.length > 1 ? `<p class="ev-name">${esc(e.name)}</p>` : ''}
      <div class="when-row">
        <div><span class="k">${X.fmt(e.start, { weekday: 'long' })}</span></div>
        <div class="big"><span class="d">${X.fmt(e.start, { day: 'numeric' })}</span><span class="m">${X.fmt(e.start, { month: 'long' })}<br>${X.fmt(e.start, { year: 'numeric' })}</span></div>
        <div><span class="k">${X.clock(e.start)}</span></div>
      </div>
      <svg class="art card-rule" viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true"><path class="s s-lilac" d="M4 6 H116"/><path class="s s-sage" d="M236 6 H124"/><circle class="knot" cx="120" cy="6" r="2.6"/></svg>
      ${e.venue ? `<p class="venue">${esc(e.venue)}</p>` : ''}${e.place ? `<p class="venue-sub">${esc(e.place)}</p>` : ''}${e.note ? `<p class="ev-note">${esc(e.note)}</p>` : ''}
      <div class="btns">${e.map ? `<a class="btn btn-solid" href="${esc(e.map)}" target="_blank" rel="noopener">Get directions</a>` : ''}<button class="btn btn-ghost" data-save="${i}">Save the date</button></div>
    </div>`).join('');
  $$('[data-save]').forEach(b => b.addEventListener('click', () => X.save(X.events[+b.dataset.save])));
  window.replyForm($('#replyBox'), { rsvp: C.rsvp, events: X.events.map(e => e.name) });

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);

  /* ---------------- tween ticker ---------------- */
  const tweens = [];
  const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  function tween(dur, fn, delay = 0, easing = ease) {
    return new Promise(res => tweens.push({ t0: performance.now() + delay, dur, fn, res, easing }));
  }
  let lastTick = 0;
  function tick(now) {
    lastTick = now;
    for (let i = tweens.length - 1; i >= 0; i--) {
      const t = tweens[i];
      const k = (now - t.t0) / t.dur;
      if (k < 0) continue;
      if (k >= 1) { t.fn(1); tweens.splice(i, 1); t.res(); }
      else t.fn(t.easing(k));
    }
    updateThreads();
    updateStage();
  }
  function loop(now) { tick(now); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
  // hidden panes never fire rAF: keep things moving anyway
  setInterval(() => { const n = performance.now(); if (n - lastTick > 250) tick(n); }, 60);

  /* ---------------- stitch masks ---------------- */
  // Each .s element gets a mask holding a solid copy of itself; growing that copy
  // reveals the dashed "stitches" one by one, like a needle sewing them in.
  function stitchify(svg, sel = '.s') {
    let defs = svg.querySelector('defs');
    if (!defs) { defs = document.createElementNS(NS, 'defs'); svg.insertBefore(defs, svg.firstChild); }
    return $$(sel, svg).map(el => makeStitch(el, defs));
  }
  function makeStitch(el, defs) {
    const L = el.getTotalLength();
    const id = 'sm' + (uid++);
    const m = document.createElementNS(NS, 'mask');
    m.id = id;
    m.setAttribute('maskUnits', 'userSpaceOnUse');
    m.setAttribute('x', -3000); m.setAttribute('y', -3000);
    m.setAttribute('width', 9000); m.setAttribute('height', 9000);
    const c = el.cloneNode(false);
    c.removeAttribute('class'); c.removeAttribute('id'); c.removeAttribute('mask');
    c.setAttribute('fill', 'none'); c.setAttribute('stroke', '#fff');
    c.setAttribute('stroke-width', 8); c.setAttribute('stroke-linecap', 'round');
    c.style.strokeDasharray = `${L} ${L + 20}`;
    c.style.strokeDashoffset = L;
    m.appendChild(c); defs.appendChild(m);
    el.setAttribute('mask', `url(#${id})`);
    const it = { el, c, L, p: 0, set(p) { it.p = p; c.style.strokeDashoffset = L * (1 - p); } };
    if (REDUCE) it.set(1);
    return it;
  }
  async function playSeq(items, total = 1600) {
    if (REDUCE) { items.forEach(i => i.set(1)); return; }
    const sum = items.reduce((a, i) => a + i.L, 0) || 1;
    for (const it of items) await tween(Math.max(160, total * it.L / sum), p => it.set(p), 0, k => k);
  }
  const playAll = (items, dur = 1400) => Promise.all(items.map(it => REDUCE ? it.set(1) : tween(dur, p => it.set(p), 0, k => k)));
  const knotOn = (svg, delay = 0) => setTimeout(() => $$('.knot', svg).forEach(k => k.classList.add('on')), delay);

  /* ---------------- text splitting & reveals ---------------- */
  $$('.split').forEach(el => {
    const txt = el.textContent; el.textContent = ''; el.setAttribute('aria-label', txt);
    let i = 0;
    txt.split(' ').forEach((word, wi) => {
      if (wi) el.appendChild(document.createTextNode(' '));
      const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
      [...word].forEach(ch => {
        const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch;
        s.style.setProperty('--i', i++); w.appendChild(s);
      });
      el.appendChild(w); i++;
    });
  });

  // script names are clipped while hidden, which the observer can't see, so watch their parent
  const scriptIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || !opened) return;
    $$(':scope > .script', e.target).forEach(s => s.classList.add('in')); scriptIO.unobserve(e.target);
  }), { threshold: .25 });
  $$('.script[data-r]').forEach(s => s.removeAttribute('data-r') || s.classList.add('wipe'));

  const onIn = new Map();               // element -> callback when revealed
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
    const cb = onIn.get(e.target); if (cb) cb();
  }), { threshold: .18, rootMargin: '0px 0px -6% 0px' });
  function watch(el, cb) { if (cb) onIn.set(el, cb); io.observe(el); }
  $$('.flora').forEach(f => watch(f));

  /* ---------------- gate ---------------- */
  const gateArt = $('.gate-art');
  const gateSt = stitchify(gateArt);
  setTimeout(async () => {
    await playAll(gateSt, 1500);
    knotOn(gateArt);
  }, 350);

  /* ---------------- music ---------------- */
  const audio = $('#music'), mBtn = $('#musicBtn');
  if (C.music) audio.src = C.music;
  const VOL = .55;
  let wantMusic = true, fadeId = 0;
  function fadeTo(v, ms, then) {
    const id = ++fadeId, from = audio.volume, t0 = performance.now();
    const step = () => {
      if (id !== fadeId) return;
      const k = Math.min(1, (performance.now() - t0) / ms);
      audio.volume = from + (v - from) * k;
      if (k < 1) setTimeout(step, 40); else if (then) then();
    };
    step();
  }
  function playMusic() {
    if (!C.music) return;
    audio.volume = 0;
    const pr = audio.play();
    if (pr && pr.then) pr.then(() => { mBtn.hidden = false; mBtn.classList.remove('off'); fadeTo(VOL, 2600); }).catch(() => {});
  }
  audio.addEventListener('error', () => { mBtn.hidden = true; });
  mBtn.addEventListener('click', () => {
    wantMusic = audio.paused;
    if (wantMusic) { playMusic(); mBtn.setAttribute('aria-label', 'Pause music'); }
    else { mBtn.classList.add('off'); mBtn.setAttribute('aria-label', 'Play music'); fadeTo(0, 600, () => audio.pause()); }
  });
  document.addEventListener('visibilitychange', () => {
    if (!opened) return;
    if (document.hidden) audio.pause(); else if (wantMusic) playMusic();
  });

  let opened = false;
  $('#openBtn').addEventListener('click', () => {
    if (opened) return; opened = true;
    playMusic();
    document.body.classList.add('opened');
    document.body.classList.remove('locked');
    setTimeout(startPage, 450);
  });

  /* ---------------- hero ---------------- */
  const heroCross = stitchify($('.hero-cross'));
  const heroLines = $$('.hc-line').map(s => stitchify(s)[0]);
  function startPage() {
    X.fit();
    $$('[data-r]').forEach(el => { if (!onIn.has(el)) watch(el); });
    $$('.wipe').forEach(s => scriptIO.observe(s.parentElement));
    playSeq(heroCross, 900);
    setTimeout(() => heroLines.forEach((l, i) => tween(1300, p => l.set(p), i * 380, k => k)), 1200);
    build();
  }

  /* ---------------- the family home ---------------- */
  const houseSvg = $('#ammaHouse');
  const houseSt = stitchify(houseSvg);
  watch($('.house-fig'), () => {
    playSeq(houseSt, 3000);
    setTimeout(() => $('.house-fig').classList.add('painted'), REDUCE ? 0 : 2300);   // the real house blooms in under its stitches
  });

  /* ---------------- photo hoops ---------------- */
  $$('.hoop-photos').forEach(h => {
    const imgs = $$('img', h); if (imgs.length < 2) return;
    let i = 0;
    setInterval(() => {
      if (document.hidden) return;
      const r = h.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      imgs[i].classList.remove('on'); i = (i + 1) % imgs.length; imgs[i].classList.add('on');
    }, 4200);
  });

  /* ---------------- calendar ---------------- */
  const grid = $('#calGrid');
  'SMTWTFS'.split('').forEach(d => { const e = document.createElement('div'); e.className = 'wd'; e.textContent = d; grid.appendChild(e); });
  const first = new Date(Date.UTC(X.year, X.month - 1, 1)).getUTCDay(), days = new Date(Date.UTC(X.year, X.month, 0)).getUTCDate();
  for (let i = 0; i < first; i++) grid.appendChild(document.createElement('div'));
  const dayEls = {};
  for (let d = 1; d <= days; d++) {
    const e = document.createElement('div');
    e.className = 'day' + ((first + d - 1) % 7 === 0 ? ' sun' : '');
    e.textContent = d; grid.appendChild(e); dayEls[d] = e;
  }
  const calCircle = $('#calCircle');
  const circSt = stitchify(calCircle);
  function placeCircle() {
    const c = dayEls[X.day]; if (!c) return;
    calCircle.style.left = (c.offsetLeft + c.offsetWidth / 2 - 23) + 'px';
    calCircle.style.top = (c.offsetTop + c.offsetHeight / 2 - 23) + 'px';
  }
  placeCircle();
  watch($('#cal'), async () => {
    const crossed = Object.keys(dayEls).map(Number).filter(d => d !== X.day && [0, 6].includes((first + d - 1) % 7)).sort((a, b) => (a * 7) % 11 - (b * 7) % 11).slice(0, 8);
    for (let i = 0; i < crossed.length; i++) {
      await new Promise(r => setTimeout(r, REDUCE ? 0 : 300));
      dayEls[crossed[i]].classList.add('x'); if (i % 2) dayEls[crossed[i]].classList.add('sg');
    }
    await new Promise(r => setTimeout(r, 450));
    dayEls[X.day].classList.add('chosen');
    playAll(circSt, 1300);
  });

  /* ---------------- details card / closing ---------------- */
  $$('.details .card').forEach(card => { const svg = $('.card-rule', card), st = stitchify(svg); watch(card, () => { setTimeout(() => playAll(st, 1100).then(() => knotOn(svg)), 500); }); });

  const housesSvg = $('#housesArt');
  // the three real houses are painted images; the threads tie the two other homes to the one in the middle
  housesSvg.innerHTML = '<path class="s s-lilac" d="M64 4 C 70 40, 120 52, 160 30"/>'
    + '<path class="s s-sage" d="M266 4 C 260 40, 210 52, 170 30"/>';
  const housesSt = stitchify(housesSvg);
  watch($('#houses'), () => setTimeout(() => playAll(housesSt, 1800), 1100));

  const endKnot = $('.end-knot'); const endSt = stitchify(endKnot);
  watch(endKnot, () => playAll(endSt, 1200).then(() => knotOn(endKnot)));

  /* ---------------- countdown ---------------- */
  const target = new Date(X.start).getTime();
  const cdEls = Object.fromEntries($$('#cd b').map(b => [b.dataset.u, b]));
  function cd() {
    let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    const v = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
    for (const k in v) {
      const t = String(v[k]).padStart(2, '0');
      if (cdEls[k].textContent !== t) { cdEls[k].textContent = t; cdEls[k].classList.remove('tick'); void cdEls[k].offsetWidth; cdEls[k].classList.add('tick'); }
    }
  }
  cd(); setInterval(cd, 1000);

  /* =========================================================
     GLOBAL THREADS — lilac and sage run the whole
     page, leaving the family door and wrapping each couple's hoop.
     ========================================================= */
  const tsvg = $('#threads');
  const G = { ready: false, th: [] };

  function lay(el) {                 // layout box in document coords, ignoring transforms
    let x = 0, y = 0, n = el;
    while (n) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight, cx: x + el.offsetWidth / 2, cy: y + el.offsetHeight / 2 };
  }
  function catmull(pts) {
    let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
    }
    return d;
  }
  function needleEl(parent) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'needle'); g.style.opacity = 0;
    g.innerHTML = '<image href="assets/art/needle.webp" x="-35" y="-.7" width="44" height="1.4" preserveAspectRatio="none"/>';
    parent.appendChild(g); return g;
  }
  function sway(x0, y0, y1, amp, seed) {   // gentle hand-sewn wobble down a margin
    const pts = []; const n = Math.max(1, Math.round((y1 - y0) / 360));
    for (let i = 1; i <= n; i++) pts.push({ x: x0 + Math.sin(seed + i * 1.7) * amp, y: y0 + (y1 - y0) * i / n });
    return pts;
  }
  function hoopLoop(r, from, to, pad, dir) {
    const cx = r.cx, cy = r.cy, rx = r.w / 2 + pad, ry = r.h / 2 + pad, pts = [];
    for (let a = from; dir > 0 ? a <= to : a >= to; a += 14 * dir) {
      const t = a * Math.PI / 180; pts.push({ x: cx + rx * Math.cos(t), y: cy + ry * Math.sin(t) });
    }
    return pts;
  }

  function buildThreads() {
    const W = document.documentElement.clientWidth;
    tsvg.style.height = '0px';
    const H = document.documentElement.scrollHeight;
    tsvg.style.height = H + 'px';
    tsvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const mL = W < 500 ? 13 : 26, mR = W - mL;

    const fig = lay($('.house-fig'));
    const sc = fig.w / 240, dp = $('#doorPt');
    const door = { x: fig.x + +dp.getAttribute('cx') * sc, y: fig.y + +dp.getAttribute('cy') * sc };
    const amma = lay($('#amma'));
    const hb = lay($('#hoopSon')), hs = lay($('#hoopDaughter'));
    const altar = lay($('#altar'));
    const end = altar.y + 1;

    const lilac = [
      { x: door.x - 4, y: door.y - 1 }, { x: door.x - 26, y: door.y + 11 },
      { x: fig.x + 18, y: door.y + 13 }, { x: mL + 6, y: door.y + 46 }, { x: mL, y: door.y + 130 },
      ...sway(mL, door.y + 130, hb.y - 90, 4, 1),
      { x: mL + 8, y: hb.y - 30 },
      ...hoopLoop(hb, 206, 548, 14, 1),
      { x: mL + 6, y: hb.cy + hb.h * .45 }, { x: mL, y: hb.y + hb.h + 80 },
      ...sway(mL, hb.y + hb.h + 80, end - 40, 5, 4),
      { x: mL, y: end }
    ];
    const sage = [
      { x: door.x + 4, y: door.y - 1 }, { x: door.x + 26, y: door.y + 11 },
      { x: fig.x + fig.w - 18, y: door.y + 13 }, { x: mR - 6, y: door.y + 46 }, { x: mR, y: door.y + 130 },
      ...sway(mR, door.y + 130, hs.y - 90, 4, 2),
      { x: mR - 8, y: hs.y - 30 },
      ...hoopLoop(hs, -26, -368, 14, -1),
      { x: mR - 6, y: hs.cy + hs.h * .45 }, { x: mR, y: hs.y + hs.h + 80 },
      ...sway(mR, hs.y + hs.h + 80, end - 40, 5, 7),
      { x: mR, y: end }
    ];

    const defs = tsvg.querySelector('defs');
    if (!G.th.length) {
      [['lilac', COL.lilac], ['sage', COL.sage]].forEach(([k, col]) => {
        const m = document.createElementNS(NS, 'mask'); m.id = 'gm-' + k; m.setAttribute('maskUnits', 'userSpaceOnUse');
        const mp = document.createElementNS(NS, 'path');
        mp.setAttribute('fill', 'none'); mp.setAttribute('stroke', '#fff'); mp.setAttribute('stroke-width', 10); mp.setAttribute('stroke-linecap', 'round');
        m.appendChild(mp); defs.appendChild(m);
        const sh = document.createElementNS(NS, 'path'); sh.setAttribute('class', 'th-sh'); sh.setAttribute('mask', `url(#gm-${k})`); sh.setAttribute('transform', 'translate(.8 1.2)');
        const p = document.createElementNS(NS, 'path'); p.setAttribute('class', 'th'); p.setAttribute('stroke', col); p.setAttribute('mask', `url(#gm-${k})`);
        tsvg.appendChild(sh); tsvg.appendChild(p);
        G.th.push({ k, m, mp, sh, p, needle: needleEl(tsvg), cur: 0, last: -1 });
      });
    }
    [lilac, sage].forEach((pts, i) => {
      const th = G.th[i]; const d = catmull(pts);
      th.p.setAttribute('d', d); th.sh.setAttribute('d', d); th.mp.setAttribute('d', d);
      th.m.setAttribute('x', -40); th.m.setAttribute('y', -40); th.m.setAttribute('width', W + 80); th.m.setAttribute('height', H + 80);
      const L = th.p.getTotalLength(); th.L = L;
      th.mp.style.strokeDasharray = `${L} ${L + 20}`;
      const samples = []; let ry = -Infinity;
      for (let l = 0; l <= L; l += 4) { const pt = th.p.getPointAtLength(l); ry = Math.max(ry, pt.y); samples.push([l, ry]); }
      samples.push([L, Math.max(ry, th.p.getPointAtLength(L).y)]);
      th.samples = samples; th.cur = Math.min(th.cur, L); th.last = -1;
    });
    G.ready = true;
  }
  function lenAt(th, y) {
    const s = th.samples; if (y < s[0][1]) return 0;
    let lo = 0, hi = s.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (s[mid][1] <= y) lo = mid; else hi = mid - 1; }
    return s[lo][0];
  }
  function placeNeedle(g, path, cur, L, show) {
    if (!show || cur <= 0.5 || cur >= L - 0.5) { g.style.opacity = 0; return; }
    const a = path.getPointAtLength(cur), b = path.getPointAtLength(Math.max(0, cur - 5));
    const ang = Math.atan2(a.y - b.y, a.x - b.x) * 180 / Math.PI;
    g.setAttribute('transform', `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
    g.style.opacity = 1;
  }
  function updateThreads() {
    if (!G.ready || !opened) return;
    const tipY = scrollY + innerHeight * .6;
    G.th.forEach(th => {
      const tgt = REDUCE ? lenAt(th, Infinity) : lenAt(th, tipY);
      th.cur += (tgt - th.cur) * .11;
      if (Math.abs(tgt - th.cur) < .4) th.cur = tgt;
      if (Math.abs(th.cur - th.last) < .05) return;
      th.last = th.cur;
      th.mp.style.strokeDashoffset = th.L - th.cur;
      placeNeedle(th.needle, th.p, th.cur, th.L, true);
    });
  }

  /* =========================================================
     CHAPTER FIVE — the church. Lilac sews the left half, sage
     the right half; they meet at the apex and tie one knot.
     ========================================================= */
  const csvg = $('#churchSvg'), stage = $('#stage');
  const S = { ready: false };
  // traced over the real church painting (local 300 wide, base at y 277)
  const LEFT = [[1.4, 277], [1.4, 203], [4.9, 183], [41.4, 183], [41.4, 171.4], [50, 162.9], [64.3, 151.4], [72.9, 137.1], [84.3, 111.4], [95.7, 101.4], [106.6, 96.6], [106.6, 84.3], [110, 75.7], [124.3, 71.4], [128.6, 60], [132.9, 38.6], [140, 30], [150, 27.1]];
  const DETAILS = [   // [d (local 300 space), range start, range end, class]
    ['M-14 280 H314', .22, .40, 'dt'],
    ['M131 277 V217 Q149 180 167 217 V277', .34, .48, 'dt'],
    ['ROSE', .40, .54, 'dt'],
    ['M69 276 V229 Q82 197 96 229 V276 M204 276 V229 Q218 197 231 229 V276', .44, .58, 'dt'],
    ['M141 160 V140 Q150 126 159 140 V160 Z', .48, .6, 'dt'],
    ['M40 171 H260 M106 93 H194', .5, .62, 'dt'],
    ['M113 276 V174 M187 276 V174 M113 168 V96 M187 168 V96', .54, .64, 'dt'],
    ['M150 27 V3 M142 11 H158', .66, .76, 'cross'],
  ];
  const paint = $('#churchPaint');
  function buildStage() {
    const W = stage.clientWidth, H = stage.clientHeight;
    const top = Math.max(H * .07, 44) + 100, bot = Math.max(H * .07, 40) + 120;
    const availH = Math.max(200, H - top - bot), availW = W - 34;
    const s = Math.min(availW / 300, availH / 300, 1.4);
    const ox = (W - 300 * s) / 2, oy = top + (availH - 300 * s) / 2 + 4;
    const T = ([x, y]) => ({ x: ox + x * s, y: oy + y * s });
    const mL = W < 500 ? 13 : 26, mR = W - mL;
    const base = T(LEFT[0]), baseR = T([300 - LEFT[0][0], LEFT[0][1]]);

    const leftPts = LEFT.map(T), rightPts = LEFT.map(([x, y]) => T([300 - x, y]));
    const lead = (m, b, sgn) => catmull([{ x: m, y: -2 }, { x: m, y: H * .22 }, { x: m + sgn * 3, y: b.y - 80 }, { x: b.x - sgn * 16, y: b.y + 8 }, b]).replace(/^M[^C]+/, '');
    const dL = `M${mL},-2` + lead(mL, base, 1) + leftPts.slice(1).map(p => ` L${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('');
    const dR = `M${mR},-2` + lead(mR, baseR, -1) + rightPts.slice(1).map(p => ` L${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('');

    // local details: scale path numbers into stage space
    const scaleD = d => d.replace(/(-?\d+\.?\d*)\s+(-?\d+\.?\d*)/g, (m0, a, b) => `${(ox + a * s).toFixed(1)} ${(oy + b * s).toFixed(1)}`)
      .replace(/([VH])(-?\d+\.?\d*)/g, (m0, c, v) => c + (c === 'V' ? (oy + v * s) : (ox + v * s)).toFixed(1));
    const rose = () => {
      const c = T([150, 73]), r = 6.5 * s;
      return `M${c.x - r} ${c.y} A${r} ${r} 0 1 0 ${c.x + r} ${c.y} A${r} ${r} 0 1 0 ${c.x - r} ${c.y} M${c.x} ${c.y - r} V${c.y + r} M${c.x - r} ${c.y} H${c.x + r}`;
    };

    const apex = T([150, 27.1]);
    const doorD = scaleD('M131 277 V217 Q149 180 167 217 V277 Z');
    // the painted church sits exactly under the trace: image spans local (-50,-22.86) to (350,314.3)
    Object.assign(paint.style, { left: (ox - 50 * s) + 'px', top: (oy - 22.86 * s) + 'px', width: (400 * s) + 'px', height: (337.14 * s) + 'px' });
    S.door = { x: 50 + 149, y: 22.86 + 240 };   // bloom centre in image-local units
    csvg.innerHTML = csvg.querySelector('defs').outerHTML
      + `<path class="glow" d="${doorD}" fill="url(#doorGlow)" opacity="0"/>`
      + DETAILS.map((d, i) => `<path class="${d[3]}" data-i="${i}" d="${d[0] === 'ROSE' ? rose() : scaleD(d[0])}"/>`).join('')
      + `<path class="th" stroke="${COL.lilac}" d="${dL}"/>`
      + `<path class="th" stroke="${COL.sage}" d="${dR}"/>`
      + `<circle class="knot" cx="${apex.x}" cy="${apex.y}" r="${3.8}"/>`;
    const defs = csvg.querySelector('defs');
    S.details = $$('[data-i]', csvg).map(el => Object.assign(makeStitch(el, defs), { r: DETAILS[+el.dataset.i] }));
    S.threads = $$('.th', csvg).map(el => makeStitch(el, defs));
    S.needles = S.threads.map(() => needleEl(csvg));
    S.glow = $('.glow', csvg); S.knot = $('.knot', csvg);
    S.ready = true; S.lastP = -1;
  }
  function updateStage() {
    if (!S.ready || !opened) return;
    const a = lay($('#altar'));
    const start = a.y - innerHeight * .45, endY = a.y + a.h - innerHeight;
    const p = REDUCE ? 1 : clamp((scrollY - start) / (endY - start));
    if (Math.abs(p - S.lastP) < .0005) return;
    S.lastP = p;
    const tp = clamp(p / .62);
    S.threads.forEach((t, i) => { t.set(tp); placeNeedle(S.needles[i], t.el, t.L * tp, t.L, true); });
    S.details.forEach(d => d.set(clamp((p - d.r[1]) / (d.r[2] - d.r[1]))));
    S.knot.classList.toggle('on', p > .62);
    // after the knot, the real church blooms out from its door beneath the stitches
    const pp = REDUCE ? 1 : clamp((p - .6) / .26), pe = ease(pp);
    paint.style.opacity = clamp(pp * 1.8).toFixed(3);
    paint.style.clipPath = pp >= 1 ? 'none' : `circle(${(pe * 82).toFixed(1)}% at ${(S.door.x / 4).toFixed(1)}% ${(S.door.y / 3.3714).toFixed(1)}%)`;
    S.details.forEach(d => { d.el.style.opacity = (1 - .62 * pe).toFixed(3); });
    S.glow.setAttribute('opacity', (clamp((p - .74) / .14) * .95).toFixed(2));
    $('.cap-a').classList.toggle('on', p > .03 && p < .34);
    $('.cap-b').classList.toggle('on', p > .36 && p < .8);
    stage.classList.toggle('done', p > .82);
  }

  /* ---------------- build & rebuild ---------------- */
  function build() { placeCircle(); buildThreads(); buildStage(); }
  let lastW = innerWidth, rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (innerWidth === lastW && S.ready) { buildThreads(); return; }   // mobile URL bar: keep the stage
      lastW = innerWidth; if (opened) build();
    }, 180);
  });
  document.fonts && document.fonts.ready.then(() => { if (opened) build(); });
  if ('ResizeObserver' in window) {
    let ro; new ResizeObserver(() => { clearTimeout(ro); ro = setTimeout(() => { if (opened) { placeCircle(); buildThreads(); } }, 200); }).observe($('main'));
  }
})();
