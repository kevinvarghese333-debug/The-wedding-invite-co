/* Vihaan & Ananya: a boat to the lake palace.
   The opening is a pure function of scroll: the wedding boat sails across the lake to the palace ghat
   while the sun sets, the sky turns to night and the palace lights come on from the centre outwards.
   Scrolling back up sails it home again. Everything else on the page moves with the scroll too. */
(() => {
  'use strict';
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const C = window.INVITE, L = window.LAYOUT;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = root.classList.contains('reduced');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  scrollTo(0, 0);

  /* ---------- words ---------- */

  for (const [k, v] of Object.entries(C.colours)) root.style.setProperty('--' + k, v);
  const alias = { b: 'blessing', p: 'partner', count: 'countdown' };
  const pick = path => {
    if (path === 'one' || path === 'oneFull') return C.couple.one.first;
    if (path === 'two' || path === 'twoFull') return C.couple.two.first;
    if (path === 'joiner') return C.couple.joiner;
    return path.split('.').reduce((o, k) => o?.[alias[k] || k], C);
  };
  $$('[data-t]').forEach(el => { el.textContent = pick(el.dataset.t); });
  // letters in their own boxes, so each can arrive on its own
  $$('[data-split]').forEach(el => {
    const text = pick(el.dataset.split);
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = text.split(' ').map(w => `<span class="w">${[...w].map(c => `<span class="ch">${c}</span>`).join('')}</span>`).join(' ');
  });
  $('#names').setAttribute('aria-label', `${C.couple.one.first} ${C.couple.joiner} ${C.couple.two.first}`);
  $$('.bigname').forEach(el => el.setAttribute('aria-label', el.textContent));
  document.title = `${C.couple.one.first} & ${C.couple.two.first}`;

  const fmt = (iso, o) => new Intl.DateTimeFormat('en-GB', { timeZone: C.wedding.timezone, ...o }).format(new Date(iso));
  // under the names once the boat docks: the weekday, the date and the town
  $('#dateline').replaceChildren(...[fmt(C.wedding.start, { weekday: 'long' }), fmt(C.wedding.start, { day: 'numeric', month: 'long', year: 'numeric' }), C.town]
    .filter(Boolean).map(l => Object.assign(document.createElement('span'), { textContent: l })));
  const time = iso => fmt(iso, { hour: 'numeric', minute: '2-digit', hour12: true }).replace(':00', '').toUpperCase();
  const orn = '<svg class="card__orn" viewBox="0 0 90 14" aria-hidden="true"><path pathLength="1" d="M2 7H34M56 7H88M38 7C40 1 47 1 45 7C43 13 50 13 52 7"/></svg>';
  const pin = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.3 7-11.5A7 7 0 0 0 5 9.5C5 14.7 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.4"/></svg>';
  $('#cards').innerHTML = C.events.map(e => `
    <li class="card">
      <img class="card__spray card__spray--tl" src="assets/corner.webp" alt="" loading="lazy">
      <img class="card__spray card__spray--br" src="assets/corner.webp" alt="" loading="lazy">
      <span class="card__icon"><img src="assets/icon-${e.icon}.webp" alt="" loading="lazy"></span>
      <h3>${e.name}</h3>
      <p class="card__day">${fmt(e.start, { weekday: 'long' })}</p>
      <p class="card__date"><time datetime="${e.start}">${fmt(e.start, { day: 'numeric', month: 'long', year: 'numeric' })}</time></p>
      ${orn}
      <p class="card__time">${time(e.start)} onwards</p>
      <p class="card__venue">${[e.venue, e.place].filter(Boolean).join(', ')}</p>
      ${e.dress ? `<p class="card__dress">Dress code: ${e.dress}</p>` : ''}
      ${e.map ? `<a class="card__route" href="${e.map}" target="_blank" rel="noopener">${pin}See the route</a>` : ''}
    </li>`).join('');

  $('#knowList').innerHTML = C.know.items.map(i => `
    <li data-rise><svg aria-hidden="true"><use href="#i-${i.icon}"/></svg><h3>${i.title}</h3><p>${i.text}</p></li>`).join('');

  // personal link: ?to=The Sharma Family
  const guest = (new URLSearchParams(location.search).get('to') || '').trim().slice(0, 40);
  if (guest) { const t = $('#guestTo'); t.textContent = `Dear ${guest},`; t.hidden = false; }
  const wa = C.rsvp.message.replace('{guest}', guest ? `This is ${guest},` : '').replace('{one}', C.couple.one.first).replace('{two}', C.couple.two.first).replace(/\s+/g, ' ').trim();
  const waLink = `https://wa.me/${C.rsvp.whatsapp}?text=${encodeURIComponent(wa)}`;
  $('#venueBtn').hidden = !C.venue.map; if (C.venue.map) $('#venueBtn').href = C.venue.map;
  $('#rsvpRing').href = waLink; $('#rsvpBtn').href = waLink;
  // sections with nothing in them stay off the page
  $('#follow').hidden = !C.follow.instagram; $('#followRing').href = C.follow.instagram || '#';
  $('#gallery').hidden = !C.gallery.photos.length; $('#know').hidden = !C.know.items.length;

  /* ---------- countdown ---------- */

  const clock = $('#clock'), target = new Date(C.wedding.start).getTime();
  clock.innerHTML = ['days', 'hours', 'mins', 'secs'].map(l => `<span><b>00</b><small>${l}</small></span>`).join('');
  const digits = $$('b', clock);
  const tick = () => {
    const left = target - Date.now();
    if (left <= 0) { $('.count__title').textContent = C.countdown.done; clock.hidden = true; return; }
    const s = Math.floor(left / 1000);
    [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((v, i) => { digits[i].textContent = String(v).padStart(2, '0'); });
  };
  tick(); setInterval(tick, 1000);

  /* ---------- music, only if a file is named in config ---------- */

  if (C.music) {
    const b = $('#music'), a = new Audio(C.music); a.loop = true; a.preload = 'auto'; b.hidden = false;
    let fade;
    const set = on => { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Pause music' : 'Play music'); };
    // ease the volume up so the song never starts with a jolt
    const play = () => { a.volume = 0; return a.play().then(() => { set(true); clearInterval(fade); fade = setInterval(() => { a.volume = Math.min(1, a.volume + .05); if (a.volume >= 1) clearInterval(fade); }, 80); }).catch(() => {}); };
    b.addEventListener('click', () => { a.paused ? play() : (a.pause(), set(false)); });
    // start with the guest's first touch or key anywhere else on the page, as browsers allow
    const first = e => {
      if (e.target.closest?.('#music')) return;
      if (a.paused) play();
      removeEventListener('pointerdown', first); removeEventListener('keydown', first);
    };
    addEventListener('pointerdown', first); addEventListener('keydown', first);
  }

  /* ---------- the lake ---------- */

  const pinEl = $('#lakePin'), stage = $('#stage');
  const skySun = $('#skySun'), skyNight = $('#skyNight'), stars = $('#stars'), birds = $('#birds');
  const palace = $('#palace'), pDay = $('.palace__day'), pNight = $('.palace__night'), pLights = $('.palace__lights');
  const boat = $('#boat'), boatImg = $('#boat img'), lotusL = $('#lotusL'), lotusR = $('#lotusR');
  const words = $('#words'), dateline = $('#dateline'), dates = $$('span', dateline), cue = $('#cue');
  const water = $('#water'), wx = water.getContext('2d');
  const HZ = { sun: .5612, night: .5449 };          // horizon rows measured in the two sky paintings
  const SKY_AR = L['sky-sunset'].h / L['sky-sunset'].w;
  const P_AR = L.palace.h / L.palace.w, P_BASE = L.palace.base;
  const B_AR = L.boat.size[1] / L.boat.size[0], B_KEEL = L.boat.keel;

  // a few birds cross the sunset sky
  for (let i = 0; i < 5; i++) {
    const b = document.createElement('div'); b.className = 'bird';
    b.innerHTML = '<svg viewBox="0 0 34 16"><path class="wing" d="M17 9 C13 3 7 2 2 5"/><path class="wing wing--r" d="M17 9 C21 3 27 2 32 5"/></svg>';
    birds.appendChild(b);
  }
  // stars for the night sky
  for (let i = 0; i < 46; i++) {
    const s = document.createElement('i');
    Object.assign(s.style, { left: (Math.random() * 100).toFixed(1) + '%', top: (Math.random() * 92).toFixed(1) + '%', animationDelay: (-Math.random() * 3).toFixed(2) + 's', transform: `scale(${(.5 + Math.random() * .8).toFixed(2)})` });
    stars.appendChild(s);
  }

  const G = {};   // geometry of the lake, in pin pixels
  let lakeP = 0;
  function layoutLake() {
    const W = pinEl.clientWidth, H = pinEl.clientHeight, tall = W < H * .9;
    // sky: cover the screen, horizon near 60% of the height
    const s = Math.max(W / 864, H / (864 * SKY_AR)), sh = 864 * SKY_AR * s;
    const want = H * (tall ? .6 : .63);
    const top = clamp(want - HZ.sun * sh, H - sh, 0), hy = top + HZ.sun * sh;
    Object.assign(skySun.style, { width: 864 * s + 'px', left: (W - 864 * s) / 2 + 'px', top: top + 'px' });
    // the night painting's horizon is a touch higher: scale it up a little and line them up
    const s2 = s * 1.05, sh2 = 864 * SKY_AR * s2, top2 = hy - HZ.night * sh2;
    Object.assign(skyNight.style, { width: 864 * s2 + 'px', left: (W - 864 * s2) / 2 + 'px', top: top2 + 'px' });
    // palace sits on the horizon, whole
    const pw = tall ? W * .96 : Math.min(W * .62, H * 1.25), ph = pw * P_AR;
    Object.assign(palace.style, { width: pw + 'px', height: ph + 'px', left: (W - pw) / 2 + 'px', top: hy - ph * P_BASE + 'px' });
    // water canvas from the horizon down
    const d = Math.min(devicePixelRatio || 1, 1.5);
    water.width = Math.round(W * d); water.height = Math.round((H - hy + 4) * d);
    Object.assign(water.style, { top: hy - 2 + 'px', height: H - hy + 4 + 'px' });
    wx.setTransform(d, 0, 0, d, 0, 0);
    // boat: big in the foreground, sails to the ghat
    const bw0 = tall ? W * .9 : Math.min(W * .46, H * .95);
    boat.style.width = bw0 + 'px';
    const lw = tall ? W * .5 : Math.min(W * .28, H * .5);
    lotusL.style.width = lotusR.style.width = lw + 'px';
    // names in the sky above the palace; the date lines on the water at the end
    words.style.top = Math.max(16, H * (tall ? .065 : .07)) + 'px';
    const wordsRoom = hy - ph * P_BASE - 10;
    const nh = words.offsetHeight + parseFloat(words.style.top);
    words.style.setProperty('--fit', nh > wordsRoom ? (wordsRoom / nh).toFixed(3) : 1);
    dateline.style.top = hy + (H - hy) * (tall ? .3 : .26) + 'px';
    Object.assign(G, { W, H, tall, hy, pw, ph, bw0, cx0: Math.max(bw0 / 2 + 6, W * (tall ? .45 : .34)), keel0: H * (tall ? .855 : .88), d });
    // birds fly across the upper sky
    $$('.bird', birds).forEach((b, i) => {
      const y = H * (.12 + i * .07);
      b.style.setProperty('--x0', W + 60 + 'px'); b.style.setProperty('--x1', -80 + 'px');
      b.style.setProperty('--y0', y + 'px'); b.style.setProperty('--y1', y - H * .06 + 'px');
      b.style.setProperty('--s', (.6 + (i % 3) * .2).toFixed(2));
      b.style.animationDuration = 16 + i * 3.3 + 's'; b.style.animationDelay = -i * 5.1 + 's';
    });
    drawLake(lakeP);
  }

  // where the boat is for a given sail amount (0 at the start, 1 docked at the ghat)
  function boatAt(t) {
    const bw1 = G.pw * .16, bw = G.bw0 * Math.pow(bw1 / G.bw0, t), f = (bw - bw1) / (G.bw0 - bw1);
    const keel1 = G.hy + 3, cx = mix(G.W / 2, G.cx0, f), keel = mix(keel1, G.keel0, f);
    return { bw, cx, keel, k: bw / G.bw0 };
  }

  const S = { night: 0, pNight: 0, lights: 0, boat: boatAt(0) };
  function drawLake(p) {
    lakeP = p;
    if (!G.W) return;
    const sail = ease(smooth(.02, .8, p));
    const b = S.boat = boatAt(sail);
    const bh = b.bw * B_AR;
    boat.style.transform = `translate(${b.cx - b.bw / 2}px, ${b.keel - bh * B_KEEL}px) scale(${b.k})`;
    S.night = smooth(.3, .72, p); S.pNight = smooth(.34, .76, p);
    S.lights = smooth(.5, .62, p); S.lr = smooth(.52, .88, p);
    skyNight.style.opacity = S.night.toFixed(3);
    pNight.style.opacity = S.pNight.toFixed(3);
    pLights.style.opacity = S.lights.toFixed(3);
    pLights.style.setProperty('--r', (S.lr * 120).toFixed(1) + '%');
    stars.style.opacity = smooth(.55, .85, p).toFixed(3);
    birds.style.opacity = (1 - smooth(.25, .5, p)).toFixed(3);
    // a slow push in towards the palace
    const cam = 1 + .07 * smooth(.15, .9, p);
    stage.style.transformOrigin = `50% ${G.hy}px`;
    stage.style.transform = `scale(${cam})`;
    // lotuses slide past the camera
    const lp = smooth(0, .32, p);
    lotusL.style.transform = `translate(${-40 * lp}%, ${26 * lp}%) scale(${1 + .3 * lp})`;
    lotusR.style.transform = `translate(${40 * lp}%, ${26 * lp}%) scale(${1 + .3 * lp})`;
    // names drift up a little and settle; the date writes itself on the water once the boat docks
    const wp = smooth(0, .7, p), fit = parseFloat(words.style.getPropertyValue('--fit')) || 1;
    words.style.transform = `translateY(${-G.H * .02 * wp}px) scale(${fit * (1 - .06 * wp)})`;
    dates.forEach((el, i) => {
      const t = smooth(.78 + i * .045, .86 + i * .045, p);
      el.style.opacity = t.toFixed(3);
      el.style.transform = `translateY(${(1 - t) * 18}px)`;
      el.style.letterSpacing = i === 1 ? '' : `${.22 + (1 - t) * .3}em`;
    });
    cue.style.opacity = (1 - smooth(0, .05, p)).toFixed(3);
    root.style.setProperty('--lake-dark', S.night.toFixed(3));
  }

  // the water: palace reflection, the boat's reflection and wake, floating diyas at night
  const wake = []; let lastRing = 0;
  const diyas = Array.from({ length: 11 }, (_, i) => ({ fx: .06 + ((i * .6180339) % 1) * .88, fy: .08 + ((i * .37 + .11) % 1) * .62, ph: i * 1.7, sp: .2 + (i % 4) * .08 }));
  function drawWater(t) {
    const { W, H, hy, pw, ph } = G, wh = H - hy + 4;
    wx.clearRect(0, 0, W, wh);
    // palace reflection, strip by strip with a gentle ripple
    const px = (W - pw) / 2, rh = Math.min(ph * P_BASE * .92, wh);
    const layers = [[pDay, 1 - S.pNight], [pNight, S.pNight], [pLights, S.lights * S.lr]];
    for (const [img, w] of layers) {
      if (w < .01 || !img.naturalWidth) continue;
      const iw = img.naturalWidth, ih = img.naturalHeight, base = ih * P_BASE, step = 2;
      for (let y = 0; y < rh; y += step) {
        const f = y / rh, sy = base - f * base / .92;
        if (sy < 0) break;
        const amp = 1 + 5 * f, dx = Math.sin(y * .16 + t * 2.1) * amp + Math.sin(y * .05 - t * 1.3) * amp * .6;
        wx.globalAlpha = w * .5 * (1 - f * .75);
        wx.drawImage(img, 0, sy, iw, Math.max(1, step * base / .92 / rh), px + dx, y + 2, pw, step + .6);
      }
    }
    // the boat's reflection under its keel
    const b = S.boat, bimg = boatImg;
    if (bimg.naturalWidth) {
      const iw = bimg.naturalWidth, ih = bimg.naturalHeight, kh = ih * B_KEEL, bh = b.bw * B_AR * B_KEEL, rh2 = bh * .7, ky = b.keel - hy + 2;
      for (let y = 0; y < rh2; y += 2) {
        const f = y / rh2, sy = kh - f * kh / .7;
        if (sy < 0 || ky + y > wh) break;
        const dx = Math.sin(y * .22 + t * 3) * (1 + 3 * f) * b.k;
        wx.globalAlpha = .32 * (1 - f);
        wx.drawImage(bimg, 0, sy, iw, Math.max(1, 2 * kh / .7 / rh2), b.cx - b.bw / 2 + dx, ky + y, b.bw, 2.6);
      }
    }
    // wake: rings spread from the stern while the boat is moving
    const moving = Math.abs(lakeP - (drawWater.lastP ?? lakeP)) > .0004 || lakeP < .8;
    drawWater.lastP = lakeP;
    if (t - lastRing > .32 && moving && lakeP < .82) { wake.push({ x: b.cx - b.bw * .3, y: b.keel - hy, k: b.k, born: t }); lastRing = t; }
    wx.lineWidth = 1.4;
    for (let i = wake.length - 1; i >= 0; i--) {
      const r = wake[i], age = (t - r.born) / 2.6;
      if (age > 1) { wake.splice(i, 1); continue; }
      const rx = (40 + age * 260) * r.k * (G.tall ? .8 : 1), ry = rx * .14;
      wx.globalAlpha = .38 * (1 - age);
      wx.strokeStyle = S.night > .5 ? 'rgba(255,225,170,1)' : 'rgba(255,248,235,1)';
      wx.beginPath(); wx.ellipse(r.x - age * 30 * r.k, r.y + 2, rx, ry, 0, 0, Math.PI * 2); wx.stroke();
    }
    // diyas float out as night falls
    const dn = smooth(.55, .8, lakeP);
    if (dn > .01) {
      for (const d of diyas) {
        const depth = d.fy, s = .35 + depth * 1.1, x = (d.fx * W + Math.sin(t * d.sp + d.ph) * 14 * s), y = 6 + depth * (wh - 20);
        const fl = .82 + .18 * Math.sin(t * 7 + d.ph * 3);
        wx.globalAlpha = dn * fl;
        const g = wx.createRadialGradient(x, y - 3 * s, 0, x, y - 3 * s, 26 * s);
        g.addColorStop(0, 'rgba(255,214,130,.9)'); g.addColorStop(.35, 'rgba(255,170,80,.28)'); g.addColorStop(1, 'rgba(255,150,60,0)');
        wx.fillStyle = g; wx.beginPath(); wx.arc(x, y - 3 * s, 26 * s, 0, Math.PI * 2); wx.fill();
        // reflection streak
        wx.globalAlpha = dn * .35 * fl; wx.fillStyle = 'rgba(255,200,110,1)';
        wx.beginPath(); wx.ellipse(x, y + 10 * s, 2.2 * s, 12 * s, 0, 0, Math.PI * 2); wx.fill();
        // the clay lamp and flame
        wx.globalAlpha = dn;
        wx.fillStyle = '#7b4321'; wx.beginPath(); wx.ellipse(x, y, 7 * s, 3 * s, 0, 0, Math.PI); wx.fill();
        wx.fillStyle = '#ffe3a0'; wx.beginPath(); wx.ellipse(x, y - 4 * s, 1.6 * s, 3.4 * s * fl, 0, 0, Math.PI * 2); wx.fill();
      }
    }
    wx.globalAlpha = 1;
  }

  /* ---------- the opening, before any scroll ---------- */

  function intro() {
    if (reduce) return;
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from(skySun, { opacity: 0, duration: 1.6, ease: 'power1.out' }, 0)
      .from(palace.children, { yPercent: 10, opacity: 0, duration: 1.8, stagger: 0 }, .25)
      .from(boatImg, { xPercent: -55, opacity: 0, duration: 2.2, ease: 'power2.out' }, .5)
      .from([lotusL.firstElementChild, lotusR.firstElementChild], { yPercent: 45, opacity: 0, duration: 1.6 }, .4)
      .from('.words__kicker, .words__to', { y: 14, opacity: 0, duration: 1 }, .7)
      .from($$('#names .ch'), { yPercent: 75, rotate: i => (i % 2 ? 1 : -1) * 18, opacity: 0, duration: 1.2, stagger: .065 }, .9)
      .from(cue, { opacity: 0, y: 10, duration: .8 }, 2.2);
    // if animation frames never come (a hidden tab), do not leave the names invisible
    setTimeout(() => { if (tl.progress() < .5) tl.progress(1); }, 4500);
  }

  /* ---------- the toran: each strand sways on its own, kicked by the scroll ---------- */

  const toran = $('#toran'), T = L.toran, strands = [];
  function layoutToran() {
    const W = toran.parentElement.clientWidth, tw = Math.min(W, 1000), th = tw * T.size[1] / T.size[0], left = (W - tw) / 2;
    toran.style.height = th + 'px';
    if (!strands.length) for (let i = 0; i < T.cuts.length - 1; i++) { const el = document.createElement('i'); toran.appendChild(el); strands.push({ el, a: 0, v: 0, ph: i * .7 }); }
    strands.forEach((s, i) => {
      const c0 = T.cuts[i], c1 = T.cuts[i + 1];
      Object.assign(s.el.style, { left: left + c0 * tw + 'px', width: (c1 - c0) * tw + 1 + 'px', height: th + 'px',
        backgroundImage: 'url(assets/toran.webp)', backgroundSize: `${tw}px ${th}px`, backgroundPosition: `${-c0 * tw}px 0`, transformOrigin: `50% ${T.string * th}px` });
    });
    $('#invite').style.paddingTop = Math.max(th * .82, 120) + 'px';
  }

  /* ---------- scroll ---------- */

  let lenis, vel = 0;
  if (!reduce && window.Lenis) {
    lenis = window.__lenis = new Lenis({ lerp: .1 });
    lenis.on('scroll', e => { vel = e.velocity || 0; ScrollTrigger.update(); });
    gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  } else addEventListener('scroll', () => ScrollTrigger.update(), { passive: true });

  const seen = { lake: true, toran: false, jhula: false, finale: false };
  const watch = (el, k) => new IntersectionObserver(([e]) => { seen[k] = e.isIntersecting; }).observe(el);
  watch($('#lake'), 'lake'); watch(toran, 'toran'); watch($('#jhula'), 'jhula'); watch($('#finale'), 'finale');

  if (reduce) drawLake(.95);
  else ScrollTrigger.create({ trigger: '#lake', start: 'top top', end: 'bottom bottom', onUpdate: s => drawLake(s.progress) });

  // the frame loop: water, toran strands, the swing, fireworks
  const jhula = $('#jhula'); let jA = 0, jV = 0;
  let last = performance.now();
  const loop = () => {
    const now = performance.now(), dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
    if (seen.lake && G.W) drawWater(reduce ? 0 : t);
    if (reduce) return;
    const kick = clamp(vel, -60, 60);
    if (seen.toran) strands.forEach((s, i) => {
      // damped spring around a gentle breeze; scrolling pushes the strands
      const breeze = Math.sin(t * 1.3 + s.ph) * 1.4;
      s.v += ((breeze - s.a) * 9 - s.v * 2.2 + kick * .5 * (1 + (i % 3) * .2)) * dt;
      s.a += s.v * dt;
      s.el.style.transform = `rotate(${clamp(s.a, -9, 9).toFixed(2)}deg)`;
    });
    if (seen.jhula) {
      const breeze = Math.sin(t * 1.05) * 5;
      jV += ((breeze - jA) * 4 - jV * 1.1 + kick * .35) * dt; jA += jV * dt;
      jhula.style.transform = `rotate(${clamp(jA, -14, 14).toFixed(2)}deg)`;
    }
    if (seen.finale) fireworks.frame(dt);
    vel *= .9;
  };
  gsap.ticker.add(loop);
  // a hidden tab gives no animation frames; keep the water drawn anyway
  setInterval(() => { if (document.hidden) return; if (performance.now() - last > 400) loop(); }, 500);

  /* ---------- fireworks over the night palace ---------- */

  const fireworks = (() => {
    const c = $('#fireworks'), x = c.getContext('2d'); let w = 0, h = 0, parts = [], next = 0;
    const size = () => { const d = Math.min(devicePixelRatio || 1, 1.5); w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); };
    const cols = ['#ffd98a', '#ffb3c1', '#fff4dc', '#f6a65a', '#e8c6ff'];
    const burst = () => {
      const cx = w * (.15 + Math.random() * .7), cy = h * (.14 + Math.random() * .24), col = cols[Math.floor(Math.random() * cols.length)], col2 = cols[Math.floor(Math.random() * cols.length)], n = 90, big = Math.min(w, 700) / 390;
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, sp = (40 + Math.pow(Math.random(), .5) * 150) * big; parts.push({ x: cx, y: cy, px: cx, py: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, dec: .38 + Math.random() * .3, col: i % 3 ? col : col2 }); }
    };
    return {
      size,
      frame(dt) {
        if (!w) size();
        next -= dt; if (next <= 0) { burst(); next = 1.2 + Math.random() * 1.4; }
        x.clearRect(0, 0, w, h);
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i]; p.px = p.x; p.py = p.y; p.vy += 55 * dt; p.vx *= .982; p.vy *= .982; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * p.dec;
          if (p.life <= 0) { parts.splice(i, 1); continue; }
          const tw = p.life < .4 ? (Math.random() > .5 ? 1 : .2) : 1;
          x.globalAlpha = p.life * tw; x.strokeStyle = p.col; x.lineWidth = 2; x.lineCap = 'round';
          x.beginPath(); x.moveTo(p.px - (p.x - p.px) * 2, p.py - (p.y - p.py) * 2); x.lineTo(p.x, p.y); x.stroke();
          x.globalAlpha = p.life * .3 * tw; x.fillStyle = p.col; x.beginPath(); x.arc(p.x, p.y, 4, 0, Math.PI * 2); x.fill();
        }
        x.globalAlpha = 1;
      }
    };
  })();

  // diyas on the water below the night palace
  $('#diyas').innerHTML = [[12, 78], [26, 88], [41, 74], [57, 90], [70, 76], [84, 86], [93, 72]].map(([l, t], i) => `<i class="diya" style="left:${l}%;top:${t}%;transform:scale(${(.7 + (t - 70) / 40).toFixed(2)})"></i>`).join('');

  if (!reduce) {
    // generic rise: words float up out of a soft blur
    ScrollTrigger.batch('[data-rise]', {
      start: 'top 90%', once: true,
      onEnter: els => gsap.fromTo(els, { y: 34, opacity: 0, filter: 'blur(6px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: 1.1, ease: 'power3.out', stagger: .09, clearProps: 'filter' })
    });
    // big names: letters flip up one by one
    $$('.bigname').forEach(el => gsap.from($$('.ch', el), { yPercent: 90, rotateX: -80, opacity: 0, duration: .9, ease: 'back.out(1.6)', stagger: .07, transformOrigin: '50% 100% -20px', scrollTrigger: { trigger: el, start: 'top 88%' } }));
    $$('[data-draw] path').forEach(p => {
      gsap.set(p, { strokeDasharray: 1, strokeDashoffset: 1 });
      gsap.to(p, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut', scrollTrigger: { trigger: p, start: 'top 90%' } });
    });
    // Ganesha rises in a glow
    gsap.fromTo('.ganesha', { y: 40, scale: .7, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 1.8, ease: 'elastic.out(1, .65)', scrollTrigger: { trigger: '.ganesha-wrap', start: 'top 88%' } });
    gsap.fromTo('.ganesha-glow', { scale: .4, opacity: 0 }, { scale: 1, opacity: 1, duration: 2, ease: 'power2.out', scrollTrigger: { trigger: '.ganesha-wrap', start: 'top 88%' } });
    gsap.to('.ganesha-glow', { scale: 1.12, opacity: .7, duration: 2.4, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 2 });
    // the corner flowers grow out of their corners as you read
    gsap.fromTo('.spray--tl', { scale: .25, rotate: -14, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.blessing', start: 'top 92%', end: 'top 30%', scrub: .6 } });
    gsap.fromTo('.spray--br', { scale: .25, rotate: 166, opacity: 0 }, { scale: 1, rotate: 180, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.spray--br', start: 'top 100%', end: 'top 60%', scrub: .6 } });

    // event cards tip up like opening doors; flowers bloom from the corners; the icon pops
    ScrollTrigger.batch('.card', {
      start: 'top 92%', once: true,
      onEnter: els => els.forEach((el, i) => {
        const tl = gsap.timeline({ delay: i * .14 });
        tl.fromTo(el, { rotateX: 32, y: 90, opacity: 0, transformOrigin: '50% 100%' }, { rotateX: 0, y: 0, opacity: 1, duration: 1.2, ease: 'power3.out' })
          .fromTo($('.card__spray--tl', el), { scale: 0, rotate: -25 }, { scale: 1, rotate: 0, duration: 1.3, ease: 'back.out(1.4)' }, .35)
          .fromTo($('.card__spray--br', el), { scale: 0, rotate: 155 }, { scale: 1, rotate: 180, duration: 1.3, ease: 'back.out(1.4)' }, .5)
          .fromTo($('.card__icon', el), { scale: 0, rotate: -30 }, { scale: 1, rotate: 0, duration: 1, ease: 'back.out(2.4)' }, .3)
          .from($$('h3, p, .card__route', el), { y: 16, opacity: 0, duration: .7, stagger: .06, ease: 'power2.out' }, .5)
          .fromTo($('.card__orn path', el), { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1 }, .9);
      })
    });
    $$('.card').forEach((el, i) => gsap.to(el, { yPercent: (i % 3 - 1) * -5, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }));
    $$('.card__icon').forEach(el => gsap.to(el, { rotate: 8, duration: 2.2, yoyo: true, repeat: -1, ease: 'sine.inOut' }));

    // the route: a little boat sails the dotted line from the jetty to the palace, then the pin drops
    {
      const path = $('#routeLine'), rb = $('#routeBoat'), rp = $('#routePin'), len = path.getTotalLength();
      let dropped = false;
      ScrollTrigger.create({
        trigger: '#route', start: 'top 85%', end: 'bottom 45%', scrub: .6,
        onUpdate: s => {
          const p = s.progress, at = path.getPointAtLength(p * len), ah = path.getPointAtLength(Math.min(len, p * len + 2));
          path.style.strokeDashoffset = 1 - p;
          const ang = clamp(Math.atan2(ah.y - at.y, ah.x - at.x) * 180 / Math.PI, -24, 24);
          rb.style.transform = `translate(${at.x / 360 * rb.parentElement.clientWidth - rb.offsetWidth / 2}px, ${at.y / 240 * rb.parentElement.clientHeight - rb.offsetHeight * .85}px) rotate(${ang * .5}deg) scale(${mix(1, .7, p)})`;
          if (p > .97 && !dropped) { dropped = true; gsap.fromTo(rp, { y: -50, opacity: 0 }, { y: 0, opacity: 1, duration: .9, ease: 'bounce.out' }); }
          if (p < .9 && dropped) { dropped = false; gsap.to(rp, { opacity: 0, duration: .3 }); }
        }
      });
    }

    // meet: groom and bride walk towards each other; the heart draws when they meet
    {
      const g = $('#groomFig'), b = $('#brideFig'), heart = $('#heart path'), sp = $('#sparkles');
      gsap.set(heart, { strokeDasharray: 1, strokeDashoffset: 1 });
      for (let i = 0; i < 14; i++) sp.appendChild(document.createElement('i'));
      let met = false;
      ScrollTrigger.create({
        trigger: '#pair', start: 'top 90%', end: 'center 50%', scrub: .5,
        onUpdate: s => {
          const p = ease(s.progress), W = innerWidth;
          g.style.transform = `translateX(${-(1 - p) * W * .5}px)`; b.style.transform = `translateX(${(1 - p) * W * .5}px)`;
          g.style.opacity = b.style.opacity = (.2 + .8 * smooth(0, .5, s.progress)).toFixed(3);
          if (s.progress > .96 && !met) {
            met = true;
            gsap.to(heart, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' });
            gsap.fromTo('#heart', { scale: .6 }, { scale: 1, duration: 1.4, ease: 'elastic.out(1, .5)' });
            $$('i', sp).forEach((el, i) => {
              const a = i / 14 * Math.PI * 2, r = 70 + Math.random() * 90;
              gsap.fromTo(el, { left: '50%', top: '22%', opacity: 1, scale: .4 }, { left: `calc(50% + ${Math.cos(a) * r}px)`, top: `calc(22% + ${Math.sin(a) * r * .7}px)`, opacity: 0, scale: 1.4, duration: 1.4 + Math.random() * .6, ease: 'power2.out' });
            });
          }
          if (s.progress < .7 && met) { met = false; gsap.to(heart, { strokeDashoffset: 1, duration: .5 }); }
        }
      });
    }

    // rsvp: the panel drifts against the scroll; the ring swells into view
    gsap.fromTo('#rsvpBox', { y: 60 }, { y: -40, ease: 'none', scrollTrigger: { trigger: '#rsvp', start: 'top bottom', end: 'bottom top', scrub: true } });
    $$('.ring').forEach(r => gsap.fromTo(r, { scale: .6, rotate: -40 }, { scale: 1, rotate: 0, ease: 'none', scrollTrigger: { trigger: r, start: 'top bottom', end: 'center 55%', scrub: true } }));

    // good to know: the icons draw themselves
    $$('.know svg').forEach(s => { s.style.strokeDasharray = 1; s.style.strokeDashoffset = 1; });
    ScrollTrigger.batch('.know li', {
      start: 'top 90%', once: true,
      onEnter: els => els.forEach((li, i) => gsap.to($('svg', li), { strokeDashoffset: 0, duration: 1.6, delay: .2 + i * .12, ease: 'power2.inOut' }))
    });
    gsap.to('.know li:nth-child(2) svg', { rotate: 360, duration: 24, repeat: -1, ease: 'none' });

    // finale: the night scene rises, the countdown arrives
    gsap.from('#finaleScene', { yPercent: 18, opacity: 0, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: '#finale', start: 'top 70%' } });
    gsap.from('#count > *, .count__clock span', { y: 40, opacity: 0, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '#finale', start: 'top 60%' } });
  }

  /* ---------- gallery ---------- */
  if (C.gallery.photos.length) {
    const list = $('#slides'), dots = $('#dots');
    list.innerHTML = C.gallery.photos.map((p, i) => `<li class="slide" aria-roledescription="slide" aria-label="${i + 1} of ${C.gallery.photos.length}"><div class="slide__frame"><img src="${p.src}" alt="${p.alt}" loading="lazy" width="900" height="1200"></div></li>`).join('');
    dots.innerHTML = C.gallery.photos.map((_, i) => `<button type="button" role="tab" aria-label="Photo ${i + 1}"></button>`).join('');
    const slides = $$('.slide', list), btns = $$('button', dots);
    let cur = -1, idle = 0;
    const go = i => { i = (i + slides.length) % slides.length; const s = slides[i]; list.scrollTo({ left: s.offsetLeft - (list.clientWidth - s.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' }); };
    const sync = () => {
      const mid = list.scrollLeft + list.clientWidth / 2;
      let best = 0, d = 1e9;
      slides.forEach((s, i) => { const dd = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid); if (dd < d) { d = dd; best = i; } });
      if (best === cur) return; cur = best;
      slides.forEach((s, i) => s.classList.toggle('is-on', i === best));
      btns.forEach((b, i) => b.setAttribute('aria-selected', i === best));
    };
    list.addEventListener('scroll', sync, { passive: true });
    const touch = () => { idle = Date.now(); };
    ['pointerdown', 'wheel', 'touchstart'].forEach(e => list.addEventListener(e, touch, { passive: true }));
    $('#prev').addEventListener('click', () => { touch(); go(cur - 1); });
    $('#next').addEventListener('click', () => { touch(); go(cur + 1); });
    btns.forEach((b, i) => b.addEventListener('click', () => { touch(); go(i); }));
    let vis = false;
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(list);
    if (!reduce) setInterval(() => { if (vis && Date.now() - idle > 6000) go(cur + 1); }, 4200);
    setTimeout(() => { go(0); sync(); }, 50);
  }

  /* ---------- go ---------- */

  // lazy pictures must not move the page under the scroll triggers: reserve their boxes up front
  const ar = (sel, [w, h]) => $$(sel).forEach(el => { el.style.aspectRatio = `${w} / ${h}`; });
  ar('.ganesha', L.ganesha); ar('#groomFig img', L.groom); ar('#brideFig img', L.bride); ar('.spray, .card__spray', L.corner); ar('#jhula img', L.jhula);
  $$('.card__icon img').forEach(img => { const k = 'icon-' + img.src.split('icon-')[1].split('.')[0]; if (L[k]) img.style.aspectRatio = `${L[k][0]} / ${L[k][1]}`; });
  $('.route__palace').style.aspectRatio = `${L.palace.w} / ${L.palace.h}`;
  $('.route__boat').style.aspectRatio = `${L.boat.size[0]} / ${L.boat.size[1]}`;
  $$('.finale__palace, .finale__refl').forEach(el => { el.style.aspectRatio = `${L.palace.w} / ${L.palace.h}`; });
  let rh, lastH = 0;
  new ResizeObserver(() => { const h = document.body.scrollHeight; if (Math.abs(h - lastH) < 2) return; lastH = h; clearTimeout(rh); rh = setTimeout(() => ScrollTrigger.refresh(), 150); }).observe(document.body);
  const ready = () => { layoutLake(); layoutToran(); fireworks.size(); ScrollTrigger.refresh(); intro(); };
  let rt, lastW = innerWidth;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (G.tall && innerWidth === lastW) return; lastW = innerWidth; layoutLake(); layoutToran(); fireworks.size(); ScrollTrigger.refresh(); }, 120); });
  let started = false; const go = () => { if (!started) { started = true; ready(); } };
  if (document.fonts?.ready) document.fonts.ready.then(go); else addEventListener('load', go);
  setTimeout(go, 2500);
})();
