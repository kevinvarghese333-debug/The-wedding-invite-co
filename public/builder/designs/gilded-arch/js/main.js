/* A card with a scalloped arch cut out of it. Tap and the arch grows past the edges of the screen, so you pass
   through it. Then the families, the photographs, the dates, each celebration in its own light, the drive from
   church to reception, the venues, the dress code and the reply. */
(() => {
  'use strict';
  const C = window.INVITE, L = window.LAYOUT, M = window.MAPDATA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = root.classList.contains('reduced');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const NS = 'http://www.w3.org/2000/svg';
  const qs = new URLSearchParams(location.search);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  // a hidden tab or preview never fires requestAnimationFrame; fall back to timers so nothing stays blank
  if (document.hidden && gsap.ticker.useRAF) gsap.ticker.useRAF(false);

  const fmt = (iso, o) => new Intl.DateTimeFormat('en-GB', { timeZone: C.timezone || 'Asia/Kolkata', ...o }).format(new Date(iso));
  // "4 · 5 · 8 May 2027", or "30 December · 2 January 2027" when the days fall in two months
  const dateLine = () => {
    const ds = [...new Map(events.map(e => [fmt(e.start, { dateStyle: 'short' }), e.start])).values()];
    if (!ds.length) return '';
    const same = new Set(ds.map(d => fmt(d, { month: 'short', year: 'numeric' }))).size === 1;
    return (same ? ds.map(d => fmt(d, { day: 'numeric' })).join(' · ') + ' ' + fmt(ds[0], { month: 'long' })
      : ds.map(d => fmt(d, { day: 'numeric', month: ds.length > 2 ? 'short' : 'long' })).join(' · ')) + ' ' + fmt(ds[ds.length - 1], { year: 'numeric' });
  };

  /* ======================================================================
     words
     ====================================================================== */
  const one = C.couple.one, two = C.couple.two;
  const events = (C.events || []).filter(e => e && e.title && e.start).map((e, i) => {
    const look = String(e.look || '').toLowerCase();
    return { ...e, id: 'ev' + i, parts: (e.parts || []).filter(p => p && (p.what || p.venue)), hours: +e.hours || 4,
      mood: /night|even/.test(look) ? 'night' : /dusk|sunset|sweet/.test(look) ? 'dusk' : /morn|day|church/.test(look) ? 'morning' : ['night', 'dusk', 'morning'][i % 3] };
  });
  const first = events[0], bare = t => String(t).replace(/^The /, '');
  const placeOf = p => [p.venue, p.place].filter(Boolean).join(', ');
  const pick = path => {
    if (path === 'names') return `${one.first} ${C.couple.joiner} ${two.first}`;
    if (path === 'dateLine') return dateLine();
    if (path === 'monthLine') return first ? fmt(first.start, { month: 'long', year: 'numeric' }) : '';
    if (path === 'one') return `${one.first} ${one.last || ''}`.trim();
    if (path === 'two') return `${two.first} ${two.last || ''}`.trim();
    if (path === 'oneFull') return `${one.first} ${one.last || ''}`.trim();
    if (path === 'twoFull') return `${two.first} ${two.last || ''}`.trim();
    if (path === 'joiner') return C.couple.joiner;
    return path.split('.').reduce((o, k) => o?.[k], C) ?? '';
  };
  $$('[data-t]').forEach(el => { el.textContent = pick(el.dataset.t); });
  const split = (el, text) => {
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = text.split(' ').map(w => `<span class="w">${[...w].map(c => `<span class="ch">${c}</span>`).join('')}</span>`).join(' ');
  };
  $$('[data-split]').forEach(el => split(el, pick(el.dataset.split)));
  // both names in one size, as large as the longer one allows
  const fitNames = () => {
    const ls = $$('.names__line'); if (!ls.length) return;
    ls.forEach(l => { l.style.fontSize = ''; });
    const room = ls[0].parentElement.clientWidth, size = parseFloat(getComputedStyle(ls[0]).fontSize);
    const widest = Math.max(...ls.map(l => { const r = document.createRange(); r.selectNodeContents(l); return r.getBoundingClientRect().width; }));
    if (widest > room) ls.forEach(l => { l.style.fontSize = Math.max(17, size * room / widest) + 'px'; });
  };
  fitNames(); document.fonts?.ready.then(fitNames); addEventListener('resize', fitNames);
  $('#names').setAttribute('aria-label', `${pick('one')} ${C.couple.joiner} ${pick('two')}`);

  const guest = (qs.get('to') || '').trim().slice(0, 48);
  if (guest) { for (const id of ['gateTo', 'heroTo']) { const t = $('#' + id); t.textContent = `Dear ${guest},`; t.hidden = false; } }

  $$('.fam').forEach((f, i) => { if (!C.families[i ? 'two' : 'one'].names) { f.hidden = true; $('.fam__amp').hidden = true; } });
  $('#blessNames').innerHTML = (C.blessings?.names || []).filter(Boolean).map(n => `<span>${n}</span>`).join('');
  if (!C.blessings?.names?.length) $('#blessNames').hidden = true;
  if (!C.verse?.line && !C.blessings?.label && !C.blessings?.names?.length && !C.families?.one?.names && !C.families?.two?.names) { const f = $('#families'); if (f) f.hidden = true; }
  if (!C.blessings?.label && !C.blessings?.names?.length) $('.bless').hidden = true;
  if (!C.verse?.line) $('.verse').hidden = true;
  if (C.note) { const n = $('#noteLine'); n.textContent = C.note; n.hidden = false; }

  const timeOf = iso => fmt(iso, { hour: 'numeric', minute: '2-digit', hour12: true }).replace(':00', '').replace(/\s?([ap])m/i, (m, a) => ` ${a.toUpperCase()}M`);
  const dayLine = iso => `${fmt(iso, { weekday: 'long' })} · ${fmt(iso, { day: 'numeric', month: 'long', year: 'numeric' })}`;

  /* ======================================================================
     the arch shape: straight sides up to the shoulders, then four scalloped lobes each side
     rising to a small point, like a cut Mughal arch
     ====================================================================== */
  function archPath(w, h, x = 0, y = 0) {
    const sh = Math.min(w * .52, h * .5), top = w * .075;
    const P0 = [0, sh], P1 = [0, sh * .42], P2 = [w * .34, top + w * .04], P3 = [w * .475, top];
    const bz = t => { const u = 1 - t; return [0, 1].map(k => u * u * u * P0[k] + 3 * u * u * t * P1[k] + 3 * u * t * t * P2[k] + t * t * t * P3[k]); };
    const left = [0, .3, .55, .78, 1].map(bz);
    const right = left.map(([px, py]) => [w - px, py]).reverse();
    const f = n => n.toFixed(1);
    let d = `M${f(x)},${f(y + h)} L${f(x)},${f(y + sh)}`;
    const lobes = pts => { for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], r = Math.hypot(bx - ax, by - ay) * .6;
      d += ` A${f(r)},${f(r)} 0 0 1 ${f(x + bx)},${f(y + by)}`; } };
    lobes(left);
    d += ` L${f(x + w / 2)},${f(y + top - w * .065)} L${f(x + right[0][0])},${f(y + right[0][1])}`;
    lobes(right);
    d += ` L${f(x + w)},${f(y + h)} Z`;
    return d;
  }

  /* ======================================================================
     the monogram, in pieces (js/monogram.js): the vines sweep in from the sides, the names write
     themselves, the angels fly in and the ribbon opens between them, the leaves pop out.
     Afterwards the angels hover and the ribbon and leaves stir.
     ====================================================================== */
  const MW = 1472, MH = 1152, MX = 14, MY = 138;            // the whole monogram, in its own units
  function buildMono(el, id) {
    const order = ['vl', 'vt', 'vr', 'bn', 'la', 'lb', 'lc', 'ld', 'le', 'lf', 'lg', 'am', 'n1', 'n2', 'al', 'ar'];
    const gold = k => /^(l.|bn|al|ar)$/.test(k);
    el.innerHTML = `<svg class="mono__defs" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="400" y1="2700" x2="2600" y2="1500"><stop offset="0" class="mg1"/><stop offset=".5" class="mg2"/><stop offset="1" class="mg3"/></linearGradient></defs></svg>`
      + order.map(k => {
        const [x, y, w, h, d] = window.MONO[k];
        if (!d) return `<svg class="mp" data-p="${k}" aria-hidden="true" viewBox="${x} ${y} ${w} ${h}" style="left:${(x - MX) / MW * 100}%;top:${(y - MY) / MH * 100}%;width:${w / MW * 100}%"><text class="mono__ink mono__name" x="${x + w / 2}" y="${y + h * (k === 'n1' ? .82 : .68)}" text-anchor="middle" data-w="${w * .98}">${k === 'n1' ? one.first : two.first}</text></svg>`;
        return `<svg class="mp" data-p="${k}" aria-hidden="true" viewBox="${x} ${y} ${w} ${h}" style="left:${(x - MX) / MW * 100}%;top:${(y - MY) / MH * 100}%;width:${w / MW * 100}%"><g transform="scale(.5) translate(0,3000) scale(1,-1)"><path ${gold(k) ? `fill="url(#${id})"` : 'class="mono__ink"'} d="${d}"/></g></svg>`;
      }).join('');
    // the names are written at one size, as large as the longer one allows
    const fit = () => { const ts = $$('.mono__name', el); ts.forEach(t => { t.style.fontSize = '200px'; }); const k = Math.min(1.1, ...ts.map(t => t.dataset.w / (t.getBBox().width || 1))); ts.forEach(t => { t.style.fontSize = 200 * k + 'px'; }); };
    fit(); document.fonts?.ready.then(fit);
    const p = Object.fromEntries($$('.mp', el).map(n => [n.dataset.p, n]));
    const leaves = ['la', 'lf', 'lg', 'lb', 'lc', 'ld', 'le'].map(k => p[k]);
    // each piece turns about the point where it joins the rest
    const pivot = { vl: '20% 60%', vt: '15% 70%', vr: '90% 60%', am: '50% 30%', bn: '50% 50%', al: '60% 45%', ar: '50% 45%',
      la: '92% 62%', lb: '96% 62%', lc: '28% 96%', ld: '20% 35%', le: '62% 40%', lf: '50% 12%', lg: '10% 70%' };
    for (const k in pivot) gsap.set(p[k], { transformOrigin: pivot[k] });
    if (reduce) return { play() {} };
    const W = f => () => el.offsetWidth * f;                // distances follow the monogram's own size
    let intro = null, idle = null, seen = true;
    const hide = () => gsap.set(Object.values(p), { opacity: 0 });
    hide();
    const stir = () => {
      idle = gsap.timeline({ paused: !seen });
      const sway = (t, v, d) => idle.to(t, { ...v, duration: d, ease: 'sine.inOut', yoyo: true, repeat: -1 }, 0);
      sway(p.al, { y: W(-.034) }, 1.9); sway(p.al, { rotation: -3.2 }, 2.7); sway(p.al, { x: W(.012) }, 3.4);
      sway(p.ar, { y: W(-.03) }, 2.2); sway(p.ar, { rotation: 3 }, 3.1); sway(p.ar, { x: W(-.012) }, 2.6);
      sway(p.bn, { rotation: 1.1 }, 3.3); sway(p.bn, { y: W(-.008) }, 2.4);
      leaves.forEach((l, i) => sway(l, { rotation: i % 2 ? 7 : -7 }, 1.8 + i * .23));
    };
    const play = () => {
      intro?.kill(); idle?.kill();
      gsap.killTweensOf(Object.values(p));
      gsap.set(Object.values(p), { x: 0, y: 0, rotation: 0, scale: 1, scaleX: 1, scaleY: 1, clipPath: 'none' });
      hide();
      const tl = intro = gsap.timeline({ onComplete: stir });
      const show = (t, at) => tl.to(t, { opacity: 1, duration: .35, ease: 'none' }, at);
      const from = (t, v, d, at, ease = 'power3.out') => tl.from(t, { ...v, duration: d, ease, immediateRender: false }, at);
      // vines from the sides
      show(p.vl, 0);   from(p.vl, { x: W(-.75), rotation: -38 }, 1.7, 0);
      show(p.vt, .15); from(p.vt, { x: W(.8), y: W(-.1), rotation: 24 }, 1.6, .15);
      show(p.vr, .3);  from(p.vr, { x: W(.75), y: W(.2), rotation: 34 }, 1.7, .3);
      // the names are written left to right, the ampersand swings up between them
      const write = (t, d, at) => tl.set(t, { opacity: 1 }, at).fromTo(t, { clipPath: 'inset(-12% 101% -12% -3%)' }, { clipPath: 'inset(-12% -3% -12% -3%)', duration: d, ease: 'power1.inOut', immediateRender: false }, at);
      write(p.n1, 1.15, .95);
      show(p.am, 1.5); from(p.am, { y: W(.3), rotation: -70, scale: .4 }, 1.15, 1.5, 'back.out(1.5)');
      write(p.n2, 1.15, 1.95);
      // the angels swoop in from either side
      show(p.al, 1.3); from(p.al, { x: W(-.85) }, 2.1, 1.3, 'power2.out'); from(p.al, { y: W(.28), rotation: 26 }, 2.1, 1.3, 'back.out(1.6)');
      show(p.ar, 1.6); from(p.ar, { x: W(.85) }, 2.1, 1.6, 'power2.out'); from(p.ar, { y: W(.22), rotation: -26 }, 2.1, 1.6, 'back.out(1.6)');
      // and the ribbon opens between them
      show(p.bn, 2.75); from(p.bn, { scaleX: .04, scaleY: .5, rotation: -9, y: W(-.05) }, 1.15, 2.75, 'back.out(1.5)');
      leaves.forEach((l, i) => { show(l, 2.5 + i * .11); from(l, { scale: 0, rotation: i % 2 ? 110 : -110 }, .9, 2.5 + i * .11, 'back.out(2.2)'); });
    };
    // nothing moves while it is off the screen
    ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onToggle: s => { seen = s.isActive; idle?.paused(!seen); } });
    return { play };
  }
  const heroMono = buildMono($('.hero__mono'), 'mgHero'), footMono = buildMono($('.foot__mono'), 'mgFoot');
  $('.hero__mono').addEventListener('click', () => heroMono.play());   // tap it to see it again

  /* ======================================================================
     the gate
     ====================================================================== */
  const gate = $('#gate'), card = $('#card'), pot = $('#gatePot');
  const gBtn = $('#gateBtn'), gTo = $('#gateTo'), mono = $('.hero__mono');
  const G = {};
  let opened = false;

  function layoutGate() {
    if (opened) return;
    const W = innerWidth, H = innerHeight;
    const aw = Math.min(W * .78, 420, H * .5), ah = Math.min(H * .6, aw * 1.72);
    // the envelope's brass pot of jasmine sits on the foot of the arch, the button under it
    const pw = Math.min(aw * .48, 180, H * .2), ph = pw * 830 / 1100;
    const total = ah + ph * .6 + 12 + 46;
    const ax = (W - aw) / 2, ay = Math.max(H * .05, (H - total) / 2);
    Object.assign(G, { W, H, aw, ah, ax, ay });
    card.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const hole = archPath(aw, ah, ax, ay);
    $('#cardFill').setAttribute('d', `M${-W},${-H} H${2 * W} V${2 * H} H${-W} Z ` + hole);
    $('#holeClipPath').setAttribute('d', hole);
    $('#holeShadow').setAttribute('d', hole);
    $('#holeEdge').setAttribute('d', hole);
    const gold = archPath(aw + 18, ah + 18, ax - 9, ay - 9);
    $('#holeGold').setAttribute('d', gold);
    $('#holeShine').setAttribute('d', gold);
    // the printed card's frame: a gold rule and a row of gold dots inside it
    const m1 = Math.min(14, W * .035), m2 = m1 + 10;
    for (const [id, m] of [['cardLine', m1], ['cardDots', m2]]) {
      const r = $('#' + id);
      r.setAttribute('x', m); r.setAttribute('y', m); r.setAttribute('width', W - 2 * m); r.setAttribute('height', H - 2 * m);
    }
    Object.assign(pot.style, { width: pw + 'px', left: (W - pw) / 2 + 'px', top: ay + ah - ph * .4 + 'px' });
    gBtn.style.top = Math.min(ay + ah + ph * .6 + 12, H - 60) + 'px';
    gTo.style.top = Math.max(m2 + 8, ay - 34) + 'px';
    gTo.hidden = !guest || ay < 40 + m2;
    // sit the monogram in the wide part of the arch until the card opens
    gsap.set(mono, { clearProps: 'transform' });
    const r = mono.getBoundingClientRect();
    // centre it in the open window: between the arch's shoulders and the top of the rings
    const want = (ay + aw * .12 + ay + ah - ph * .4) / 2;
    gsap.set(mono, { y: want - (r.top + r.height / 2), scale: Math.min(1.3, aw * .97 / r.width) });
  }

  // a tap anywhere on the card opens it
  gate.addEventListener('click', () => open());
  gBtn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });

  const nameChars = $$('#names .ch');
  const heroBits = $$('.hero__kicker, .hero__invite, .hero__rule, .hero__date, .hero__place, .hero__to, .names__amp');
  function open() {
    if (opened) return;
    opened = true;
    startMusic();
    const ox = G.ax + G.aw / 2, oy = G.ay + G.ah * .55;
    card.style.transformOrigin = `${ox}px ${oy}px`;
    const tl = gsap.timeline({ onComplete: done });
    if (reduce) {
      tl.to(gate, { opacity: 0, duration: .6 })
        .set(mono, { clearProps: 'transform' }, 0)
        .set(nameChars, { opacity: 1, y: 0, rotate: 0 }, 0)
        .to(heroBits, { opacity: 1, duration: .6 }, 0);
      return;
    }
    // the gold edge of the arch lights all the way round, the pot sinks away
    gsap.killTweensOf(pot);
    tl.call(() => gate.classList.add('flash'), null, 0)
      .to([gBtn, gTo], { opacity: 0, duration: .4 }, 0)
      .to(pot, { y: G.H * .18, scale: .86, opacity: 0, duration: .9, ease: 'power2.in' }, .1)
      // through the arch
      .to(card, { scale: 9, duration: 1.7, ease: 'power3.in' }, .35)
      .to(gate, { opacity: 0, duration: .45, ease: 'none' }, 1.65)
      // the page settles: monogram up into place, names letter by letter, the rest after
      .to(mono, { y: 0, scale: 1, duration: 1.5, ease: 'power3.inOut' }, .7)
      .fromTo('.hero__spray--l', { scale: .45, rotate: -10 }, { scale: 1, rotate: 0, duration: 2, ease: 'power3.out' }, 1.1)
      .fromTo('.hero__spray--r', { scale: .45, rotate: 10 }, { scale: 1, rotate: 0, duration: 2, ease: 'power3.out', onStart: () => gsap.set('.hero__spray--r', { scaleX: -1 }) }, 1.1)
      .fromTo('.hero__scene', { y: 40, opacity: .4 }, { y: 0, opacity: .95, duration: 2, ease: 'power2.out' }, .9)
      .to('.hero__kicker, .hero__to', { opacity: 1, duration: .8 }, 1.5)
      .to(nameChars, { opacity: 1, y: 0, rotate: 0, duration: .7, ease: 'back.out(2)', stagger: .055 }, 1.7)
      .fromTo([...heroBits].filter(b => !b.matches('.hero__kicker, .hero__to')), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .9, stagger: .18 }, 2.5);
  }
  function done() {
    gate.classList.add('gone'); gate.setAttribute('aria-hidden', 'true');
    root.classList.remove('locked'); root.classList.add('opened');
    gsap.set('.hero__spray--r', { scaleX: -1 });
    ScrollTrigger.refresh();
    check();
  }

  /* ======================================================================
     things that happen when they come into view (works without IntersectionObserver or rAF)
     ====================================================================== */
  const watchers = [];
  const onView = (el, fn, at = .88) => watchers.push({ el, fn, at });
  function check() {
    if (!opened) return;
    const H = innerHeight;
    for (let i = watchers.length - 1; i >= 0; i--) {
      const w = watchers[i], r = w.el.getBoundingClientRect();
      if (r.top < H * w.at && r.bottom > 0) { w.fn(w.el); watchers.splice(i, 1); }
    }
  }
  addEventListener('scroll', check, { passive: true });
  addEventListener('resize', check);
  setInterval(check, 400);

  /* ======================================================================
     save the dates + countdown
     ====================================================================== */
  const grid = $('#calGrid');
  const cy = first ? +fmt(first.start, { year: 'numeric' }) : 2027, cm = first ? +fmt(first.start, { month: 'numeric' }) : 1;
  const lead = new Date(Date.UTC(cy, cm - 1, 1)).getUTCDay(), last = new Date(Date.UTC(cy, cm, 0)).getUTCDate();
  const evDays = new Map(events.filter(e => +fmt(e.start, { month: 'numeric' }) === cm).map(e => [+fmt(e.start, { day: 'numeric' }), e]));
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<span></span>';
  for (let d = 1; d <= last; d++) cells += evDays.has(d)
    ? `<span class="on" title="${evDays.get(d).title}">${d}<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" pathLength="1" transform="rotate(-80 20 20)"/></svg></span>`
    : `<span>${d}</span>`;
  grid.innerHTML = cells;
  $('#calKey').innerHTML = events.map(e => `<li><b>${fmt(e.start, { day: 'numeric', month: 'short' })}</b>${e.title.replace(/^The /, '')}</li>`).join('');
  onView(grid, () => $$('.on', grid).forEach((s, i) => setTimeout(() => s.classList.add('drawn'), 200 + i * 380)), .8);
  $$('#calKey li').forEach((li, i) => onView(li, () => setTimeout(() => li.classList.add('in'), 500 + i * 220), .92));

  const clock = $('#clock');
  clock.innerHTML = ['days', 'hours', 'mins', 'secs'].map(l => `<span><b>00</b><small>${l}</small></span>`).join('');
  const digits = $$('b', clock);
  const tick = () => {
    const now = Date.now(), next = events.find(e => new Date(e.start).getTime() > now);
    if (!next) { $('#countTitle').textContent = 'Thank you for celebrating with us'; clock.hidden = true; return; }
    $('#countTitle').textContent = `Until ${next.title.replace(/^The /, 'the ')}`;
    const s = Math.floor((new Date(next.start).getTime() - now) / 1000);
    [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((v, i) => {
      const t = String(v).padStart(2, '0');
      if (digits[i].textContent !== t) {
        digits[i].textContent = t;
        if (!reduce && opened) gsap.fromTo(digits[i], { y: -6, opacity: .3 }, { y: 0, opacity: 1, duration: .35, ease: 'power2.out' });
      }
    });
  };
  tick(); setInterval(tick, 1000);

  /* ======================================================================
     the events
     ====================================================================== */
  const icon = {
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.3 7-11.5A7 7 0 0 0 5 9.5C5 14.7 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.4"/></svg>',
    cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    route: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8 18h6a3.5 3.5 0 0 0 0-7h-4a3.5 3.5 0 0 1 0-7h6"/></svg>'
  };
  const art = {
    night: '<img class="arch__art arch__art--rings" src="assets/rings.webp" alt="" aria-hidden="true">',
    dusk: `<div class="sweets" aria-hidden="true"><i class="sweets__glow"></i><img class="arch__art arch__art--sweets" src="assets/madhuram.webp" alt="" loading="lazy">${Array.from({ length: 12 }, (_, i) => `<b class="spk" style="--x:${(8 + (i * 37) % 84)}%;--d:${(i * .53) % 3.2}s;--s:${.6 + (i % 4) * .18}"></b>`).join('')}</div>`,
    morning: '<img class="arch__art arch__art--church" src="assets/church.webp" alt="" aria-hidden="true" loading="lazy">'
  };
  const archKind = { night: 'night', dusk: 'dusk', morning: 'ivory' };

  $('#events').innerHTML = events.map(e => {
    const parts = e.parts.map(p => `
      <li class="part" data-rise>
        ${p.follow || !p.time ? '<p class="part__follow">Followed by</p>' : `<p class="part__time">${timeOf(p.time)}</p>`}
        <p class="part__what">${p.what}</p>
        <p class="part__venue">${placeOf(p)}</p>
        ${p.map ? `<a class="btn" href="${p.map}" target="_blank" rel="noopener">${icon.pin}Open in Google Maps</a>` : ''}
      </li>`).join('');
    const h = e.dress?.line ? e.dress : null;
    return `
    <section class="ev ev--${e.mood}" id="${e.id}" aria-labelledby="${e.id}-t">
      ${e.mood === 'night' ? '<canvas class="lights" aria-hidden="true"></canvas>' : ''}
      ${e.mood === 'dusk' ? '<div class="dusk__glow" aria-hidden="true"></div>' : ''}
      ${e.mood === 'morning' ? '<div class="kasavu" aria-hidden="true"></div><img class="spray spray--l" src="assets/foliage.webp" alt="" aria-hidden="true" loading="lazy"><img class="spray spray--r" src="assets/foliage.webp" alt="" aria-hidden="true" loading="lazy">' : ''}
      <header class="ev__head">
        <p class="ev__day" data-rise>${dayLine(e.start)}</p>
        <h2 class="title" id="${e.id}-t" data-letters="${e.title}">${e.title}</h2>
      </header>
      <div class="arch" data-arch="${archKind[e.mood]}">
        <div class="arch__body">
          ${art[e.mood]}
          <p class="arch__blurb" data-rise>${e.blurb}</p>
          <ul class="parts">${parts}</ul>
          <div class="ev__btns" data-rise>
            <button class="btn btn--solid" type="button" data-cal="${e.id}">${icon.cal}Add to calendar</button>
            ${e.mood === 'morning' && $('#route') && C.map?.title ? `<a class="btn" href="#route">${icon.route}See the route</a>` : ''}
          </div>
          ${h ? `<div class="hint" data-rise>
            <button class="hint__chip" type="button" aria-expanded="false" aria-controls="${e.id}-hint"><span class="sp">✦</span>What to wear?</button>
            <div class="hint__body" id="${e.id}-hint" role="region" aria-label="Dress hint for ${e.title}">
              <div>
                <p class="hint__line">${h.line}</p>
                <div class="swatches">${(h.colours || []).map((c, i) => `<i style="background:${c};transition-delay:${.15 + i * .07}s"></i>`).join('')}</div>
                ${h.avoid ? `<p class="hint__avoid">${h.avoid}</p>` : ''}
              </div>
            </div>
          </div>` : ''}
        </div>
      </div>
    </section>`;
  }).join('');

  /* ======================================================================
     what to wear: three cloths hung on a rail in the couple's colours, then a card each
     ====================================================================== */
  const D = C.dress;
  if (!$('#dress')) {}
  else if (!D?.title) $('#dress').hidden = true;
  else {
    // a cloth needs a light, a middle and a shadow of its colour
    const shades = hex => {
      const h = String(hex || '#fbf5e6').replace('#', ''), v = [0, 2, 4].map(i => parseInt((h.length < 6 ? [...h].map(c => c + c).join('') : h).slice(i, i + 2), 16) || 0);
      const mix = (to, k) => '#' + v.map((c, i) => Math.round(c + (to[i] - c) * k).toString(16).padStart(2, '0')).join('');
      return [mix([255, 255, 255], .42), hex, mix([70, 40, 5], .28)];
    };
    $('#cloths').innerHTML = `<i class="cloths__rail"></i>` + D.colours.slice(0, 4).map((col, i) => {
      const n = col.name, [a, b, c] = shades(col.colour), id = 'cl' + i, edge = 'M8 6 H112 C109 60 116 118 111 172 Q102 182 93.5 173 Q85 164 76.5 173 Q68 182 59.5 173 Q51 164 42.5 173 Q34 182 25.5 173 Q17 164 9 172 C4 118 11 60 8 6Z';
      return `<figure class="cloth"><svg viewBox="0 0 120 188" aria-hidden="true"><defs>
        <linearGradient id="${id}" spreadMethod="repeat" gradientUnits="userSpaceOnUse" x1="8" y1="0" x2="42.5" y2="3"><stop offset="0" stop-color="${b}"/><stop offset=".3" stop-color="${a}"/><stop offset=".62" stop-color="${b}"/><stop offset=".85" stop-color="${c}"/><stop offset="1" stop-color="${b}"/></linearGradient>
        <clipPath id="${id}c"><path d="${edge}"/></clipPath></defs>
        <path d="${edge}" fill="url(#${id})"/>
        <g clip-path="url(#${id}c)" fill="none" stroke="${/gold|bronze|mustard/i.test(n) ? '#fff1c9' : '#b8862f'}"><path d="M0 146 Q17 138 34 146 T68 146 T102 146 T136 146" stroke-width="7" opacity=".9"/><path d="M0 155 Q17 147 34 155 T68 155 T102 155 T136 155" stroke-width="1.6"/><path d="M0 137 Q17 129 34 137 T68 137 T102 137 T136 137" stroke-width="1.2"/></g>
        <path d="${edge}" fill="none" stroke="#a87a2e" stroke-opacity=".45"/></svg><figcaption>${n}</figcaption></figure>`;
    }).join('');
    const g = 'stroke="#8f6420" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
    const garment = {
      kurta: `<g ${g}><path fill="#fffdf6" d="M35 100 Q60 106 85 100 L91 164 Q60 171 29 164Z"/><path fill="#c69a4c" d="M29.8 155 Q60 162 90.2 155 L91 164 Q60 171 29 164Z"/><path fill="#c69a4c" d="M66 103 L72 102.5 L78 167 L70 168Z"/><path fill="none" d="M44 112 Q42 134 41 152 M55 112 Q54 134 53 156"/>
        <path fill="#f4cd62" d="M48 18 Q60 30 72 18 L89 25 Q99 32 107 80 L93 84 L85 54 L88 106 Q60 113 32 106 L35 54 L27 84 L13 80 Q21 32 31 25Z"/><path fill="#fff4cf" d="M46 18.5 Q60 34 74 18.5 L71 14 Q60 24 49 14Z"/><path fill="#fff4cf" d="M56.5 27 H63.5 V58 L60 62 L56.5 58Z"/><path fill="none" d="M14.5 75 L28 79 M105.5 75 L92 79 M32.5 101 Q60 108 87.5 101 M85 54 Q84 47 82 43 M35 54 Q36 47 38 43"/></g><g fill="#8f6420"><circle cx="60" cy="35" r="1.3"/><circle cx="60" cy="42" r="1.3"/><circle cx="60" cy="49" r="1.3"/></g>`,
      // a kasavu saree: pallu behind, blouse, skirt, front pleats, then the drape over the shoulder
      saree: `<g ${g}><g class="pallu"><path fill="#fffdf6" d="M73 20 L86 23 C97 42 103 72 104 104 L105 140 Q95 144 85 143 C87 108 84 66 75 36Z"/><path fill="#c69a4c" d="M104.4 118 L105 140 Q95 144 85 143 Q86 132 86 121 Q96 122 104.4 118Z"/><path fill="none" d="M104.2 113 Q96 117 86.2 116 M81 25 C90 52 94 84 94.5 116 M86 23 C95 48 99 80 100 114"/><path fill="none" stroke-width="1" d="M86 128 Q96 129 104.6 125 M85.5 136 Q96 137 104.8 133 M87 143 V149 M91 143.4 V149.6 M95 143.3 V149.5 M99 142.6 V148.8 M103 141 V147.4"/></g>
        <path fill="#e3aa34" d="M47 20 Q47 33 60 37 Q73 33 73 20 L84 24 Q92 31 95 48 L83 52 L79 43 Q78 54 75 64 H45 Q42 54 41 43 L37 52 L25 48 Q28 31 36 24Z"/><path fill="#fff4cf" d="M26 43.5 L38.7 47.5 L37 52 L25 48Z"/><path fill="#fff4cf" d="M94 43.5 L81.3 47.5 L83 52 L95 48Z"/>
        <path fill="#fffdf6" d="M45 64 Q60 69 75 64 C79 74 84 84 86 100 C90 125 94 148 97 165 Q60 177 23 165 C27 140 32 112 35 96 C37 82 42 74 45 64Z"/><path fill="#c69a4c" d="M24.7 154 Q60 166 95.2 154 L97 165 Q60 177 23 165Z"/><path fill="none" stroke-width="1" d="M25.2 150.5 Q60 162.5 94.6 150.5"/>
        <path fill="none" stroke-width="1.2" d="M37 100 C38 120 35 136 33 150 M44 104 C45 122 43 138 42 152 M82 96 C85 118 87 134 88 150"/>
        <path fill="#fffdf6" d="M56 74 L70 70 C73 100 77 138 80 169 L74 173 L69 169.5 L63 174 L57 170 L51 173.5 L47 170 C51 138 54 104 56 74Z"/><path fill="#c69a4c" d="M48.5 158.5 L53 162 L58 158.8 L63.4 162.5 L68.6 158.5 L73.6 161.7 L79 157.8 L80 169 L74 173 L69 169.5 L63 174 L57 170 L51 173.5 L47 170Z"/><path fill="none" stroke-width="1.2" d="M59 74 C58 104 55 140 53 162 M61.5 73 C61.5 104 59.5 138 58 158.8 M64 72 C65 104 64.5 138 63.4 162.5 M66 71.5 C68 104 69 136 68.6 158.5 M68 71 C71 104 73 138 73.6 161.7"/>
        <path fill="#fffdf6" d="M37 88 C41 74 48 64 56 55 C65 45 71 33 73 20 L86 23 C87 46 80 62 66 75 C55 85 46 93 37 106 Q35 97 37 88Z"/><path fill="#c69a4c" d="M82 22 L86 23 C87 46 80 62 66 75 C55 85 46 93 37 106 Q36 102 36.2 99 C44 88 53 80 63 71 C76 59 82 44 82 22Z"/><path fill="none" stroke-width="1.2" d="M76 21 C74 37 68 49 58.5 59 C50 68 43 77 38 89 M79 21.5 C78 40 72 53 61 64.5 C52 73 43 82 37 94"/></g>`
    };
    $('#wear').innerHTML = D.wear.map(w => `<div class="wear__card" data-rise><svg viewBox="0 0 120 180" aria-hidden="true">${garment[/sar|lad|wom|dress|her/i.test(`${w.art} ${w.who}`) ? 'saree' : 'kurta']}</svg><p class="wear__who">${w.who}</p><p class="wear__what">${w.what}</p>${w.note ? `<p class="wear__note">${w.note}</p>` : ''}</div>`).join('');
    if (!reduce) {
      const figs = $$('.cloth'), svgs = $$('.cloth svg');
      gsap.set(svgs, { transformOrigin: '50% 0%', scaleY: 0, opacity: 0 }); gsap.set('.cloth figcaption', { opacity: 0 }); gsap.set('.cloths__rail', { scaleX: 0 });
      onView($('#cloths'), () => {
        gsap.to('.cloths__rail', { scaleX: 1, duration: .9, ease: 'power3.inOut' });
        svgs.forEach((c, i) => {
          gsap.to(c, { opacity: 1, duration: .2, delay: .6 + i * .22 });
          gsap.to(c, { scaleY: 1, duration: 1.3, ease: 'elastic.out(1,.75)', delay: .6 + i * .22 });
          gsap.to($('figcaption', figs[i]), { opacity: 1, duration: .7, delay: 1.3 + i * .22 });
          gsap.fromTo(c, { skewX: -1.8 }, { skewX: 1.8, duration: 2.6 + i * .35, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        });
      }, .82);
      // the clothes draw themselves in ink, then the colour soaks in and the pallu sways
      $$('.wear__card').forEach((card, n) => {
        const ink = $$('svg path', card), dots = $$('svg circle', card), filled = ink.filter(e => e.getAttribute('fill') !== 'none');
        ink.forEach(e => e.setAttribute('pathLength', 1));
        gsap.set(ink, { strokeDasharray: '1 1', strokeDashoffset: 1, strokeOpacity: 0 }); gsap.set(filled, { fillOpacity: 0 }); gsap.set(dots, { opacity: 0 });
        onView(card, () => {
          const tl = gsap.timeline({ delay: .3 + n * .5 });
          ink.forEach((e, i) => tl.set(e, { strokeOpacity: 1 }, i * .13).to(e, { strokeDashoffset: 0, duration: 1.3, ease: 'power1.inOut' }, i * .13));
          tl.to(filled, { fillOpacity: 1, duration: 1, stagger: .09, ease: 'power1.out' }, '-=.7').to(dots, { opacity: 1, duration: .4 }, '<.4')
            .set(ink, { clearProps: 'strokeDasharray,strokeDashoffset' });
          const pallu = $('.pallu', card);
          if (pallu) tl.fromTo(pallu, { rotation: 0, svgOrigin: '80 22' }, { rotation: -2.6, svgOrigin: '80 22', duration: 2.3, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        }, .8);
      });
    }
  }

  // letter-by-letter titles
  $$('[data-letters]').forEach(h => {
    const text = h.dataset.letters;
    h.setAttribute('aria-label', text);
    split(h, text);
    const chs = $$('.ch', h);
    if (reduce) return;
    gsap.set(chs, { opacity: 0, y: 18, rotateX: -70 });
    onView(h, () => gsap.to(chs, { opacity: 1, y: 0, rotateX: 0, duration: .8, ease: 'power3.out', stagger: .045 }), .9);
  });
  $$('h2.title:not([data-letters])').forEach(h => {
    if (reduce || h.closest('.rsvp')) return;
    const text = h.textContent; split(h, text); h.setAttribute('aria-label', text);
    const chs = $$('.ch', h);
    gsap.set(chs, { opacity: 0, y: 18 });
    onView(h, () => gsap.to(chs, { opacity: 1, y: 0, duration: .7, ease: 'power3.out', stagger: .035 }), .9);
  });

  // dress hint chips
  $$('.hint__chip').forEach(b => b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', open);
    b.closest('.hint').classList.toggle('open', open);
    setTimeout(() => ScrollTrigger.refresh(), 650);
  }));

  // add to calendar: Apple devices get an .ics file, everyone else Google Calendar
  const utc = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && !/Chrome|CriOS|Android/.test(navigator.userAgent);
  $$('[data-cal]').forEach(b => b.addEventListener('click', () => {
    const e = events.find(x => x.id === b.dataset.cal);
    const s = new Date(e.start), en = new Date(s.getTime() + e.hours * 3600e3);
    const where = e.parts.map(placeOf).join(' / ');
    const what = `${e.title.replace(/^The /, '')}: ${one.first} & ${two.first}`;
    const details = e.parts.map(p => `${p.follow || !p.time ? 'Followed by' : timeOf(p.time)}: ${p.what}, ${placeOf(p)}`).join('\n');
    if (apple) {
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//wedding//invite//EN', 'BEGIN:VEVENT', `UID:${e.id}-${+s}@invite`, `DTSTAMP:${utc(new Date())}`,
        `DTSTART:${utc(s)}`, `DTEND:${utc(en)}`, `SUMMARY:${what}`, `LOCATION:${where.replace(/,/g, '\\,')}`, `DESCRIPTION:${details.replace(/\n/g, '\\n').replace(/,/g, '\\,')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      location.href = 'data:text/calendar;charset=utf8,' + encodeURIComponent(ics);
    } else {
      const u = new URL('https://calendar.google.com/calendar/render');
      u.search = new URLSearchParams({ action: 'TEMPLATE', text: what, dates: `${utc(s)}/${utc(en)}`, details, location: where, ctz: C.timezone || 'Asia/Kolkata' });
      open_(u.href);
    }
  }));
  const open_ = href => window.open(href, '_blank', 'noopener');

  /* ---------- arch panels: drawn to their size ---------- */
  const archStyles = {
    night: { fill: 'rgba(16,40,34,.72)', outer: '#e6c98d', inner: 'rgba(230,201,141,.45)', ow: 1.6 },
    dusk: { fill: 'rgba(58,9,22,.62)', outer: '#e6c98d', inner: 'rgba(230,201,141,.45)', ow: 1.6 },
    ivory: { fill: '#fbf6ea', outer: '#163a2e', inner: '#c69a4c', ow: 3 }
  };
  function drawArch(a) {
    const w = a.offsetWidth, h = a.offsetHeight, st = archStyles[a.dataset.arch];
    let svg = $('.arch__svg', a);
    if (!svg) { svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'arch__svg'); svg.setAttribute('aria-hidden', 'true'); a.prepend(svg); }
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const i = Math.max(7, w * .022);
    svg.innerHTML = `
      <path d="${archPath(w, h)}" fill="${st.fill}" stroke="${st.outer}" stroke-width="${st.ow}" ${a.dataset.arch === 'ivory' ? 'style="filter:drop-shadow(0 16px 26px rgba(40,30,10,.18))"' : ''}/>
      <path class="arch__in" d="${archPath(w - 2 * i, h - 2 * i, i, i)}" fill="none" stroke="${st.inner}" stroke-width="1" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${a.dataset.drawn ? 0 : 1}" style="transition:stroke-dashoffset 2.4s cubic-bezier(.5,0,.2,1)"/>`;
  }
  const arches = $$('.arch');
  const ro = new ResizeObserver(es => es.forEach(e => drawArch(e.target)));
  arches.forEach(a => {
    drawArch(a); ro.observe(a);
    onView(a, () => { a.dataset.drawn = 1; const p = $('.arch__in', a); if (p) p.style.strokeDashoffset = 0; }, .8);
  });

  /* ---------- night: fairy lights on a canvas ---------- */
  const night = $('.ev--night');
  if (night) {
    const cv = $('.lights', night), cx = cv.getContext('2d');
    const sprite = document.createElement('canvas'); sprite.width = sprite.height = 64;
    const sg = sprite.getContext('2d'), grd = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,246,214,1)'); grd.addColorStop(.18, 'rgba(255,219,140,.85)'); grd.addColorStop(.45, 'rgba(255,180,80,.25)'); grd.addColorStop(1, 'rgba(255,170,60,0)');
    sg.fillStyle = grd; sg.fillRect(0, 0, 64, 64);
    let strands = [], bokeh = [], W = 0, H = 0, drop = reduce ? 1 : 0, live = false;
    const rnd = (a, b) => a + Math.random() * (b - a);
    function size() {
      const d = Math.min(devicePixelRatio || 1, 1.5);
      W = night.offsetWidth; H = night.offsetHeight;
      cv.width = Math.round(W * d); cv.height = Math.round(H * d); cx.setTransform(d, 0, 0, d, 0, 0);
      const n = clamp(Math.round(W / 24), 12, 40);
      strands = Array.from({ length: n }, (_, i) => ({
        x: (i + rnd(.15, .85)) / n * W, top: rnd(150, 210), len: rnd(.16, .62) * Math.min(H, 1500), gap: rnd(21, 28),
        ph: rnd(0, 6.3), sp: rnd(.5, 1.1), delay: rnd(0, .35)
      }));
      bokeh = Array.from({ length: Math.round(W / 16) }, () => ({ x: rnd(0, W), y: rnd(200, H), r: rnd(10, 42), a: rnd(.04, .13), ph: rnd(0, 6.3), v: rnd(4, 12) }));
    }
    function frame(t) {
      cx.clearRect(0, 0, W, H);
      cx.globalCompositeOperation = 'lighter';
      for (const b of bokeh) {
        const y = b.y - ((t / 1000 * b.v) % (H + 100));
        const yy = y < 100 ? y + H : y;
        cx.globalAlpha = b.a * (.6 + .4 * Math.sin(t / 1400 + b.ph)) * drop;
        cx.drawImage(sprite, b.x - b.r, yy - b.r, b.r * 2, b.r * 2);
      }
      for (const s of strands) {
        const p = clamp((drop - s.delay) / (1 - s.delay)), visible = s.len * (1 - Math.pow(1 - p, 3));
        if (visible < 2) continue;
        const ang = Math.sin(t / 1000 * s.sp + s.ph) * .025;
        const sx = Math.sin(ang), sy = Math.cos(ang);
        cx.globalCompositeOperation = 'source-over';
        cx.globalAlpha = .35; cx.strokeStyle = '#c9a866'; cx.lineWidth = .7;
        cx.beginPath(); cx.moveTo(s.x, s.top); cx.lineTo(s.x + sx * visible, s.top + sy * visible); cx.stroke();
        cx.globalCompositeOperation = 'lighter';
        for (let dd = s.gap * .6, k = 0; dd < visible; dd += s.gap, k++) {
          const x = s.x + sx * dd, y = s.top + sy * dd;
          const tw = .55 + .45 * Math.sin(t / 1000 * (1.3 + (k % 5) * .35) + s.ph + k * 1.7);
          cx.globalAlpha = tw; cx.drawImage(sprite, x - 13, y - 13, 26, 26);
          cx.globalAlpha = .9; cx.fillStyle = '#fff6da'; cx.beginPath(); cx.arc(x, y, 1.6, 0, 6.283); cx.fill();
        }
      }
      cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    }
    const loop = t => { if (live) { frame(t); requestAnimationFrame(loop); } };
    size(); new ResizeObserver(() => { size(); if (!live) frame(performance.now()); }).observe(night);
    ScrollTrigger.create({ trigger: night, start: 'top 85%', end: 'top 5%', scrub: .5, onUpdate: s => { drop = reduce ? 1 : s.progress; if (!live) frame(performance.now()); } });
    ScrollTrigger.create({ trigger: night, start: 'top bottom', end: 'bottom top', onToggle: s => { live = s.isActive; if (live) requestAnimationFrame(loop); } });
    frame(0);
    // the rings float and catch the light
    if (!reduce) gsap.to($('.arch__art--rings', night), { y: -10, rotate: -3, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }

  /* ---------- dusk: the plate of sweets is carried in and glows; sugar sparkles rise ---------- */
  const dusk = $('.ev--dusk');
  if (dusk) {
    const sw = $('.sweets', dusk), plate = $('.arch__art--sweets', dusk), glow = $('.dusk__glow', dusk);
    if (reduce) { sw.classList.add('lit'); gsap.set(glow, { opacity: 1 }); }
    else {
      gsap.set(plate, { y: 60, scale: .82, opacity: 0, rotate: -6 });
      onView(sw, () => {
        gsap.to(plate, { y: 0, scale: 1, opacity: 1, rotate: 0, duration: 1.6, ease: 'power3.out' });
        gsap.to(plate, { y: -8, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.6 });
        setTimeout(() => sw.classList.add('lit'), 900);
        gsap.to(glow, { opacity: 1, duration: 3, delay: .6 });
      }, .8);
    }
  }

  /* ---------- morning: the kasavu border unrolls, leaves grow in ---------- */
  const morning = $('.ev--morning');
  if (morning && !reduce) {
    gsap.fromTo($('.kasavu', morning), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: morning, start: 'top 80%', end: 'top 20%', scrub: .6 } });
    gsap.fromTo($$('.spray', morning), { scale: .4, opacity: 0 }, { scale: 1, opacity: .9, ease: 'power2.out', scrollTrigger: { trigger: morning, start: 'top 40%', end: 'center 60%', scrub: .8 } });
    gsap.set($('.spray--r', morning), { scaleX: -1 });
    const ch = $('.arch__art--church', morning);
    gsap.fromTo(ch, { y: 50, opacity: 0, scale: .92 }, { y: 0, opacity: 1, scale: 1, ease: 'power2.out', scrollTrigger: { trigger: ch, start: 'top 95%', end: 'top 55%', scrub: .6 } });
  }

  /* ---------- hero: the backwater painting always sits below the words ---------- */
  const hero = $('#hero'), scene = $('.hero__scene'), heroInner = $('.hero__inner'), sprays = $$('.hero__spray');
  const SCENE_TOP = .385;   // the palm tops start this far down the painting
  function fitHero() {
    scene.style.width = ''; sprays.forEach(sp => { sp.style.width = ''; });
    const H = hero.offsetHeight, place = $('.hero__place');
    const textBottom = heroInner.offsetTop + place.offsetTop + place.offsetHeight + 14;
    const below = -parseFloat(getComputedStyle(scene).bottom) || 0;
    const r = L.scene.h / L.scene.w;
    const room = H + below - textBottom;
    const w = Math.max(200, Math.min(scene.offsetWidth, room / ((1 - SCENE_TOP) * r)));
    scene.style.width = w + 'px';
    scene.classList.toggle('fade-sides', w < innerWidth * .99);
    // leaf sprays in the corners: never taller than the room under the words
    const rf = L.foliage.h / L.foliage.w, sh = H * 1.02 - textBottom + 30;
    sprays.forEach(sp => { sp.style.width = Math.max(90, Math.min(sp.offsetWidth, sh / rf)) + 'px'; });
  }

  /* ---------- hero parallax ---------- */
  if (!reduce) {
    gsap.to('.hero__scene', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__inner', { y: -60, opacity: .2, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* ======================================================================
     the map: OpenStreetMap roads drawn in ink, the route drawn by your scroll
     ====================================================================== */
  const map = $('#map');
  if (map && !C.map?.title) $('#route').hidden = true;
  else if (M && map) {
    const w = M.w, h = M.h, A = M.a, B = M.b, Ly = M.layers;
    map.setAttribute('viewBox', `-10 -40 ${w + 20} ${h + 50}`);
    const join = arr => arr.join(' ');
    const label = (p, text, sub) => {
      const [x, y] = p.xy, right = x < w / 2;
      const tx = x + (right ? 46 : -46), anchor = right ? 'start' : 'end';
      return `<g class="lbl"><text x="${tx}" y="${y - 52}" text-anchor="${anchor}" font-size="40" font-weight="700" fill="#163a2e" stroke="#f6eddb" stroke-width="11" paint-order="stroke">${text}</text>
        <text x="${tx}" y="${y - 18}" text-anchor="${anchor}" font-size="27" font-weight="600" letter-spacing="2" fill="#701628" stroke="#f6eddb" stroke-width="9" paint-order="stroke">${sub}</text></g>`;
    };
    const pin = (p, kind) => {
      const [x, y] = p.xy;
      const glyph = kind === 'church'
        ? '<path d="M0,-74 v26 M-9,-64 h18" stroke="#e6c98d" stroke-width="4.5" stroke-linecap="round"/>'
        : '<path d="M-9,-72 h18 l-9,13 z M0,-59 v11 M-6,-48 h12" stroke="#e6c98d" stroke-width="3.5" fill="none" stroke-linejoin="round" stroke-linecap="round"/>';
      return `<g transform="translate(${x},${y})"><g class="pin" data-pin="${kind}">
        <ellipse cx="0" cy="2" rx="16" ry="6" fill="rgba(60,30,10,.25)"/>
        <path d="M0,0 C-8,-22 -30,-36 -30,-60 A30,30 0 1 1 30,-60 C30,-36 8,-22 0,0Z" fill="#701628" stroke="#e6c98d" stroke-width="3"/>
        ${glyph}</g></g>`;
    };
        // palms and a little boat, so it reads as a drawing
    const palm = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})" fill="none" stroke="#6f8f6c" stroke-width="4.5" stroke-linecap="round"><path d="M0,0 C4,-26 2,-48 10,-74" stroke="#a88a5a"/><path d="M10,-74 C-10,-92 -30,-84 -38,-66 M10,-74 C-4,-100 -24,-108 -40,-98 M10,-74 C14,-102 34,-112 50,-102 M10,-74 C28,-92 48,-86 56,-66 M10,-74 C12,-60 8,-50 2,-44"/></g>`;
    const boat = `<g transform="translate(${M.boat})" fill="#a87a2e"><path d="M-52,0 C-40,20 40,20 56,-10 C40,2 -30,6 -52,0Z"/><path d="M-30,-2 C-26,-26 22,-28 30,-5Z" fill="#c69a4c"/></g>`;
    map.innerHTML = `
      <defs><clipPath id="mapClip"><path d="${archPath(w, h)}"/></clipPath>
        <radialGradient id="mapPaper" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#fbf5e7"/><stop offset="1" stop-color="#ecdfc2"/></radialGradient></defs>
      <path d="${archPath(w, h)}" fill="url(#mapPaper)"/>
      <g clip-path="url(#mapClip)">
        <g fill="#cfe0d4" stroke="#9fbcae" stroke-width="2">${Ly.water.map(d => `<path d="${d}"/>`).join('')}</g>
        <path d="${join(Ly.river)}" fill="none" stroke="#9fbcae" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <path class="m-minor" d="${join(Ly.minor)}" fill="none" stroke="#d8c7a0" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${join(Ly.major)}" fill="none" stroke="#c4a46a" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${join(Ly.major)}" fill="none" stroke="#fbf4e4" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path id="routeGlow" d="${M.route}" fill="none" stroke="rgba(112,22,40,.16)" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
        <path id="routeLine" d="${M.route}" fill="none" stroke="#701628" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      ${M.palms.map(p => palm(...p)).join('')}${boat}
      <g id="car" opacity="0"><circle r="20" fill="#163a2e" stroke="#e6c98d" stroke-width="3"/>
        <path d="M-11,4 h22 v-5 l-4,-6 h-14 l-4,6Z M-7,4 v3 M7,4 v3" fill="#e6c98d" stroke="#e6c98d" stroke-width="2" stroke-linejoin="round"/></g>
      ${pin(B, 'club')}${pin(A, 'church')}
      ${label(A, C.map.from?.name || '', C.map.from?.sub || '')}
      ${label(B, C.map.to?.name || '', C.map.to?.sub || '')}
      <path d="${archPath(w, h)}" fill="none" stroke="#163a2e" stroke-width="5"/>
      <path d="${archPath(w - 36, h - 36, 18, 18)}" fill="none" stroke="#c69a4c" stroke-width="1.6"/>`;
    const stat = $('#mapStat'); stat.textContent = C.map.distance || ''; stat.hidden = !C.map.distance;
    for (const [id, p, word] of [['#mapA', C.map.from, 'Church on Maps'], ['#mapB', C.map.to, 'Reception on Maps']]) {
      const a = $(id); a.hidden = !p?.map; if (p?.map) Object.assign(a, { href: p.map, innerHTML: icon.pin + word });
    }
    const dir = $('#mapDir'); dir.hidden = !C.map.directions; if (C.map.directions) dir.href = C.map.directions;

    const line = $('#routeLine'), glowL = $('#routeGlow'), car = $('#car'), len = line.getTotalLength();
    [line, glowL].forEach(p => { p.style.strokeDasharray = `${len} ${len}`; });
    const pins = $$('.pin', map), lbls = $$('.lbl', map);
    const drawRoute = p => {
      const off = len * (1 - p);
      line.style.strokeDashoffset = off; glowL.style.strokeDashoffset = off;
      const pt = line.getPointAtLength(len * p);
      car.setAttribute('transform', `translate(${pt.x},${pt.y})`);
      car.setAttribute('opacity', p > .01 && p < .995 ? 1 : 0);
    };
    drawRoute(reduce ? 1 : 0);
    if (!reduce) {
      gsap.set(pins, { scale: 0, y: -40 }); gsap.set(lbls, { opacity: 0 });
      onView(map, () => {
        gsap.to(pins[1], { scale: 1, y: 0, duration: .7, ease: 'bounce.out' });
        gsap.to(lbls[0], { opacity: 1, duration: .6, delay: .4 });
      }, .8);
      ScrollTrigger.create({
        trigger: map, start: 'top 60%', end: 'bottom 70%', scrub: .6,
        onUpdate: s => {
          drawRoute(s.progress);
          if (s.progress > .97 && !pins[0].dataset.in) { pins[0].dataset.in = 1; gsap.to(pins[0], { scale: 1, y: 0, duration: .7, ease: 'bounce.out' }); gsap.to(lbls[1], { opacity: 1, duration: .6, delay: .3 }); }
        }
      });
    }
  }

  /* ======================================================================
     families: the card's frame of gold dots, its banana trees and birds
     ====================================================================== */
  const fam = $('.cardframe');
  if (fam) {
    const grove = $('.cardframe__lotus, .cardframe__grove', fam), banana = $$('.cardframe__banana', fam), birds = $$('.bird', fam);
    if (reduce) fam.classList.add('in');
    else {
      gsap.set(grove, { y: 50, opacity: 0 }); if (banana.length) gsap.set(banana, { y: 50, opacity: 0 });
      gsap.set(birds, { opacity: 0 });
      onView(fam, () => {
        fam.classList.add('in');
        gsap.to(grove, { y: 0, opacity: 1, duration: 1.6, ease: 'power3.out', delay: .3 });
        if (banana.length) gsap.to(banana, { y: 0, opacity: 1, duration: 1.6, ease: 'power3.out', delay: .5 });
        // the birds fly in from the left, wings beating, and settle into a hover
        birds.forEach((b, i) => {
          const tl = gsap.timeline({ delay: 1 + i * .5 });
          tl.fromTo(b, { x: -innerWidth * .7, y: 60 + i * 30, opacity: 1, rotate: -12 }, { x: 0, y: 0, rotate: 0, duration: 2.6, ease: 'power2.out' })
            .to(b, { y: i ? -10 : -7, x: i ? 6 : -5, rotate: i ? 3 : -3, duration: 2.2 + i * .4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
          gsap.fromTo(b, { scaleY: 1 }, { scaleY: .72, duration: .16, ease: 'sine.inOut', yoyo: true, repeat: 15, delay: 1 + i * .5 });
        });
      }, .75);
      // leaves move in the breeze
      gsap.to(grove, { rotate: 1.1, duration: 3.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      if (banana.length) gsap.to(banana, { rotate: -1.6, duration: 2.9, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    }
  }

  /* ======================================================================
     the couple's photographs: arch windows, a slow push-in, tap for full size
     ====================================================================== */
  const photos = (C.photos || []).filter(Boolean);
  const feature = $('.feature'), pgrid = $('#photoGrid');
  const src = n => n, alt = `${one.first} and ${two.first}`;
  if (!photos.length) $('#moments').hidden = true;
  else {
    feature.innerHTML = `<img src="${src(photos[0])}" alt="${alt}" loading="lazy">`;
    pgrid.innerHTML = photos.slice(1).map((n, i) => `<button class="ph" type="button" data-photo="${i + 1}" aria-label="Open photo ${i + 2}"><img src="${src(n)}" alt="${alt}" loading="lazy"></button>`).join('');
    const frames = [feature, ...$$('.ph', pgrid)];
    const frameArch = el => {
      const w = el.offsetWidth, h = el.offsetHeight;
      if (!w) return;
      el.querySelector('img').style.clipPath = `path('${archPath(w, h)}')`;
      let svg = $('svg', el);
      if (!svg) { svg = document.createElementNS(NS, 'svg'); svg.setAttribute('aria-hidden', 'true'); el.append(svg); }
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const i = Math.max(5, w * .03);
      svg.innerHTML = `<path d="${archPath(w, h)}" fill="none" stroke="#a87a2e" stroke-width="3"/><path d="${archPath(w - 2 * i, h - 2 * i, i, i)}" fill="none" stroke="rgba(247,240,225,.8)" stroke-width="1.2"/>`;
    };
    const pro = new ResizeObserver(es => es.forEach(e => frameArch(e.target)));
    frames.forEach(f => { frameArch(f); pro.observe(f); });
    if (!reduce) {
      gsap.fromTo($('img', feature), { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: feature, start: 'top bottom', end: 'bottom 30%', scrub: true } });
      gsap.set(feature, { opacity: 0, y: 40 });
      onView(feature, () => gsap.to(feature, { opacity: 1, y: 0, duration: 1.3, ease: 'power3.out' }), .9);
      $$('.ph', pgrid).forEach((p, i) => {
        gsap.set(p, { opacity: 0, y: 70, rotate: i % 2 ? 5 : -5 });
        onView(p, () => gsap.to(p, { opacity: 1, y: 0, rotate: i % 2 ? 1.2 : -1.2, duration: 1.2, ease: 'power3.out', delay: (i % 2) * .15 }), .92);
        // the two columns drift at different speeds
        gsap.to(p, { yPercent: i % 2 ? -10 : 4, ease: 'none', scrollTrigger: { trigger: pgrid, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    }
    // lightbox
    const lb = $('#lightbox'), lbImg = $('.lightbox__img', lb);
    let cur = 0, lastFocus = null;
    const show = (i, dir = 0) => {
      cur = (i + photos.length) % photos.length;
      lbImg.src = src(photos[cur]);
      if (!reduce) gsap.fromTo(lbImg, { opacity: 0, x: dir * 40, scale: dir ? 1 : .94 }, { opacity: 1, x: 0, scale: 1, duration: .45, ease: 'power2.out' });
    };
    const lbOpen = i => { lastFocus = document.activeElement; lb.hidden = false; root.classList.add('lb-open'); show(i); $('.lightbox__close', lb).focus(); };
    const lbClose = () => { lb.hidden = true; root.classList.remove('lb-open'); lastFocus?.focus?.(); };
    $$('[data-photo]').forEach(b => b.addEventListener('click', () => lbOpen(+b.dataset.photo)));
    $('.lightbox__close', lb).addEventListener('click', lbClose);
    $('.lightbox__nav--prev', lb).addEventListener('click', e => { e.stopPropagation(); show(cur - 1, -1); });
    $('.lightbox__nav--next', lb).addEventListener('click', e => { e.stopPropagation(); show(cur + 1, 1); });
    lb.addEventListener('click', e => { if (e.target === lb) lbClose(); });
    addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') lbClose();
      if (e.key === 'ArrowLeft') show(cur - 1, -1);
      if (e.key === 'ArrowRight') show(cur + 1, 1);
    });
    let sx = null;
    lb.addEventListener('pointerdown', e => { sx = e.clientX; });
    lb.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); });
  }

  /* ======================================================================
     every venue, with a Google Maps button
     ====================================================================== */
  const venues = [];
  events.forEach(e => e.parts.forEach(p => { if (p.map) venues.push({ e, p }); }));
  $('#venueList').innerHTML = venues.map(({ e, p }) => `
    <li class="venue">
      <span class="venue__day"><b>${fmt(e.start, { day: 'numeric' })}</b><small>${fmt(e.start, { month: 'short' })}</small></span>
      <span class="venue__txt">
        <small>${e.title.replace(/^The /, '')} · ${p.follow || !p.time ? 'to follow' : timeOf(p.time)}</small>
        <strong>${p.what === e.title.replace(/^The /, '') ? p.venue : `${p.what}, ${p.venue}`}</strong>
        <em>${p.place}</em>
      </span>
      <a class="btn venue__btn" href="${p.map}" target="_blank" rel="noopener" aria-label="${p.venue} on Google Maps">${icon.pin}<span>Maps</span></a>
    </li>`).join('');
  if (!venues.length) $('#venues').hidden = true;
  $$('.venue').forEach((v, i) => {
    if (reduce) return;
    const pinI = $('.venue__btn svg', v);
    gsap.set(v, { opacity: 0, x: i % 2 ? 40 : -40 });
    onView(v, () => {
      gsap.to(v, { opacity: 1, x: 0, duration: .9, ease: 'power3.out' });
      gsap.fromTo(pinI, { y: -18, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'bounce.out', delay: .45 });
    }, .92);
  });
  onView($('#venueList'), el => el.classList.add('in'), .85);

  /* ======================================================================
     RSVP: saved to a Google Sheet, WhatsApp as the fallback
     ====================================================================== */
  const checks = $('#fEvents');
  checks.innerHTML = events.map(e => `<label class="check"><input type="checkbox" value="${e.id}" checked> ${e.title.replace(/^The /, '')}<small>${fmt(e.start, { day: 'numeric', month: 'short' })}</small></label>`).join('');
  let count = 1;
  $$('[data-step]').forEach(b => b.addEventListener('click', () => { count = clamp(count + +b.dataset.step, 1, 12); $('#fCount').textContent = count; }));
  if (guest) $('#fName').value = guest;
  // "Sorry, can't attend" hides the events and the head count
  const form = $('#rsvpForm'), rDone = $('#rsvpDone');
  const yes = () => form.attending.value === 'Yes';
  $$('input[name=attending]', form).forEach(r => r.addEventListener('change', () => $$('[data-yes]', form).forEach(f => f.hidden = !yes())));
  /* a reply goes to the builder's inbox when the invite is live, or to WhatsApp when a number is set */
  async function sendReply(R, data, text) {
    if (R.endpoint) {
      const r = await fetch(R.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.ok === false) throw new Error(j.error || 'Your reply did not send. Check your connection and try again.');
      return;
    }
    const wa = String(R.whatsapp || '').replace(/\D/g, '');
    if (wa) window.open(`https://wa.me/${wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const name = $('#fName').value.trim(), err = $('#fErr'), R = C.rsvp || {};
    const chosen = $$('input:checked', checks).map(i => events.find(e => e.id === i.value));
    const fail = t => { err.textContent = t; err.hidden = false; };
    if (!name) { fail('Please add your name.'); $('#fName').focus(); return; }
    if (yes() && !chosen.length) { fail('Please tick at least one event, or choose “Sorry, can’t attend”.'); return; }
    err.hidden = true;
    const note = $('#fNote').value.trim(), btn = $('button[type=submit]', form);
    const lines = [`Hello! This is ${name}, replying to ${one.first} & ${two.first}'s invitation.`, ''];
    if (yes()) lines.push('We will join you for:', ...chosen.map(e => `✓ ${bare(e.title)} (${fmt(e.start, { day: 'numeric', month: 'short' })})`), '', `Number of guests: ${count}`);
    else lines.push('Sadly we can’t make it, but we send our love and blessings.');
    if (note) lines.push('', note);
    btn.disabled = true;
    try { await sendReply(R, { name, attending: yes() ? 'yes' : 'no', guests: yes() ? count : 1, events: yes() ? chosen.map(e => bare(e.title)) : [], message: note }, lines.join('\n')); }
    catch (e) { fail(e.message); return; }
    finally { btn.disabled = false; }
    $('#rsvpThanks').textContent = yes() ? `Thank you, ${name}! We can’t wait to celebrate with you.` : `Thank you for letting us know, ${name}. You’ll be missed, and we’re grateful for your blessings.`;
    form.hidden = true; rDone.hidden = false;
  });
  $('#rsvpAgain').addEventListener('click', () => { rDone.hidden = true; form.hidden = false; });

  /* ======================================================================
     reveals, footer lotus
     ====================================================================== */
  $$('[data-rise]').forEach(el => onView(el, e => e.classList.add('in')));
  onView($('.foot__mono'), () => footMono.play(), .8);
  onView($('.foot__bloom'), e => e.classList.add('in'), .92);

  /* ======================================================================
     music, started by the tap that opens the card (a real tap, so browsers allow it)
     ====================================================================== */
  const mBtn = $('#music');
  let audio = null, fade;
  const setBtn = on => { mBtn.setAttribute('aria-pressed', on); mBtn.setAttribute('aria-label', on ? 'Pause music' : 'Play music'); };
  if (C.music) {
    audio = new Audio(C.music); audio.loop = true; audio.preload = 'auto';
    audio.addEventListener('error', () => { mBtn.hidden = true; audio = null; });
    mBtn.hidden = false;
    mBtn.addEventListener('click', () => { if (!audio) return; audio.paused ? play() : (audio.pause(), setBtn(false)); });
  }
  function play() {
    if (!audio) return;
    audio.volume = 0;
    audio.play().then(() => {
      setBtn(true); clearInterval(fade);
      fade = setInterval(() => { audio.volume = Math.min(.85, audio.volume + .04); if (audio.volume >= .85) clearInterval(fade); }, 90);
    }).catch(() => {});
  }
  function startMusic() { if (audio && audio.paused) play(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && audio && !audio.paused) { audio.pause(); audio._was = true; } else if (!document.hidden && audio?._was) { audio._was = false; play(); } });

  /* ---------- go ---------- */
  const start = () => {
    layoutGate(); fitHero();
    heroMono.play();
    if (!reduce) gsap.to(pot, { y: -6, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    if (qs.has('open')) open();
  };
  let rz, rw = innerWidth;
  addEventListener('resize', () => {
    if (opened && innerWidth === rw) return;   // a phone's address bar sliding away: nothing to lay out again
    rw = innerWidth; layoutGate(); clearTimeout(rz); rz = setTimeout(() => { fitHero(); ScrollTrigger.refresh(); }, 150);
  });
  if (document.fonts?.ready) document.fonts.ready.then(start); else addEventListener('load', start);
})();
