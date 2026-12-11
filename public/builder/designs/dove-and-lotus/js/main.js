(() => {
  const C = window.CONFIG, LY = window.LAYOUT;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  // The animations stay on even when a phone reports reduced motion (battery saver turns
  // that on for many Android phones); everything is kept light instead.
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const bride = C.couple.bride, groom = C.couple.groom;
  const setText = (id, t) => { const el = $('#' + id); if (el) el.textContent = t || ''; return el; };
  const root = document.documentElement.style;
  const tz = C.timezone || 'Asia/Kolkata';
  const fmt = (iso, o) => { const x = new Date(iso); return isNaN(x) ? '' : new Intl.DateTimeFormat('en-GB', { timeZone: tz, ...o }).format(x); };
  const clock = iso => fmt(iso, { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
  const dateLong = fmt(C.weddingStart, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $$('[data-t]').forEach(el => { const v = el.dataset.t.split('.').reduce((o, k) => o?.[k], C); el.textContent = v || ''; if (!v) el.hidden = true; });
  const phone = innerWidth < 700;

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  /* ---------- painted-art geometry from tools/cut.py ---------- */
  const setBox = (prefix, box) => ['x', 'y', 'w', 'h'].forEach((k, i) => root.setProperty(`--${prefix}${k}`, (box[i] * 100).toFixed(3) + '%'));
  root.setProperty('--frame-ar', (LY.frame.w / LY.frame.h).toFixed(4));
  setBox('fo', LY.frame.opening);

  /* =========================================================
     Lotus: painted petals fanned out in three rings around the seed pod.
     --o on the .lotus box is the bloom (0 = closed bud, 1 = open).
     ========================================================= */
  const RINGS = [
    { n: 9, spread: 84, img: 'petal-outer', h: 1, st: 0 },
    { n: 7, spread: 56, img: 'petal-outer', h: .9, st: .14 },
    { pod: true },
    { n: 5, spread: 38, img: 'petal-inner', h: .64, st: .3 }
  ];
  function buildLotus(el) {
    let html = '', k = 0;
    RINGS.forEach((r, ri) => {
      if (r.pod) { html += '<img class="pod" src="assets/art/pod.webp" alt="">'; return; }
      for (let i = 0; i < r.n; i++) {
        const a = r.n === 1 ? 0 : -r.spread + (2 * r.spread * i) / (r.n - 1);
        html += `<img class="petal r${ri}" src="assets/art/${r.img}.webp" alt="" style="--a:${a.toFixed(1)};--f:${(Math.abs(a) / 90).toFixed(3)};--h:${r.h};--st:${r.st};--k:${k++};z-index:${ri * 10 + 10 - Math.round(Math.abs(a) / 10)}">`;
      }
    });
    el.innerHTML = html;
  }
  $$('.lotus').forEach(buildLotus);

  /* =========================================================
     Build
     ========================================================= */
  const I = C.invitation;
  // An empty parents' line is left out.
  const parentsLine = (el, text, who) => {
    if (text) { el.textContent = text; el.hidden = false; return; }
    el.hidden = true;
  };

  // Opening
  setText('dWelcome', C.welcome);
  $('#dHint').innerHTML = `<span>${esc(C.doorHint)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V12m0-1a1.5 1.5 0 0 1 3 0v4.5c0 3-2 5.5-5.5 5.5h-1c-2 0-3.3-1-4.3-2.5L5 15.5a1.5 1.5 0 0 1 2.5-1.6L9 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const to = new URLSearchParams(location.search).get('to');
  if (to) { const d = $('#dDear'); d.textContent = `Dear ${to.slice(0, 60)},`; d.hidden = false; }

  // First page: Ganesh ji, the bride then the groom, typed letter by letter
  const F = C.firstPage;
  setText('fpShri', F.shri);
  setText('fpMantra', F.mantra);
  setText('fpBless', F.bless);
  const typed = (id, word) => { const el = $('#' + id); el.setAttribute('aria-label', word); el.innerHTML = [...word].map(c => `<span class="t" aria-hidden="true">${esc(c)}</span>`).join(''); return el; };
  typed('fpBride', bride);
  typed('fpGroom', groom);
  parentsLine($('#fpBrideParents'), I.brideParents, 'Daughter');
  parentsLine($('#fpGroomParents'), I.groomParents, 'Son');
  // one timeline for the page: each line arrives after the one before, the names letter by letter
  {
    let t = 0.15;
    const step = (el, dt) => { el.style.setProperty('--d', t.toFixed(2) + 's'); t += dt; };
    $$('.fp > *, .fp-names > *, .fp-arrow', $('#first')).forEach(el => {
      if (el.classList.contains('fp-names') || el.hidden) return;
      if (el.classList.contains('fp-name')) { $$('.t', el).forEach(s => step(s, .11)); t += .15; return; }
      step(el, el.classList.contains('fp-ganesh') ? .45 : .22);
    });
  }

  // Save the date: the calendar sits inside the scroll, with the day circled in gold
  {
    const [Y, M, D] = fmt(C.weddingStart, { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().map(Number);
    const first = new Date(Y, M - 1, 1).getDay(), total = new Date(Y, M, 0).getDate();
    setText('sdMonth', MONTHS[M - 1]);
    setText('sdYear', String(Y));
    let cells = '';
    for (let i = 0; i < first; i++) cells += '<span></span>';
    for (let d = 1; d <= total; d++) {
      cells += d === D
        ? `<span class="sd-day sd-the" aria-label="${d} ${MONTHS[M - 1]}, the wedding day"><b>${d}</b><svg viewBox="0 0 60 60" aria-hidden="true"><path pathLength="1" d="M31 6c14 0 24 10 23 24-1 15-12 24-25 24C15 54 6 44 6 31 6 17 17 7 33 8"/></svg></span>`
        : `<span class="sd-day">${d}</span>`;
    }
    $('#sdDays').innerHTML = cells;
    setText('sdNote', `${DAYS[new Date(Y, M - 1, D).getDay()]} · ${[C.venue.name, C.venue.town].filter(Boolean).join(' · ')}`);
  }

  // Portrait
  const apImg = $('#apImg');
  if (C.portrait.photo) apImg.src = C.portrait.photo; apImg.alt = `${bride} and ${groom}`;
  $('#archPhoto').hidden = !C.portrait.photo;
  setText('pLine', C.portrait.line);

  // Countdown
  setText('cdNote', `From ${clock(C.weddingStart)} · ${C.venue.name}`);

  // Events
  const PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  const CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
  const COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>';
  $('#cdCalBtn').innerHTML = `${CAL}Add to calendar`;
  const dayLabel = iso => `${fmt(iso, { weekday: 'long' })} · ${fmt(iso, { day: 'numeric', month: 'long', year: 'numeric' })}`;
  const dressRow = d => d && d.text ? `
        <div class="ev-dress">
          <p class="ev-dress-k">Dress code</p>
          <div class="ev-sw">${(d.colours || []).map(({ name: n, colour: c }) => `<span class="sw" style="--c:${esc(c)}"><i></i><em>${esc(n)}</em></span>`).join('')}</div>
          <p class="ev-dress-v">${esc(d.text)}</p>
        </div>` : '';
  // Each event opens on its own animated scene: the pheras around the fire, then the reception dance
  const SCENES = {
    phera: () => `
      <div class="scene sc-phera" data-scene="phera" role="img" aria-label="${esc(bride)} and ${esc(groom)} walking the seven pheras around the sacred fire">
        <img class="sn-bg" src="assets/scenes/mandap-bg.webp" alt="" loading="lazy" decoding="async">
        <div class="sn-sun" aria-hidden="true"></div>
        <div class="ph-couple" aria-hidden="true"><div class="ph-turn"><div class="ph-walk"></div></div></div>
        <div class="ph-havan" aria-hidden="true">
          <div class="ph-fireglow"></div>
          <img class="ph-base" src="assets/scenes/havan-base.webp" alt="" loading="lazy">
          <img class="ph-flame" src="assets/scenes/havan-flame.webp" alt="" loading="lazy">
          <img class="ph-flame f2" src="assets/scenes/havan-flame.webp" alt="" loading="lazy">
        </div>
        <canvas class="sn-fx" aria-hidden="true"></canvas>
        <div class="sn-cap">
          <p class="sn-eyebrow">${esc(C.pheras.eyebrow)}</p>
          <p class="sn-count"><span class="ph-n">1</span><em>of 7</em></p>
          <p class="sn-line ph-vow">${esc(C.pheras.vows[0])}</p>
          <div class="ph-dots" aria-hidden="true">${'<i></i>'.repeat(7)}</div>
        </div>
      </div>`,
    reception: () => `
      <div class="scene sc-recep" data-scene="reception" role="img" aria-label="${esc(bride)} and ${esc(groom)} dancing at their reception">
        <img class="sn-bg" src="assets/scenes/reception-bg.webp" alt="" loading="lazy" decoding="async">
        <div class="rc-chand c1" aria-hidden="true"></div><div class="rc-chand c2" aria-hidden="true"></div><div class="rc-chand c3" aria-hidden="true"></div>
        <div class="rc-spot" aria-hidden="true"></div>
        <div class="rc-couple" aria-hidden="true">${[1, 2, 3, 4].map(n => `<img class="rc-pose${n === 1 ? ' on' : ''}" src="assets/scenes/dance-${n}.webp" alt="" loading="lazy">`).join('')}</div>
        <canvas class="sn-fx" aria-hidden="true"></canvas>
        <div class="sn-cap">
          <p class="sn-eyebrow">${esc(C.reception.eyebrow)}</p>
          <p class="sn-line">${esc(C.reception.line)}</p>
        </div>
      </div>`
  };
  // the pheras scene and the dance scene each play once; any other celebration shows a painting or your own picture
  const ART = ['assets/art/mandap.webp', 'assets/art/reception.webp'], used = new Set();
  C.events = (C.events || []).filter(e => e && e.title && e.start);
  C.events.forEach((e, i) => {
    e.scene = SCENES[e.icon] && !used.has(e.icon) && !e.photo ? e.icon : ''; used.add(e.icon);
    e.art = e.photo || ART[i % 2]; e.id = 'event-' + (i + 1);
    e.time = [clock(e.start), e.end && clock(e.end)].filter(Boolean).join(' – ');
    e.end = e.end || new Date(+new Date(e.start) + 3 * 36e5).toISOString();
  });
  $('#timeline').insertAdjacentHTML('beforeend', C.events.map((ev, i) => `
    <article class="ev${ev.scene ? ' has-scene' : ''}" data-i="${i}">
      ${ev.scene && SCENES[ev.scene] ? SCENES[ev.scene]() : ''}
      <div class="ev-card">
        ${ev.scene ? '' : `<figure class="ev-art"><img src="${esc(ev.art)}" alt=""></figure>`}
        <p class="ev-date">${esc(dayLabel(ev.start))}</p>
        <h3 class="ev-title">${esc(ev.title)}</h3>
        <div class="ev-rule" aria-hidden="true"><span></span><i></i><span></span></div>
        <p class="ev-time">${esc(ev.time)}</p>
        ${ev.venue ? `<p class="ev-note">${esc(ev.venue)}</p>` : ''}
        ${ev.note ? `<p class="ev-note">${esc(ev.note)}</p>` : ''}
        ${dressRow(ev.dress)}
        <div class="ev-actions">
          <div class="cal"><button class="btn btn-light" type="button" data-cal="${i}" aria-expanded="false">${CAL}Add to calendar</button></div>
          ${ev.map || C.venue.map ? `<a class="btn btn-light" href="${esc(ev.map || C.venue.map)}" target="_blank" rel="noopener">${PIN}Directions</a>` : ''}
        </div>
      </div>
    </article>`).join(''));

  // Gallery: only real photos, each in the painted frame
  const photos = (C.photos || []).filter(p => p && p.src);
  $('#gallery').hidden = !photos.length;
  $('#galleryGrid').classList.toggle('few', photos.length < 3);
  $('#galleryGrid').innerHTML = photos.map((p, i) => `
    <figure class="framed g-item" style="--i:${i}" data-i="${i}" tabindex="0" role="button" aria-label="Open photo ${i + 1}">
      <div class="f-photo"><img src="${esc(p.src)}" alt="${esc(p.alt || '')}"></div>
      <img class="f-art" src="assets/art/frame.webp" alt="" aria-hidden="true">
    </figure>`).join('');

  // RSVP
  if (C.rsvp.by) { setText('rsvpBy', `Kindly reply by ${C.rsvp.by}`).hidden = false; }

  // Welcome at the end: siblings, each pair written letter by letter
  setText('weHindi', C.welcomeEnd.heading);
  setText('weTitle', C.welcomeEnd.title);
  $('#weSides').innerHTML = C.welcomeEnd.sides.filter(s => s.names).map(({ label: k, names: v }, i) => `
    <div class="we-side" style="--s:${i}">
      <p class="we-k rv">${esc(k)}</p>
      <p class="we-v split">${esc(v)}</p>
    </div>`).join('<div class="we-dot rv" aria-hidden="true"><div class="lotus lotus-sm" data-lotus></div></div>');
  $$('#weSides .lotus').forEach(buildLotus);

  // Footer
  setText('footWait', C.closing);
  setText('footSign', C.signoff);

  // Split text into letters
  $$('.split').forEach(el => {
    const t = el.textContent;
    el.setAttribute('aria-label', t);
    el.innerHTML = [...t].map((c, i) => c === ' ' ? '<span class="sp"> </span>' : `<span class="ch" aria-hidden="true" style="--i:${i}">${esc(c)}</span>`).join('');
  });

  let heroOn = false;
  function renderHero() {}

  /* =========================================================
     First page: marigold strings swing when the page scrolls
     ========================================================= */
  const strings = $$('#garlands .mg');
  const sw = { a: 0, v: 0, last: 0, run: false };
  function swingLoop() {
    // a damped spring: scrolling kicks it, it settles back
    sw.v += -0.06 * sw.a; sw.v *= 0.9; sw.a += sw.v;
    strings.forEach((s, i) => { s.style.transform = `rotate(${(sw.a * (i % 2 ? -1 : 1) * (0.8 + i * .12)).toFixed(2)}deg)`; });
    if (Math.abs(sw.a) > 0.02 || Math.abs(sw.v) > 0.02) requestAnimationFrame(swingLoop); else sw.run = false;
  }
  function kickStrings() {
    const y = scrollY, dy = y - sw.last; sw.last = y;
    if (y > innerHeight * 1.2) return;
    sw.v += clamp(dy * 0.03, -1.2, 1.2);
    if (!sw.run) { sw.run = true; requestAnimationFrame(swingLoop); }
  }

  /* =========================================================
     Scroll-driven art below the hero
     ========================================================= */
  const palace = $('#palace');
  const cdMandala = $('#cdMandala');
  const portrait = $('#archPhoto');
  const cdSec = $('#countdown');
  const progressIn = (el, a0 = 1, b0 = 0.2) => {
    const r = el.getBoundingClientRect();
    const a = innerHeight * a0, b = innerHeight * b0;
    return clamp((a - r.top) / (a - b));
  };
  const near = el => { const r = el.getBoundingClientRect(); return r.bottom > -200 && r.top < innerHeight + 200; };

  function renderRest() {
    if (near(portrait)) portrait.style.setProperty('--jp', easeOut(progressIn(portrait, 1, 0.35)).toFixed(3));
    if (near(cdSec)) cdMandala.style.transform = `translate(-50%, -50%) rotate(${(progressIn(cdSec, 1.2, -0.8) * 70).toFixed(1)}deg)`;
    if (palace && near(palace)) {
      const w = easeIO(progressIn(palace, 1.0, 0.35));
      palace.style.setProperty('--wipe', w.toFixed(3));
      if (w > .9) palace.classList.add('pinned');
    }
  }

  let ticking = false;
  addEventListener('scroll', () => {
    kickStrings();
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; renderHero(); renderRest(); });
  }, { passive: true });
  addEventListener('resize', () => { renderHero(); renderRest(); measureScroll(); });

  /* ---------- event scenes: avatars that move (pheras round the fire, the reception dance) ---------- */
  (() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fit = cv => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); return d; };

    // Pheras: the couple walks an ellipse round the havan; in front they face right and pass before the fire,
    // behind they face left, smaller, and the fire hides them. Seven rounds, each with its vow.
    const phera = sc => {
      const couple = $('.ph-couple', sc), turn = $('.ph-turn', sc), walk = $('.ph-walk', sc), havan = $('.ph-havan', sc);
      const nEl = $('.ph-n', sc), vowEl = $('.ph-vow', sc), dots = $$('.ph-dots i', sc), cv = $('.sn-fx', sc), g = cv.getContext('2d');
      const LAP = 9000, CX = 50, CY = 67, RX = 30, RY = 3.4;
      let dpr = fit(cv), round = -1, parts = [], last = 0;
      addEventListener('resize', () => { dpr = fit(cv); });
      const petal = () => ({ k: 'p', x: Math.random(), y: -.05 - Math.random() * .3, v: .00005 + Math.random() * .00006, s: 5 + Math.random() * 5, r: Math.random() * 6, w: Math.random() * 6, c: Math.random() < .6 ? '#e48aa0' : '#f6c9d2' });
      const ember = () => ({ k: 'e', x: .5 + (Math.random() - .5) * .07, y: .58, v: .00009 + Math.random() * .0001, s: 1 + Math.random() * 1.8, w: Math.random() * 6, life: 1 });
      for (let i = 0; i < 16; i++) { const q = petal(); q.y = Math.random(); parts.push(q); }
      const setRound = r => {
        const k = r % 8;                                       // 7 rounds, then a beat on the closing line
        sc.classList.toggle('done', k === 7);
        dots.forEach((d, i) => d.classList.toggle('on', i < Math.min(k + 1, 7)));
        vowEl.classList.add('swap');
        setTimeout(() => {
          nEl.textContent = k === 7 ? '7' : k + 1;
          vowEl.textContent = k === 7 ? C.pheras.done : C.pheras.vows[k];
          vowEl.classList.remove('swap');
        }, 450);
      };
      const frame = t => {
        const lapT = t / LAP, r = Math.floor(lapT);
        if (r !== round) { round = r; setRound(r); }
        // start each round at the front-left so the vow changes as they come round to the guests
        const th = (lapT % 1) * Math.PI * 2 + Math.PI * .25, sn = Math.sin(th), cs = Math.cos(th);
        const depth = (sn + 1) / 2;                            // 1 = nearest the guests
        const x = CX - RX * cs, y = CY + RY * sn;
        const scale = .74 + .26 * depth;
        couple.style.transform = `translate(${x}cqw, ${y}cqh) translate(-50%, -100%) scale(${scale})`;
        couple.style.zIndex = sn > 0 ? 4 : 2;
        couple.style.filter = `brightness(${.86 + .14 * depth})`;
        // turning round at the sides: squeeze through 0 and flip
        const face = Math.max(-1, Math.min(1, sn * 3.2));
        const step = Math.floor(t / 150) % 4, bob = Math.abs(Math.sin(t / 150 * Math.PI / 2)) * 1.4;
        turn.style.transform = `scaleX(${face < 0 ? Math.min(-.08, face) : Math.max(.08, face)}) translateY(${-bob}%)`;
        walk.style.backgroundPositionX = `${step * 100 / 3}%`;
        // particles: petals drifting down, embers rising from the fire
        if (t - last > 90 && parts.filter(q => q.k === 'e').length < 26) { parts.push(ember()); last = t; }
        const W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
        parts = parts.filter(q => {
          if (q.k === 'p') {
            q.y += q.v * 16; q.w += .02; q.x += Math.sin(q.w) * .0008; q.r += .02;
            if (q.y > 1.05) Object.assign(q, petal());
            g.save(); g.translate(q.x * W, q.y * H); g.rotate(q.r); g.scale(1, .55 + .45 * Math.sin(q.w * 1.3));
            g.fillStyle = q.c; g.globalAlpha = .8; g.beginPath(); g.ellipse(0, 0, q.s * dpr, q.s * dpr * .62, 0, 0, Math.PI * 2); g.fill(); g.restore();
            return true;
          }
          q.y -= q.v * 16; q.w += .08; q.x += Math.sin(q.w) * .0006; q.life -= .006;
          if (q.life <= 0) return false;
          g.globalAlpha = q.life; g.fillStyle = q.life > .5 ? '#ffe7a3' : '#ffb35c';
          g.shadowColor = '#ff9d3c'; g.shadowBlur = 8 * dpr;
          g.beginPath(); g.arc(q.x * W, q.y * H, q.s * dpr, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
          return true;
        });
        g.globalAlpha = 1;
      };
      return frame;
    };

    // Reception: the couple moves through four dance poses (hands held, sway, the twirl, the embrace),
    // each melting into the next with a shimmer of gold, under twinkling lights and slow-falling glitter
    const reception = sc => {
      const poses = $$('.rc-couple img', sc), couple = $('.rc-couple', sc), cv = $('.sn-fx', sc), g = cv.getContext('2d');
      const HOLD = 3400;
      let dpr = fit(cv), cur = -1, parts = [], lights = [];
      addEventListener('resize', () => { dpr = fit(cv); });
      // fairy-light glints along the strings near the top, glitter falling everywhere
      for (let i = 0; i < 46; i++) lights.push({ x: Math.random(), y: .02 + Math.random() * .3, p: Math.random() * 6, s: .6 + Math.random() * 1.4 });
      const glit = () => ({ x: Math.random(), y: -.02 - Math.random() * .2, v: .00004 + Math.random() * .00005, s: .8 + Math.random() * 1.6, w: Math.random() * 6, gold: Math.random() < .7 });
      for (let i = 0; i < 40; i++) { const q = glit(); q.y = Math.random(); parts.push(q); }
      const sparkle = () => { for (let i = 0; i < 28; i++) { const a = Math.random() * Math.PI * 2, sp = .0012 + Math.random() * .0028; parts.push({ burst: 1, x: .5, y: .5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .8 - .001, s: 1 + Math.random() * 2, life: 1 }); } };
      return t => {
        const k = Math.floor(t / HOLD) % 4;
        if (k !== cur) { if (cur >= 0) sparkle(); cur = k; poses.forEach((im, i) => im.classList.toggle('on', i === k)); }
        const sway = Math.sin(t / 900) * (k === 2 ? .6 : 1.3), breathe = 1 + Math.sin(t / 1400) * .008;
        couple.style.transform = `translateX(-50%) rotate(${sway}deg) scale(${breathe})`;
        const W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
        lights.forEach(l => {
          const a = .25 + .75 * Math.max(0, Math.sin(t / 700 * l.s + l.p));
          g.globalAlpha = a; g.fillStyle = '#fff2c9'; g.shadowColor = '#ffd27a'; g.shadowBlur = 6 * dpr;
          g.beginPath(); g.arc(l.x * W, l.y * H, 1.4 * dpr * l.s, 0, Math.PI * 2); g.fill();
        });
        g.shadowBlur = 0;
        parts = parts.filter(q => {
          if (q.burst) {
            q.x += q.vx * 16; q.y += q.vy * 16; q.vy += .00004; q.life -= .016;
            if (q.life <= 0) return false;
            g.globalAlpha = q.life; g.fillStyle = '#ffe2a0';
            g.save(); g.translate(q.x * W, q.y * H); g.rotate(Math.PI / 4); g.fillRect(-q.s * dpr, -q.s * dpr, q.s * 2 * dpr, q.s * 2 * dpr); g.restore();
            return true;
          }
          q.y += q.v * 16; q.w += .03; q.x += Math.sin(q.w) * .0004;
          if (q.y > 1.02) Object.assign(q, glit());
          g.globalAlpha = .5 + .5 * Math.abs(Math.sin(q.w * 2)); g.fillStyle = q.gold ? '#f3d38a' : '#fff';
          g.fillRect(q.x * W, q.y * H, q.s * dpr, q.s * dpr);
          return true;
        });
        g.globalAlpha = 1;
      };
    };

    $$('.scene').forEach(sc => {
      const step = (sc.dataset.scene === 'phera' ? phera : reception)(sc);
      let on = false, raf = 0, t0 = 0, acc = 0;
      const loop = now => { if (!on) return; step(acc + now - t0); raf = requestAnimationFrame(loop); };
      if (still) { requestAnimationFrame(() => step(1800)); return; }
      new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting && !on) { on = true; t0 = performance.now(); sc.classList.add('play'); raf = requestAnimationFrame(loop); }
        else if (!e.isIntersecting && on) { on = false; cancelAnimationFrame(raf); acc += performance.now() - t0; }
      }), { threshold: .15 }).observe(sc);
    });
  })();

  /* ---------- reveal on view ---------- */
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
  $$('.rv, .split, .ev, .g-item, .inv-card, .rsvp-card, .portrait-frame, .divider, .lotus[data-lotus], .foot-art').forEach(el => io.observe(el));

  /* ---------- pause looping animations while their section is off screen (saves battery) ---------- */
  const offIo = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off', !e.isIntersecting)), { rootMargin: '120px 0px' });
  $$('main > section, .foot').forEach(el => offIo.observe(el));

  /* =========================================================
     Save the date: pull the tassel (or tap it) to unroll the scroll
     ========================================================= */
  const scroll = $('#scroll'), scInner = $('#scInner'), scBottom = $('#scBottom');
  let PH = 0, u = 0, unrolled = false, anim = 0;
  function setU(v) { u = clamp(v); scroll.style.setProperty('--u', u.toFixed(4)); scroll.style.setProperty('--ph', PH + 'px'); }
  function measureScroll() { PH = scInner.offsetHeight; setU(u); }
  function animateTo(v, ms = 1400) {
    cancelAnimationFrame(anim);
    const from = u, t0 = performance.now();
    const go = now => {
      const k = clamp((now - t0) / ms);
      setU(from + (v - from) * easeIO(k));
      if (k < 1) anim = requestAnimationFrame(go);
      else if (v === 1) celebrate();
    };
    anim = requestAnimationFrame(go);
    setTimeout(() => { if (u !== v) { cancelAnimationFrame(anim); setU(v); if (v === 1) celebrate(); } }, ms + 400); // hidden-tab fallback
  }
  function unroll() { if (unrolled) return; unrolled = true; scroll.classList.add('opening'); animateTo(1); }
  function celebrate() {
    if (scroll.classList.contains('open')) return;
    scroll.classList.add('open');
    burst();
  }
  let drag = null;
  scBottom.addEventListener('pointerdown', e => {
    if (unrolled) return;
    drag = { y: e.clientY, u0: u, moved: false };
    try { scBottom.setPointerCapture(e.pointerId); } catch (_) {}
    scroll.classList.add('dragging');
  });
  scBottom.addEventListener('pointermove', e => {
    if (!drag) return;
    const dy = e.clientY - drag.y;
    if (Math.abs(dy) > 6) drag.moved = true;
    setU(drag.u0 + dy / Math.max(PH, 1));
  });
  const endDrag = () => {
    if (!drag) return;
    const moved = drag.moved; drag = null;
    scroll.classList.remove('dragging');
    if (!moved || u > 0.25) unroll(); else animateTo(0, 400);
  };
  scBottom.addEventListener('pointerup', endDrag);
  scBottom.addEventListener('pointercancel', endDrag);
  $('#tassel').addEventListener('click', unroll);
  // Not everyone will find the tassel: it unrolls by itself after a few seconds on screen.
  let autoT = 0;
  new IntersectionObserver(es => es.forEach(e => {
    clearTimeout(autoT);
    if (e.isIntersecting && !unrolled) autoT = setTimeout(unroll, 5000);
  }), { threshold: 0.5 }).observe(scroll);

  // petal and confetti burst over the scroll (runs ~1.8s, then stops)
  function burst(cv = $('#burst')) {
    const ctx = cv.getContext('2d');
    const dpr = Math.min(phone ? 1.5 : 2, devicePixelRatio || 1);
    const W = cv.width = cv.offsetWidth * dpr, H = cv.height = cv.offsetHeight * dpr;
    const cols = ['#e2b65a', '#c9a24f', '#f6c3cc', '#e48ea0', '#fff4f4', '#ad3f57'];
    const ps = Array.from({ length: phone ? 60 : 90 }, (_, i) => {
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, s = (6 + Math.random() * 9) * dpr;
      return { x: W / 2 + (Math.random() - .5) * W * .3, y: H * .45, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: (3 + Math.random() * 4) * dpr, c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - .5) * .4, petal: i % 3 === 0 };
    });
    const t0 = performance.now();
    const frame = now => {
      const t = (now - t0) / 1800;
      ctx.clearRect(0, 0, W, H);
      if (t >= 1) return;
      ctx.globalAlpha = 1 - t * t;
      ps.forEach(p => {
        p.vy += .35 * dpr; p.vx *= .985; p.vy *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c;
        if (p.petal) { ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.3, p.r * .7, 0, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(-p.r * .5, -p.r, p.r, p.r * 2);
        ctx.restore();
      });
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /* =========================================================
     Opening: loader, then the dove intro (round 6). Painted layers moved with the Web Animations API:
     garden at sunrise -> the dove flies to the palace -> temple gate -> Ganesh ji receives the invitation.
     About 13 s; "Skip" or reduced motion goes straight to the first page.
     ========================================================= */
  const opening = $('#opening');
  const audio = $('#music');
  const musicBtn = $('#musicBtn');
  if (C.music) audio.src = C.music;

  const ivDove = $('#ivDove'), ivFlash = $('#ivFlash'), ivBlur = $('#ivBlur'), ivSkip = $('#ivSkip'), ivGlow = $('#ivGlow');
  const ivS = [$('#ivS1'), $('#ivS2'), $('#ivS3')];
  const setBlur = i => { ivBlur.style.backgroundImage = `url("${ivS[i].querySelector('img').getAttribute('src')}")`; };
  setBlur(0);
  // before the tap the garden breathes slowly
  const ivIdle = ivS[0].animate([{ transform: 'scale(1)' }, { transform: 'scale(1.045)' }], { duration: 9000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });

  function fadeInMusic() {
    if (!C.music) return;
    audio.volume = 0;
    audio.play().then(() => {
      musicBtn.hidden = false; musicBtn.classList.add('playing'); musicBtn.setAttribute('aria-label', 'Pause music');
      let v = 0; const iv = setInterval(() => { v = Math.min(.8, v + .04); audio.volume = v; if (v >= .8) clearInterval(iv); }, 100);
    }).catch(() => { musicBtn.hidden = false; musicBtn.setAttribute('aria-label', 'Play music'); });
  }

  // a few rose petals drift across the stage while the intro plays
  const ivPetals = (() => {
    const cv = $('#ivPetals'), ctx = cv.getContext('2d');
    let on = false, ps = [], W = 0, H = 0;
    const cols = ['#f4c6cc', '#eeb3bb', '#fbe3e1', '#e9a7ae', '#fff4ec'];
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    const make = top => ({ x: Math.random() * W * 1.2 - W * .2, y: top ? -20 - Math.random() * H * .3 : Math.random() * H, r: 4 + Math.random() * 6, vx: .25 + Math.random() * .6, vy: .5 + Math.random() * .9, a: Math.random() * 6.3, va: (Math.random() - .5) * .05, c: cols[Math.random() * cols.length | 0], w: Math.random() * 6.3 });
    const frame = () => {
      if (!on) { ctx.clearRect(0, 0, W, H); return; }
      ctx.clearRect(0, 0, W, H);
      ps.forEach((p, i) => {
        p.w += .03; p.x += p.vx + Math.sin(p.w) * .4; p.y += p.vy; p.a += p.va;
        if (p.y > H + 20 || p.x > W + 20) ps[i] = make(true);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(1, .55 + .45 * Math.abs(Math.sin(p.w)));
        ctx.fillStyle = p.c; ctx.globalAlpha = .85;
        ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * .62, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      });
      requestAnimationFrame(frame);
    };
    return {
      start() { size(); ps = Array.from({ length: Math.round(W / 16) }, () => make(false)); on = true; requestAnimationFrame(frame); },
      stop() { on = false; }
    };
  })();

  // the dove flies along key points given in % of the painting: [left, top, scale, tilt]
  const fly = (pts, duration, easing = 'ease-in-out', fadeOut = true) => ivDove.animate(pts.map(([x, y, s, r], i) => ({
    left: x + '%', top: y + '%', transform: `scale(${s}) rotate(${r || 0}deg)`,
    opacity: fadeOut && i === pts.length - 1 ? 0 : 1, offset: i / (pts.length - 1)
  })), { duration, easing, fill: 'forwards' });
  // a flash of light that peaks halfway, where the scene changes
  const flash = (duration, hold) => ivFlash.animate(hold ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0 }, { opacity: 1, offset: .5 }, { opacity: 0 }],
    { duration, easing: 'ease-in-out', fill: hold ? 'forwards' : 'none' });
  const ivShow = i => { ivS.forEach((s, k) => s.classList.toggle('on', k === i)); setBlur(i); };

  let ivStarted = false, ivDone = false;
  const ivTimers = [];
  const at = (ms, fn) => ivTimers.push(setTimeout(fn, ms));

  function finish() {
    if (ivDone) return; ivDone = true;
    ivTimers.forEach(clearTimeout);
    ivSkip.hidden = true;
    document.body.classList.remove('locked');
    $('#first').classList.add('go');
    heroOn = true; renderHero(); renderRest();
    startPetals();
    opening.classList.add('zoom');
    setTimeout(() => { ivPetals.stop(); opening.classList.add('gone'); opening.getAnimations({ subtree: true }).forEach(a => a.cancel()); measureScroll(); }, 1000);
  }

  function playIntro() {
    if (ivStarted || !opening.classList.contains('ready')) return;
    ivStarted = true;
    fadeInMusic();
    window.scrollTo(0, 0);
    opening.classList.add('open');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { flash(500, true); setTimeout(finish, 450); return; }
    ivIdle.cancel();
    ivPetals.start();
    at(1500, () => { ivSkip.hidden = false; });

    // 1 · palace garden at sunrise: the dove carries the invitation towards the palace, the camera follows it in
    ivS[0].animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: .84, easing: 'cubic-bezier(.55, 0, .85, .4)' }, { transform: 'scale(3)' }],
      { duration: 5000, fill: 'forwards' });
    fly([[-30, 64, 1.2, -8], [10, 44, .95, -4], [30, 40, .62, 2], [46, 46, .3, 6]], 4200);
    at(4500, () => flash(900));

    // 2 · the temple gate: the dove comes past the camera and flies in through the gate
    at(4950, () => {
      ivShow(1);
      ivS[1].animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)', offset: .24, easing: 'linear' }, { transform: 'scale(1.08)', offset: .81, easing: 'cubic-bezier(.55, 0, .85, .4)' }, { transform: 'scale(3.2)' }],
        { duration: 4250, easing: 'ease-out', fill: 'forwards' });
    });
    at(5300, () => fly([[-20, 85, 1.5, -10], [18, 64, .95, -6], [40, 52, .5, 0], [50, 46, .2, 4]], 3100));
    at(8700, () => flash(900));

    // 3 · the sanctum: Ganesh ji holds the invitation, the dove flies off, the envelope glows, light fills the screen
    at(9150, () => {
      ivShow(2);
      ivDove.classList.add('bare');
      ivS[2].animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)', offset: .25, easing: 'linear' }, { transform: 'scale(1.05)', offset: .7, easing: 'cubic-bezier(.55, 0, .85, .4)' }, { transform: 'scale(2.6)' }],
        { duration: 4050, easing: 'ease-out', fill: 'forwards' });
    });
    at(9500, () => fly([[63, 44, .5, -6], [80, 26, .48, -14], [96, 12, .42, -18], [118, 2, .36, -20]], 2000, 'ease-in', false));
    at(10500, () => ivGlow.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.1)', offset: .5 }, { opacity: .8, transform: 'scale(1)' }],
      { duration: 1600, easing: 'ease-out', fill: 'forwards' }));
    at(12300, () => flash(900, true));
    at(13150, finish);
  }

  $('#dHint').addEventListener('click', playIntro);
  opening.addEventListener('click', e => { if (!e.target.closest('#ivSkip, #dHint')) playIntro(); });
  ivSkip.addEventListener('click', () => { flash(350, true); setTimeout(finish, 300); });

  musicBtn.addEventListener('click', () => {
    if (audio.paused) { audio.volume = .8; audio.play(); musicBtn.classList.add('playing'); musicBtn.setAttribute('aria-label', 'Pause music'); }
    else { audio.pause(); musicBtn.classList.remove('playing'); musicBtn.setAttribute('aria-label', 'Play music'); }
  });

  /* =========================================================
     Countdown
     ========================================================= */
  const target = new Date(C.weddingStart).getTime();
  const cd = { d: $('#cdD'), h: $('#cdH'), m: $('#cdM'), s: $('#cdS') };
  function tick() {
    const diff = Math.max(0, target - Date.now());
    const v = { d: Math.floor(diff / 864e5), h: Math.floor(diff / 36e5) % 24, m: Math.floor(diff / 6e4) % 60, s: Math.floor(diff / 1e3) % 60 };
    for (const k in v) {
      const txt = k === 'd' ? String(v[k]) : String(v[k]).padStart(2, '0');
      if (cd[k].textContent !== txt) {
        cd[k].textContent = txt;
        cd[k].classList.remove('tick'); void cd[k].offsetWidth; cd[k].classList.add('tick');
      }
    }
  }
  tick(); setInterval(tick, 1000);

  /* =========================================================
     Calendar
     ========================================================= */
  const stamp = iso => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const where = `${[C.venue.name, C.venue.town].filter(Boolean).join(', ')}`;
  const gcal = ev => 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
    `&text=${encodeURIComponent(`${ev.title} · ${bride} & ${groom}`)}` +
    `&dates=${stamp(ev.start)}/${stamp(ev.end)}` +
    `&details=${encodeURIComponent(`The wedding of ${bride} & ${groom}`)}` +
    `&location=${encodeURIComponent(where)}`;
  function ics(ev) {
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Wedding Invite Co//EN', 'BEGIN:VEVENT',
      `UID:${ev.id}-${stamp(ev.start)}@theweddinginviteco.xyz`, `DTSTAMP:${stamp(new Date().toISOString())}`,
      `DTSTART:${stamp(ev.start)}`, `DTEND:${stamp(ev.end)}`,
      `SUMMARY:${ev.title} · ${bride} & ${groom}`, `LOCATION:${where.replace(/,/g, '\\,')}`,
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
    a.download = `${ev.id}.ics`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  let openMenu = null;
  const closeMenu = () => { if (openMenu) { openMenu.remove(); openMenu = null; $$('[data-cal]').forEach(b => b.setAttribute('aria-expanded', 'false')); } };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cal]');
    if (!b) { if (!e.target.closest('.cal-menu')) closeMenu(); return; }
    const was = b.getAttribute('aria-expanded') === 'true';
    closeMenu();
    if (was) return;
    const ev = C.events[+b.dataset.cal];
    const menu = document.createElement('div');
    menu.className = 'cal-menu';
    menu.innerHTML = `<a href="${esc(gcal(ev))}" target="_blank" rel="noopener">Google Calendar</a><button type="button">Apple / Outlook (.ics)</button>`;
    $('button', menu).addEventListener('click', () => { ics(ev); closeMenu(); });
    b.parentNode.appendChild(menu);
    b.setAttribute('aria-expanded', 'true');
    openMenu = menu;
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  /* =========================================================
     Lightbox
     ========================================================= */
  const real = photos.map((p, i) => ({ ...p, i }));
  const lb = $('#lightbox'), lbImg = $('#lbImg');
  let cur = 0;
  const show = k => { cur = (k + real.length) % real.length; lbImg.src = real[cur].src; lbImg.alt = real[cur].alt || ''; setText('lbCount', `${cur + 1} / ${real.length}`); };
  const openLb = i => { show(real.findIndex(p => p.i === i)); lb.hidden = false; document.body.style.overflow = 'hidden'; $('#lbClose').focus(); };
  const closeLb = () => { lb.hidden = true; document.body.style.overflow = ''; };
  $('#galleryGrid').addEventListener('click', e => { const g = e.target.closest('.g-item'); if (g) openLb(+g.dataset.i); });
  $('#galleryGrid').addEventListener('keydown', e => { const g = e.target.closest('.g-item'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openLb(+g.dataset.i); } });
  $('#lbClose').onclick = closeLb;
  $('#lbPrev').onclick = () => show(cur - 1);
  $('#lbNext').onclick = () => show(cur + 1);
  lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'ArrowRight') show(cur + 1);
  });
  let sx = 0;
  lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); });

  /* =========================================================
     RSVP
     ========================================================= */
  const form = $('#rsvpForm'), thanks = $('#thanks'), err = $('#rErr'), submit = $('#rSubmit');
  const nameIn = $('#rName'), msgIn = $('#rMsg'), gOut = $('#gCount'), gField = $('#guestsField');
  const KEY = `reply-${bride}-${groom}`;
  let guests = 1;
  const setGuests = n => { guests = clamp(n, 1, 12); gOut.textContent = guests; };
  $('#gMinus').onclick = () => setGuests(guests - 1);
  $('#gPlus').onclick = () => setGuests(guests + 1);
  form.addEventListener('change', e => { if (e.target.name === 'attending') gField.hidden = e.target.value !== 'yes'; });
  const showErr = m => { err.textContent = m; err.hidden = !m; };
  nameIn.addEventListener('input', () => showErr(''));

  function done(reply) {
    const firstName = reply.name.split(/[\s&,]+/)[0];
    setText('thanksTitle', reply.attending === 'yes' ? 'Thank you' : 'We will miss you');
    setText('thanksMsg', reply.attending === 'yes'
        ? `We can't wait to celebrate with you, ${firstName}.`
        : `Thank you for letting us know, ${firstName}. You'll be in our hearts on the day.`);
    form.hidden = true; thanks.hidden = false;
    const st = $('.stamp', thanks);
    st.style.animation = 'none'; void st.offsetWidth; st.style.animation = '';
    if (C.rsvp.endpoint) try { localStorage.setItem(KEY, JSON.stringify(reply)); } catch (e) {}
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const reply = {
      name: nameIn.value.trim(),
      attending: form.attending.value,
      guests: form.attending.value === 'yes' ? guests : 0,
      message: msgIn.value.trim()
    };
    if (!reply.name) { showErr('Please tell us your name.'); nameIn.focus(); return; }
    if (!C.rsvp.endpoint) { done(reply); return; }
    submit.disabled = true; submit.textContent = 'Sending…';
    fetch(C.rsvp.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(reply) })
      .then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) throw new Error(j.error || ''); done(reply); })
      .catch(x => showErr((x.message && !/fetch/i.test(x.message) && x.message) || 'Your reply did not send. Check your connection and try again.'))
      .finally(() => { submit.disabled = false; submit.textContent = 'Send my reply'; });
  });

  $('#editReply').addEventListener('click', () => { thanks.hidden = true; form.hidden = false; nameIn.focus(); });

  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && saved.name) {
      nameIn.value = saved.name; msgIn.value = saved.message || '';
      form.querySelector(`[name=attending][value=${saved.attending === 'no' ? 'no' : 'yes'}]`).checked = true;
      gField.hidden = saved.attending === 'no';
      setGuests(saved.guests || 1);
    }
  } catch (e) {}

  /* =========================================================
     Falling rose petals and pearls
     ========================================================= */
  function startPetals() {
    const cv = $('#petals'), ctx = cv.getContext('2d');
    const dpr = Math.min(phone ? 1.5 : 2, devicePixelRatio || 1);
    let W, H;
    const fit = () => { W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; };
    fit(); addEventListener('resize', fit);
    const N = phone ? 10 : 18;
    const ps = Array.from({ length: N }, (_, i) => ({
      x: Math.random() * W, y: -Math.random() * H * 1.2,
      r: (6 + Math.random() * 6) * dpr, vy: (0.3 + Math.random() * 0.45) * dpr,
      sw: Math.random() * Math.PI * 2, ss: 0.007 + Math.random() * 0.01,
      a: Math.random() * Math.PI, va: (Math.random() - 0.5) * 0.025,
      pearl: i % 4 === 3
    }));
    const frame = () => {
      if (!document.hidden) {
        ctx.clearRect(0, 0, W, H);
        ps.forEach(p => {
          p.y += p.vy; p.sw += p.ss; p.a += p.va;
          const x = p.x + Math.sin(p.sw) * 28 * dpr;
          if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
          ctx.save(); ctx.translate(x, p.y);
          if (p.pearl) {
            const rr = p.r * 0.32;
            const g = ctx.createRadialGradient(-rr * .3, -rr * .3, 0, 0, 0, rr);
            g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#efe9df'); g.addColorStop(1, '#c9bfb1');
            ctx.fillStyle = g; ctx.globalAlpha = 0.9;
            ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.rotate(p.a); ctx.scale(0.55 + 0.45 * Math.abs(Math.sin(p.sw * 2)), 1);
            const g = ctx.createLinearGradient(0, p.r, 0, -p.r);
            g.addColorStop(0, '#fff4f4'); g.addColorStop(.55, '#f6c3cc'); g.addColorStop(1, '#e48ea0');
            ctx.fillStyle = g; ctx.globalAlpha = 0.8;
            ctx.beginPath(); ctx.moveTo(0, p.r);
            ctx.bezierCurveTo(p.r * .55, p.r * .5, p.r * .45, -p.r * .6, 0, -p.r);
            ctx.bezierCurveTo(-p.r * .45, -p.r * .6, -p.r * .55, p.r * .5, 0, p.r);
            ctx.fill();
          }
          ctx.restore();
        });
      }
      requestAnimationFrame(frame);
    };
    frame();
  }

  /* =========================================================
     Go: load every image, the fonts and the song behind the loader, then show the dove intro
     ========================================================= */
  const ldBar = $('#ldBar'), ldPct = $('#ldPct');
  const urls = new Set($$('img[src]').map(i => i.src));
  ['assets/art/paper.webp', 'assets/art/panel-sage.webp', 'assets/art/panel-rose.webp',
    'assets/art/panel-sage-arch.png', 'assets/art/panel-rose-arch.png', 'assets/art/arch-card-arch.png', C.portrait.photo || 'assets/art/paper.webp',
   'assets/intro/dove-env-strip.webp', 'assets/intro/dove-strip.webp']
    .forEach(u => urls.add(new URL(u, document.baseURI).href));
  const jobs = [];
  urls.forEach(u => jobs.push(new Promise(r => { const im = new Image(); im.onload = im.onerror = () => r(); im.src = u; })));
  if (document.fonts && document.fonts.load) {
    ['16px "Marcellus"', '700 96px "Tangerine"', '400 48px "Tangerine"', '300 16px "Jost"', '400 18px "EB Garamond"']
      .forEach(f => jobs.push(document.fonts.load(f).catch(() => {})));
  }
  if (C.music) {
    // phones may refuse to buffer audio before a tap, so the song gets a short wait at most
    jobs.push(new Promise(r => {
      audio.addEventListener('canplaythrough', () => r(), { once: true });
      audio.addEventListener('error', () => r(), { once: true });
      setTimeout(r, 6000);
      audio.load();
    }));
  }
  let doneN = 0;
  const total = jobs.length;
  const progress = () => {
    const p = Math.round(100 * doneN / total);
    ldBar.style.strokeDashoffset = 100 - p;
    ldPct.textContent = p + '%';
  };
  jobs.forEach(j => j.then(() => { doneN++; progress(); }));
  let shown = false;
  const showBook = () => {
    if (shown) return; shown = true;
    doneN = total; progress();
    setTimeout(() => { opening.classList.add('ready'); measureScroll(); renderRest(); }, 350);
  };
  Promise.all(jobs).then(showBook);
  setTimeout(showBook, 15000); // never keep a guest waiting on a slow connection
})();
