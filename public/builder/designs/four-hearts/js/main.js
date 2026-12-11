(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const lerp = (a, b, t) => a + (b - a) * t;


  /* ---------------- the two couples, the events and the reply form ---------------- */
  const X = window.TWO, C = X.C, esc = X.esc;
  $$('[data-people]').forEach(box => {
    const ps = X.people(box.dataset.people);
    box.innerHTML = ps.map(p => `<div class="person"><p class="first" data-split data-r data-fit>${esc(p.name)}</p>${p.surname ? `<p class="last" data-r>${esc(p.surname)}</p>` : ""}${p.parents ? `<p class="parents" data-r>${esc(p.parents)}</p>` : ""}${p.house ? `<p class="house-name" data-r>${esc(p.house)}</p>` : ""}</div>`).join('<p class="amp" data-r>&amp;</p>');
    if (!ps.length) box.hidden = true;
  });
  $$('[data-photos]').forEach(box => {
    const side = box.dataset.photos, ph = (C[side].photos || []).filter(p => p && p.photo), [a, b] = X.split(C.couples[side === 'son' ? 'first' : 'second']);
    box.innerHTML = ph.length ? ph.map((p, i) => `<img src="${esc(p.photo)}" alt="${i ? '' : esc([a, b].filter(Boolean).join(' and '))}"${i ? '' : ' class="on"'}>`).join('')
      : `<p class="mono">${esc(X.initial(a))}${b ? `<i>&amp;</i>${esc(X.initial(b))}` : ''}</p>`;
  });

  $('#evs').innerHTML = X.events.map((e, i) => `<div class="ev">
      ${X.events.length > 1 ? `<p class="ev-name" data-r>${esc(e.name)}</p>` : ''}
      <div class="date-row" data-r><span class="dr-side">${X.fmt(e.start, { weekday: 'long' })}</span><span class="dr-mid"><b>${X.fmt(e.start, { day: 'numeric' })}</b><em>${X.fmt(e.start, { month: 'long', year: 'numeric' })}</em></span><span class="dr-side">${X.clock(e.start)}</span></div>
      <div class="venue" data-r>${e.venue ? `<p class="v-name">${esc(e.venue)}</p>` : ''}${e.place ? `<p class="v-sub">${esc(e.place)}</p>` : ''}</div>
      ${e.note ? `<p class="ev-note" data-r>${esc(e.note)}</p>` : ''}
      <div class="btns" data-r>${e.map ? `<a class="btn btn-solid" href="${esc(e.map)}" target="_blank" rel="noopener">Get directions</a>` : ''}<button class="btn btn-ghost" data-save="${i}" type="button">Save the date</button></div>
    </div>`).join('');
  $$('[data-save]').forEach(b => b.addEventListener('click', () => X.save(X.events[+b.dataset.save])));
  window.replyForm($('#replyBox'), { rsvp: C.rsvp, events: X.events.map(e => e.name) });

  /* ---------------- text splitting ---------------- */
  $$('[data-split]').forEach(el => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          // letters animate one by one; each word stays in one piece when the line wraps
          n.textContent.split(/(\s+)/).forEach(w => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(' ')); return; }
            const word = document.createElement('span'); word.className = 'wd';
            [...w].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; s.style.setProperty('--i', i++); word.appendChild(s); });
            frag.appendChild(word);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
  });
  // captions: word by word
  $$('.cap').forEach(cap => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(w => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'w'; s.textContent = w; s.style.setProperty('--i', i++);
            frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(cap);
    const [a, b] = cap.dataset.at.split(',').map(Number);
    cap._a = a; cap._b = b;
  });

  /* ---------------- reveal on view ---------------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .18, rootMargin: '0px 0px -6% 0px' });
  $$('[data-r]').forEach(el => { if (!el.closest('#hero')) io.observe(el); });

  /* ---------------- scenes ---------------- */
  $$('.scene').forEach(s => s.style.height = `calc(${s.dataset.len} * 100svh)`);

  const RW = ['M54 72 C 46 90, 32 82, 28 98 S 14 116, 2 120', 'M54 72 C 40 86, 40 96, 24 100 S 6 108, -4 122', 'M54 72 C 46 90, 32 82, 28 98 S 14 116, 2 120'].join(';');
  const RIB = `<svg class="ribbon" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M54 72 C 46 90, 32 82, 28 98 S 14 116, 2 120"><animate attributeName="d" dur="1.8s" repeatCount="indefinite" values="${RW}"/></path></svg>`;
  function makeDove(stage, rib, opt = {}) {
    const d = document.createElement('div');
    d.className = 'dove' + (rib ? ' r' + rib : '');
    d.innerHTML = `<div class="flip">${rib ? RIB : ''}<div class="bird"></div></div>`;
    if (opt.w) d.style.setProperty('--dw', opt.w);
    d.style.setProperty('--fs', (opt.fs || (.42 + Math.random() * .14)).toFixed(2) + 's');
    d.style.setProperty('--fd', (-Math.random()).toFixed(2) + 's');
    d.style.setProperty('--bd', (-Math.random() * 3).toFixed(2) + 's');
    d.style.opacity = 0;
    stage.appendChild(d);
    return d;
  }

  // resolve a point: [x, y] in stage fractions, or [selector, ax, ay] relative to an element
  function pt(stage, p) {
    const W = stage.clientWidth, H = stage.clientHeight;
    if (typeof p[0] === 'string') {
      const sr = stage.getBoundingClientRect();
      const r = stage.querySelector(p[0]).getBoundingClientRect();
      return [r.left - sr.left + r.width * p[1], r.top - sr.top + r.height * p[2]];
    }
    return [p[0] * W, p[1] * H];
  }
  // Catmull-Rom through points
  function path(P, t) {
    if (P.length === 1) return P[0];
    const n = P.length - 1, f = clamp(t) * n, i = Math.min(Math.floor(f), n - 1), u = f - i;
    const p0 = P[Math.max(i - 1, 0)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(i + 2, n)];
    const c = (a, b, c2, d) => .5 * ((2 * b) + (-a + c2) * u + (2 * a - 5 * b + 4 * c2 - d) * u * u + (-a + 3 * b - 3 * c2 + d) * u * u * u);
    return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
  }
  // place dove; face: 'r' | 'l' | 'auto' (from motion)
  function put(d, stage, pts, t, o = {}) {
    const P = pts.map(p => pt(stage, p));
    const [x, y] = path(P, t);
    let face = o.face || 'auto', tilt = 0;
    if (face === 'auto' || o.tilt !== false) {
      const [x2, y2] = path(P, clamp(t + .02)), [x0, y0] = path(P, clamp(t - .02));
      const dx = x2 - x0, dy = y2 - y0;
      if (face === 'auto') face = dx < -.5 ? 'l' : 'r';
      if (Math.abs(dx) + Math.abs(dy) > 1) tilt = clamp(Math.atan2(dy, Math.abs(dx)) * 57.3 * .6, -20, 20);
    }
    d.classList.toggle('left', face === 'l');
    const w = d.offsetWidth, h = d.offsetHeight, s = o.s || 1;
    const rot = face === 'l' ? -tilt : tilt;
    d.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${s})`;
    d.style.opacity = o.op == null ? 1 : o.op;
  }

  const scenes = [];
  function scene(id, setup, run) {
    const sec = document.getElementById(id), stage = sec.querySelector('.stage');
    const st = setup(stage, sec) || {};
    scenes.push({ sec, stage, caps: $$('.cap', stage), run: p => run(p, stage, st, sec) });
  }

  // 1 · two doves hover over the family home, then fly out to either side
  scene('sAmma', st => ({ L: makeDove(st, 'l'), S: makeDove(st, 's') }), (p, st, { L, S }) => {
    const hL = ['.house', .36, .04], hS = ['.house', .64, .04];
    const t = ease(seg(p, .62, .98)), arrive = ease(seg(p, 0, .16));
    if (t <= 0) {
      put(L, st, [[.2, .3], hL], arrive, { face: 'r', op: arrive });
      put(S, st, [[.8, .3], hS], arrive, { face: 'l', op: arrive });
    } else {
      put(L, st, [hL, [.3, .42], [.12, .3], [-.3, .2]], t);
      put(S, st, [hS, [.7, .42], [.88, .3], [1.3, .2]], t);
    }
  });

  // 2 · For her son: lilac dove flies to the first home, a companion rises, they leave together
  scene('sSon', st => ({ L: makeDove(st, 'l'), C: makeDove(st, null) }), (p, st, { L, C }) => {
    const spotL = ['.house', .38, .0], spotC = ['.house', .62, .0];
    const t1 = ease(seg(p, .0, .34)), t2 = ease(seg(p, .38, .56)), t3 = ease(seg(p, .74, 1));
    if (t3 <= 0) {
      put(L, st, [[-.25, .3], [.16, .36], spotL], t1, t1 >= 1 ? { face: 'r' } : {});
      put(C, st, [['.house', .6, .4], spotC], t2, { face: 'l', op: t2, s: lerp(.7, 1, t2) });
    } else {
      put(L, st, [spotL, [.42, .38], [.75, .26], [1.3, .12]], t3);
      put(C, st, [spotC, [.58, .44], [.86, .32], [1.4, .2]], clamp(t3 * .96));
    }
  });

  // 3 · For her daughter: mirror of chapter two with the sage dove
  scene('sDaughter', st => ({ S: makeDove(st, 's'), C: makeDove(st, null) }), (p, st, { S, C }) => {
    const spotS = ['.house', .62, .0], spotC = ['.house', .38, .0];
    const t1 = ease(seg(p, .0, .34)), t2 = ease(seg(p, .38, .56)), t3 = ease(seg(p, .74, 1));
    if (t3 <= 0) {
      put(S, st, [[1.25, .3], [.84, .36], spotS], t1, t1 >= 1 ? { face: 'l' } : {});
      put(C, st, [['.house', .4, .4], spotC], t2, { face: 'r', op: t2, s: lerp(.7, 1, t2) });
    } else {
      put(S, st, [spotS, [.58, .38], [.25, .26], [-.3, .12]], t3);
      put(C, st, [spotC, [.42, .44], [.14, .32], [-.4, .2]], clamp(t3 * .96));
    }
  });

  // 4 · When: dates are crossed out one by one, then the wedding day is circled and both doves come to it
  const grid = $('#calGrid');
  const lead = new Date(Date.UTC(X.year, X.month - 1, 1)).getUTCDay(), last = new Date(Date.UTC(X.year, X.month, 0)).getUTCDate();
  for (let i = 0; i < lead; i++) grid.appendChild(document.createElement('span'));
  for (let d = 1; d <= last; d++) {
    const s = document.createElement('span');
    s.textContent = d;
    if ((d + lead) % 7 === 1) s.classList.add('sunday');
    s.dataset.d = d;
    grid.appendChild(s);
  }
  const crossOrder = Array.from({ length: last }, (_, i) => i + 1).filter(d => d !== X.day && (d + lead) % 7 < 2).sort((a, b) => (a * 7) % 11 - (b * 7) % 11);
  crossOrder.forEach(d => grid.querySelector(`[data-d="${d}"]`).insertAdjacentHTML('beforeend', '<svg class="x" viewBox="0 0 26 26"><path d="M5 6 L21 20 M20 5 L6 21"/></svg>'));
  const ten = grid.querySelector(`[data-d="${X.day}"]`);
  ten.insertAdjacentHTML('beforeend', '<svg class="o" viewBox="0 0 50 50"><path class="a" d="M26 4 C 12 3, 4 13, 5 25 C 6 38, 15 46, 26 46"/><path class="b" d="M24 4 C 38 3, 46 12, 45 24 C 44 37, 36 46, 24 46"/></svg>');
  scene('sWhen', st => ({ L: makeDove(st, 'l', { w: 'clamp(46px,13vw,72px)' }), S: makeDove(st, 's', { w: 'clamp(46px,13vw,72px)' }) }), (p, st, { L, S }) => {
    const k = seg(p, .3, .72);
    crossOrder.forEach((d, i) => grid.querySelector(`[data-d="${d}"]`).classList.toggle('crossed', k > i / crossOrder.length + .02));
    ten.classList.toggle('chosen', p > .78);
    const t = ease(seg(p, .78, .96));
    put(L, st, [[-.25, .45], [.1, .3], ['#cal', .16, -.02]], t, t >= 1 ? { face: 'r', op: 1 } : { op: t > 0 ? 1 : 0 });
    put(S, st, [[1.25, .45], [.9, .3], ['#cal', .84, -.02]], t, t >= 1 ? { face: 'l', op: 1 } : { op: t > 0 ? 1 : 0 });
  });

  // 5 · One altar: two dove couples fly in over the church and their ribbons tie into one bow
  const petals = $('#sAltar .petals');
  const PC = ['#E9DDF4', '#FFFFFF', '#F6DCD6', '#DCE8D6', '#EFE4F7'];
  for (let i = 0; i < 26; i++) {
    const e = document.createElement('i');
    e.className = 'petal';
    e.style.left = (Math.random() * 100) + '%';
    e.style.background = PC[i % PC.length];
    e.style.setProperty('--dx', ((Math.random() - .5) * 140).toFixed(0) + 'px');
    e.style.animationDuration = (7 + Math.random() * 6).toFixed(1) + 's';
    e.style.animationDelay = (-Math.random() * 12).toFixed(1) + 's';
    e.style.transform = `scale(${(.6 + Math.random() * .7).toFixed(2)})`;
    petals.appendChild(e);
  }
  let rang = false;
  // the two families' doves fly in as two couples, become the painting, and the halves glide together to tie one bow
  const couples = $('#sAltar .couples');
  // dove centres in two-couples.webp (fractions of its box); each half starts 9% out and glides in
  const GAP = .05, DY = .32, CL = [.121, .358], CS = [.642, .881];
  scene('sAltar', st => ({ L: makeDove(st, 'l'), S: makeDove(st, 's'), Lc: makeDove(st, null), Sc: makeDove(st, null) }),
  (p, st, { L, S, Lc, Sc }, sec) => {
    st.style.setProperty('--rise', ease(seg(p, 0, .14)).toFixed(3));
    const t = ease(seg(p, .12, .5)), tc = ease(seg(p, .15, .53));
    const cf = ease(seg(p, .5, .58)), jn = ease(seg(p, .58, .7)), nm = ease(seg(p, .68, .78));
    const dw = (couples.offsetWidth * .21).toFixed(1) + 'px';
    [L, S, Lc, Sc].forEach(d => d.style.setProperty('--dw', dw));
    const cw = '.church', at = (x, side) => ['.couples', x + side * GAP * (1 - jn), DY];
    const fly = (d, pts, k, face) => put(d, st, pts, k, k >= 1 ? { face, op: 1 - cf } : { op: k > 0 ? 1 : 0 });
    fly(L, [[-.25, .62], [.1, .5], [cw, .22, .4], [.16, .2], at(CL[0], -1)], t, 'r');
    fly(Lc, [[-.3, .8], [.08, .7], [cw, .3, .5], [.46, .14], at(CL[1], -1)], tc, 'l');
    fly(S, [[1.25, .62], [.9, .5], [cw, .78, .4], [.84, .2], at(CS[1], 1)], t, 'l');
    fly(Sc, [[1.3, .8], [.92, .7], [cw, .7, .5], [.54, .14], at(CS[0], 1)], tc, 'r');
    couples.style.setProperty('--cf', cf.toFixed(3));
    couples.style.setProperty('--jn', jn.toFixed(3));
    couples.style.setProperty('--nm', nm.toFixed(3));
    couples.classList.toggle('tied', jn >= 1);
    const paired = jn > .85;
    sec.classList.toggle('fin', p >= .66);
    sec.classList.toggle('paired', paired);
    sec.classList.toggle('ring-on', paired && p < .98);
    if (paired && !rang) { rang = true; bell(); }
    if (p < .5) rang = false;
  });

  /* ---------------- scroll driver ---------------- */
  const root = document.documentElement;
  const altar = $('#sAltar');
  function update() {
    const vh = innerHeight;
    scenes.forEach(s => {
      const r = s.sec.getBoundingClientRect();
      if (r.bottom < -vh * .2 || r.top > vh * 1.2) return;
      const p = clamp(-r.top / (r.height - vh));
      s.run(p);
      s.caps.forEach(c => {
        c.classList.toggle('on', p >= c._a && p < c._b);
        c.classList.toggle('off', p >= c._b);
      });
    });
    // dawn turns to morning: slowly over the story, then fully as the bells ring
    const ar = altar.getBoundingClientRect();
    const before = clamp(scrollY / Math.max(1, scrollY + ar.top));
    const ap = clamp(-ar.top / (ar.height - vh));
    root.style.setProperty('--morning', (before * .4 + ease(seg(ap, .45, .7)) * .6).toFixed(3));
  }
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);

  /* ---------------- photos ---------------- */
  $$('.arch-photos').forEach(box => {
    const imgs = $$('img', box);
    if (imgs.length < 2) return;
    let i = 0;
    setInterval(() => {
      const r = box.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      imgs[i].classList.remove('on');
      i = (i + 1) % imgs.length;
      imgs[i].classList.add('on');
    }, 3800);
  });

  /* ---------------- countdown ---------------- */
  const target = new Date(X.start).getTime();
  const cdEls = Object.fromEntries($$('#cd b').map(b => [b.dataset.u, b]));
  const pad = n => String(n).padStart(2, '0');
  function tick() {
    let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    const d = Math.floor(s / 86400); s %= 86400;
    cdEls.d.textContent = pad(d); cdEls.h.textContent = pad(Math.floor(s / 3600));
    cdEls.m.textContent = pad(Math.floor(s % 3600 / 60)); cdEls.s.textContent = pad(s % 60);
  }
  tick(); setInterval(tick, 1000);

  /* ---------------- music & bell ---------------- */
  const audio = $('#music'), mBtn = $('#musicBtn');
  if (C.music) audio.src = C.music;
  let wantMusic = true, actx = null, fadeT = null;
  function fadeTo(v, ms, done) {
    clearInterval(fadeT);
    const from = audio.volume, t0 = Date.now();
    fadeT = setInterval(() => {
      const k = clamp((Date.now() - t0) / ms);
      audio.volume = lerp(from, v, k);
      if (k >= 1) { clearInterval(fadeT); done && done(); }
    }, 40);
  }
  function playMusic() { if (!C.music) return; audio.volume = 0; audio.play().then(() => fadeTo(.55, 2200)).catch(() => {}); }
  function bell() {
    if (!wantMusic || !actx) return;
    const now = actx.currentTime;
    [0, 1.1].forEach((off, k) => {
      const base = k ? 392 : 523.25;
      [[1, .22], [2.4, .08], [3.0, .05], [4.2, .03], [.5, .06]].forEach(([mul, g]) => {
        const o = actx.createOscillator(), v = actx.createGain();
        o.type = 'sine'; o.frequency.value = base * mul;
        v.gain.setValueAtTime(0, now + off);
        v.gain.linearRampToValueAtTime(g * .5, now + off + .01);
        v.gain.exponentialRampToValueAtTime(.0001, now + off + 3.6 / Math.sqrt(mul));
        o.connect(v).connect(actx.destination);
        o.start(now + off); o.stop(now + off + 4);
      });
    });
  }
  mBtn.addEventListener('click', () => {
    wantMusic = !wantMusic;
    mBtn.classList.toggle('off', !wantMusic);
    if (wantMusic) { playMusic(); mBtn.setAttribute('aria-label', 'Pause music'); }
    else { mBtn.setAttribute('aria-label', 'Play music'); fadeTo(0, 600, () => audio.pause()); }
  });

  /* ---------------- open ---------------- */
  $('#openBtn').addEventListener('click', () => {
    try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    playMusic();
    X.fit(); mBtn.hidden = !C.music;
    $('#gate').classList.add('gone');
    document.body.classList.remove('locked');
    document.body.classList.add('open');
    scrollTo(0, 0);
    setTimeout(() => $$('#hero [data-r]').forEach(el => el.classList.add('in')), 900);
    update();
  });

  update();
  addEventListener('load', update);
})();
