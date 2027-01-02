(() => {
const C = window.INVITE, $ = s => document.querySelector(s), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add('js');
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

/* ---------- which car ----------
   w: width on the map, up: how far its top sits above its place on the road, glass: bottom of the windscreen */
const AUTO = C.car === 'auto', CAR = AUTO ? { pic: 'auto', dash: 'dash', w: 112, up: 112, glass: 288 } : { pic: 'car', dash: 'car-dash', w: 122, up: 79, glass: 326 };
$('#stage').classList.add(AUTO ? 'is-auto' : 'is-car');
$('#af').src = `assets/${CAR.pic}-front.webp`; $('#at').src = `assets/${CAR.pic}-turn.webp`;
for (const k of ['top', 'mid', 'bot']) $(`.frame .${k}`).src = `assets/${CAR.dash}-${k}.webp`;

/* ---------- fill in the words ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), ONE = C.couple.one, TWO = C.couple.two;
document.querySelectorAll('[data-t]').forEach(e => e.textContent = e.dataset.t.split('.').reduce((o, k) => o?.[k], C) ?? '');
document.title = `${ONE} & ${TWO}: get in`;
if (C.venue.map) $('#maplink').href = C.venue.map; else $('#maplink').remove();
const when = new Date(C.date), part = o => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', ...o }).format(when);
$('#day').textContent = part({ weekday: 'long' }); $('#dnum').textContent = part({ day: 'numeric' }); $('#dmon').textContent = part({ month: 'long', year: 'numeric' });
function tick() {
  const m = Math.floor((when - Date.now()) / 6e4);
  $('#count').innerHTML = m <= 0 ? '<span>Happily married</span>' :
    [[Math.floor(m / 1440), 'days'], [Math.floor(m / 60) % 24, 'hours'], [m % 60, 'mins']].map(([n, l]) => `<span><b>${n}</b>${l}</span>`).join('');
}
tick(); setInterval(tick, 15e3);

/* ---------- a longer road when there are more than three functions ---------- */
const EX = Math.max(0, Math.ceil((C.events.length - 3) / 2)), S = EX * 580, far = v => v > 2140 ? v + S : v;
$('#stage').style.setProperty('--S', S); $('#road').setAttribute('viewBox', `0 0 400 ${4450 + S}`);
document.querySelectorAll('.end').forEach(e => e.setAttribute('transform', `translate(0 ${S})`));
document.querySelectorAll('.place,.rsvp,.pond,.bye,.made').forEach(e => e.style.setProperty('--y', +e.style.getPropertyValue('--y') + S));

/* ---------- things beside the road: [image, x, y, width, options] ---------- */
const P = [
  ['palm-tall', 30, 30, 120, 'sway', 6], ['tea', 308, 104, 172, 'tea'], ['hibiscus', 24, 290, 84, 'sway'],
  ['banana', 362, 330, 108, 'sway flip', 6], ['bougain', 32, 382, 100, 'sway', 6],
  ['boat', 36, 560, 140, 'boat'], ['boat', 372, 690, 130, 'boat flip'],
  ['gulmohar', 364, 1118, 160, 'sway'], ['fern', 40, 1118, 84, ''], ['hibiscus', 372, 1310, 84, 'sway'],
  ['palm', 22, 1385, 120, 'sway', 2], ['marigold', 200, 1640, 58, '', 6], ['uncle', 338, 1672, 78, 'say', 6, 'uncle'],
  ['hibiscus', 26, 1660, 92, 'sway'], ['marigold', 384, 1950, 64, '', 6], ['aunties', 68, 1962, 92, 'say', 6, 'aunties'],
  ['banana', 348, 1984, 100, 'sway', 2], ['bougain', 30, 2268, 104, 'sway', 6], ['palm-tall', 366, 2230, 120, 'sway flip', 2],
  ['marigold', 186, 2548, 54, '', 6], ['hibiscus', 378, 2700, 90, 'sway', 6], ['palm', 250, 2712, 110, 'sway', 2],
  ['gulmohar', 40, 2795, 130, 'sway', 2], ['fern', 224, 3222, 58, '', 2], ['photog', 74, 3360, 84, 'say', 6, 'photographer'],
  ['mango', 356, 3400, 120, 'sway', 6], ['bougain', 24, 3902, 110, 'sway', 6], ['bougain', 378, 3902, 110, 'sway flip', 6],
  ['marigold', 30, 3670, 70, '', 5], ['marigold', 370, 3670, 70, '', 5], ['palm', 8, 4020, 120, 'sway', 2], ['palm', 394, 4020, 120, 'sway flip', 2],
];
for (const p of P) p[2] = far(p[2]);
for (let i = 1; i <= EX; i++) { const o = i * 580; P.push(['hibiscus', 26, 1660 + o, 92, 'sway'], ['gulmohar', 352, 1650 + o, 120, 'sway'], ['bougain', 52, 1975 + o, 110, 'sway', 6], ['banana', 348, 1984 + o, 100, 'sway', 2]); }
$('#props').innerHTML = P.map(([n, x, y, w, c = '', z = 3, say], i) =>
  `<div class="p ${c}" style="--x:${x};--y:${y};--w0:${w};--z:${z};--d:${-(i * 1.37 % 5).toFixed(1)}s">${say && C.roadside[say] ? `<span class="bubble">${esc(C.roadside[say])}</span>` : ''}<img loading="lazy" src="assets/${n}.webp" alt="">${n === 'tea' ? '<span class="board" lang="ml">ചായ</span>' : ''}</div>`).join('');
const goatSay = t => { $('#goatsay').textContent = t; $('#goatsay').hidden = !t; }; goatSay(C.roadside.goat);
const SIGN = i => i % 2 ? [298, 1800 + 290 * (i - 1)] : [104, i ? 2092 + 290 * (i - 2) : 1478];
$('#signs').innerHTML = C.events.map((e, i) =>
  `<div class="sign" style="--x:${SIGN(i)[0]};--y:${SIGN(i)[1]}"><img src="assets/sign.webp" alt=""><div><h2 data-fit>${esc(e.name)}</h2>${e.day ? `<p class="d" data-fit>${esc(e.day)}</p>` : ''}<p data-fit>${esc(e.time)}</p></div></div>`).join('');

/* ---------- road ---------- */
const PTS = [[200, -30], [200, 30], [112, 190], [200, 400], [200, 660], [200, 900], [200, 1260], [306, 1560], [94, 1850], [306, 2140], ...Array.from({ length: EX * 2 }, (_, i) => [i % 2 ? 306 : 94, 2430 + i * 290]), ...[[78, 2440], [78, 2700], [322, 3000], [322, 3250], [200, 3500], [200, 3640]].map(([x, y]) => [x, y + S])];
let d = `M${PTS[0]}`;
for (let i = 1; i < PTS.length; i++) { const [a, b] = PTS[i - 1], [x, y] = PTS[i], k = (y - b) * .48; d += `C${a} ${b + k} ${x} ${y - k} ${x} ${y}`; }
document.querySelectorAll('.r').forEach(p => p.setAttribute('d', d));
const xs = new Float32Array(3700 + S);
{ const p = $('.r'), L = p.getTotalLength(); let last = 0;
  for (let s = 0; s <= L; s += 1) { const q = p.getPointAtLength(s); for (let y = last; y <= q.y && y < xs.length; y++) xs[y] = q.x; last = Math.max(last, Math.ceil(q.y)); }
  for (let y = last; y < xs.length; y++) xs[y] = 200; }

/* bridge rails and garden gate */
const rail = x => { let s = `<rect x="${x - 9}" y="446" width="18" height="424" fill="#fbf1d8" stroke="#4b3427" stroke-width="1.6"/>`;
  for (let y = 452; y < 870; y += 34) s += `<circle cx="${x}" cy="${y + 10}" r="5.5" fill="#e6d3a8" stroke="#4b3427" stroke-width="1.2"/>`;
  for (const y of [446, 654, 868]) s += `<rect x="${x - 15}" y="${y - 14}" width="30" height="30" rx="4" fill="#fdf6e4" stroke="#4b3427" stroke-width="1.8"/><circle cx="${x}" cy="${y + 1}" r="8" fill="#f6a21c" stroke="#4b3427" stroke-width="1.4"/>`; return s; };
$('#bridge').innerHTML = rail(112) + rail(288);
let g = ''; const post = x => `<rect x="${x - 11}" y="3062" width="22" height="58" rx="2" fill="#fdf6e4" stroke="#4b3427" stroke-width="1.8"/><circle cx="${x}" cy="3054" r="10" fill="#f6a21c" stroke="#4b3427" stroke-width="1.6"/>`;
for (const [a, b] of [[-5, 128], [272, 405]]) { g += `<rect x="${a}" y="3070" width="${b - a}" height="44" fill="#ecdcb4"/>`;
  for (let x = a + 8; x < b - 6; x += 15) g += `<path d="M${x} 3078h7q5 14 0 28h-7q-5-14 0-28Z" fill="#fdf6e4" stroke="#4b3427" stroke-width="1"/>`;
  g += `<rect x="${a}" y="3068" width="${b - a}" height="10" fill="#fdf6e4" stroke="#4b3427" stroke-width="1.6"/><rect x="${a}" y="3105" width="${b - a}" height="11" fill="#fdf6e4" stroke="#4b3427" stroke-width="1.6"/>`; }
$('#gate').innerHTML = g + post(128) + post(272) + post(14) + post(386);

/* ---------- sound: only ever after a tap ---------- */
let ac; const audio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { ac = null; } return ac; };
function tone(f, t, len, vol, type = 'square') { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .86, t + len); l.type = 'lowpass'; l.frequency.value = 1500; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(l).connect(g).connect(ac.destination); o.start(t); o.stop(t + len); }
const paam = () => { if (!audio()) return; const t = ac.currentTime; if (AUTO) [0, .2].forEach(k => { tone(330, t + k, .17, .09); tone(415, t + k, .17, .07); }); else [[0, .16], [.24, .42]].forEach(([k, n]) => { tone(294, t + k, n, .09); tone(370, t + k, n, .07); }); };
const putput = () => { if (!audio()) return; if (AUTO) for (let i = 0; i < 26; i++) tone(62 + Math.random() * 10, ac.currentTime + .1 + i * .1, .08, .12, 'sawtooth'); else for (let i = 0; i < 44; i++) tone(48 + Math.random() * 5, ac.currentTime + .1 + i * .055, .09, i < 8 ? .14 : .07, 'sawtooth'); };

/* ---------- music: starts with the key, once the engine has caught ---------- */
const song = $('#song'), mb = $('#music'); let wantSong = false;
function music(on) { if (!C.music) return; wantSong = on; if (!song.src) { song.src = C.music; song.volume = .55; }
  mb.hidden = false; mb.classList.toggle('on', on); mb.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
  if (on) song.play().catch(() => { wantSong = false; mb.classList.remove('on'); mb.setAttribute('aria-label', 'Play music'); }); else song.pause(); }
mb.onclick = () => music(!wantSong);
document.addEventListener('visibilitychange', () => { if (!wantSong) return; document.hidden ? song.pause() : song.play().catch(() => {}); });

/* ---------- driving ---------- */
const auto = $('#auto'), map = $('#map'), goat = $('#goat');
let u = 1, mapTop = 0, y = 118, lean = 0, goatMoved = false, open = false;
function measure() { u = $('#stage').clientWidth / 400; mapTop = map.getBoundingClientRect().top + scrollY; }
function moveGoat(v) { if (v === goatMoved) return; goatMoved = v; goat.classList.toggle('moved', v); goatSay(v ? C.roadside.goatMoved : C.roadside.goat); }
function honk() { paam(); auto.classList.remove('honk'); void auto.offsetWidth; auto.classList.add('honk'); setTimeout(() => auto.classList.remove('honk'), 760); if (y > 950 && y < 1400) moveGoat(true); }
auto.onclick = honk; goat.onclick = () => { moveGoat(!goatMoved); };
function drive() {
  const want = Math.max(118, Math.min(3580 + S, (scrollY + innerHeight * .52 - mapTop) / u)), dy = want - y;
  y = calm ? want : Math.abs(dy) < .15 ? want : y + dy * .16;
  const i = Math.round(y), x = xs[i], slope = (xs[Math.min(3690 + S, i + 34)] - xs[Math.max(0, i - 6)]) / 40;
  lean += (Math.max(-7, Math.min(7, slope * -5)) - lean) * .2;
  auto.style.transform = `translate3d(${(x - CAR.w / 2) * u}px,${(y - CAR.up) * u}px,0) rotate(${lean.toFixed(2)}deg)`;
  const turned = auto.classList.contains('turn'), t = Math.abs(slope) > (turned ? .2 : .34);
  auto.classList.toggle('turn', t); if (t) auto.classList.toggle('right', slope > 0);
  auto.classList.toggle('parked', y > 3570 + S);
  if (!goatMoved && y > 1130 && y < 1400) honkQuiet(); if (goatMoved && y < 900) moveGoat(false);
}
// Nobody is ever stuck: drive right up to the goat and it gives in.
function honkQuiet() { auto.classList.add('honk'); setTimeout(() => auto.classList.remove('honk'), 760); moveGoat(true); }

/* ---------- flowers on the windscreen ---------- */
const cock = $('#cockpit'), fc = $('#flowers'), fx = fc.getContext('2d'), key = $('#key');
const IMG = [...Array(9)].map((_, i) => { const m = new Image(); m.src = `assets/f${i}.webp`; return m; });
let F = [], W, H, glassB, started = 0, gone = false, seed = 11;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function plant() {
  W = cock.clientWidth; H = cock.clientHeight; const dpr = Math.min(2, devicePixelRatio || 1), k = W / 400;
  fc.width = W * dpr; fc.height = H * dpr; fx.setTransform(dpr, 0, 0, dpr, 0, 0);
  glassB = H - CAR.glass * k; F = []; seed = 11; const st = 31 * k, pick = [0, 1, 2, 3, 4, 5, 0, 7, 1, 6, 4, 3, 8, 5, 0, 2, 6];
  for (let yy = -10 * k; yy < glassB + 30 * k; yy += st) for (let xx = 0; xx < W + st; xx += st)
    F.push({ x: xx + (rnd() - .5) * st * .95, y: yy + (rnd() - .5) * st * .95, r: rnd() * 6.3, s: (40 + rnd() * 24) * k, i: pick[Math.floor(rnd() * pick.length)], t: rnd(), vx: 0, vy: 0, vr: 0, f: 0 });
  F.sort((a, b) => b.t - a.t); paint();
}
function paint() { fx.clearRect(0, 0, W, H);
  for (const p of F) { const m = IMG[p.i]; if (!m.complete || !m.naturalWidth || p.y > H + 60) continue; fx.save(); fx.translate(p.x, p.y); fx.rotate(p.r); const h = p.s * m.naturalHeight / m.naturalWidth; fx.drawImage(m, -p.s / 2, -h / 2, p.s, h); fx.restore(); } }
const kick = (p, dx, dy) => { if (p.f) return; p.f = 1; p.vx = dx + (Math.random() - .5) * 180; p.vy = dy - Math.random() * 160; p.vr = (Math.random() - .5) * 9; };
Promise.all(IMG.map(m => m.decode().catch(() => 0))).then(() => { if (!gone) paint(); });

// Flowers can be brushed off by hand too.
let brushing = false, prev = null, raf = 0;
cock.addEventListener('pointerdown', e => { brushing = true; prev = null; });
addEventListener('pointerup', () => brushing = false);
cock.addEventListener('pointermove', e => { if (!brushing || gone) return; const b = cock.getBoundingClientRect(), x = e.clientX - b.left, yy = e.clientY - b.top, dx = prev ? (x - prev[0]) * 14 : 0, dy = prev ? (yy - prev[1]) * 14 : 0; prev = [x, yy];
  for (const p of F) if (!p.f && Math.hypot(p.x - x, p.y - yy) < 38 * W / 400) kick(p, dx, dy); wake(); });

const wl = $('.wiper.l'), wr = $('.wiper.r'), SWEEP = 620, PASSES = 4, A0 = 2, A1 = 112;
let tPrev = 0, aPrev = A0;
function wake() { if (!raf && !gone) { tPrev = performance.now(); raf = requestAnimationFrame(step); } }
function step(now) {
  raf = 0; const dt = Math.min(.04, (now - tPrev) / 1000); tPrev = now; const k = W / 400; let busy = false;
  if (started) { const e = now - started, n = Math.floor(e / SWEEP), q = Math.min(1, (e % SWEEP) / SWEEP), s = q * q * (3 - 2 * q);
    const a = n >= PASSES ? A0 : A0 + (A1 - A0) * (n % 2 ? 1 - s : s);
    wl.style.setProperty('--a', a); wr.style.setProperty('--a', a);
    if (n < PASSES) { busy = true; const lo = Math.min(a, aPrev) - 3, hi = Math.max(a, aPrev) + 3, py = glassB + 2 * k, len = 232 * k, dir = a > aPrev ? 1 : -1;
      for (const p of F) { if (p.f) continue;
        for (const side of [1, -1]) { const ox = side > 0 ? W * .18 : W * .82, dx = (p.x - ox) * side, dy = py - p.y, rr = Math.hypot(dx, dy), an = Math.atan2(dy, dx) * 57.3;
          if (rr < len && an > lo && an < hi && p.t < .45 + n * .3) { const sp = 330 + rr * 1.1, ra = an / 57.3; kick(p, -Math.sin(ra) * sp * dir * side, -Math.cos(ra) * sp * dir); break; } }
        if (!p.f && n >= 1 && Math.random() < .035 * n) kick(p, (Math.random() - .5) * 120, 60); } }
    else { for (const p of F) kick(p, 0, 80); if (e > SWEEP * PASSES + 450) return leave(); busy = true; }
    aPrev = a; }
  for (const p of F) if (p.f && p.y < H + 60) { busy = true; p.vy += 980 * dt; p.vx *= 1 - 1.1 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; }
  paint(); if (busy) wake();
}
function start() {
  if (started || key.disabled) return; key.disabled = true; putput(); music(true);
  if (calm) return leave();
  key.classList.add('in'); setTimeout(() => key.classList.add('on'), 430);
  setTimeout(() => { cock.classList.add('running'); started = performance.now(); tPrev = started; wake(); }, 760);
}
function leave() {
  if (gone) return; gone = true; open = true; cock.classList.remove('running'); cock.classList.add('leave'); document.body.classList.remove('locked'); measure(); rain(8);
  setTimeout(() => { cock.remove(); loop(); }, calm ? 30 : 1200); loop();
}
key.onclick = start;

/* ---------- loose petals ---------- */
const pc = $('#petals'), px = pc.getContext('2d'); let Q = [], pw, ph;
function sizeP() { const r = Math.min(2, devicePixelRatio || 1); pw = pc.clientWidth; ph = pc.clientHeight; pc.width = pw * r; pc.height = ph * r; px.setTransform(r, 0, 0, r, 0, 0); }
function rain(n, party) { if (calm) return; for (let i = 0; i < n; i++) Q.push({ x: Math.random() * pw, y: -30 - Math.random() * ph * (party ? .9 : .6), s: party ? 20 + Math.random() * 26 : 12 + Math.random() * 10, v: party ? 190 + Math.random() * 160 : 50 + Math.random() * 45, r: Math.random() * 6, w: Math.random() * 6, i: party ? Math.floor(Math.random() * 9) : [6, 7, 3][i % 3] }); }
function petals(dt, t) { px.clearRect(0, 0, pw, ph); Q = Q.filter(p => p.y < ph + 40);
  for (const p of Q) { if (y > 1400 && p.v < 180) p.v += 120 * dt; p.y += p.v * dt; p.x += Math.sin(t * 1.4 + p.w) * 26 * dt; p.r += dt * .9; const m = IMG[p.i]; px.save(); px.translate(p.x, p.y); px.rotate(p.r); px.scale(1, .55 + .45 * Math.abs(Math.cos(t * 2 + p.w))); px.drawImage(m, -p.s / 2, -p.s / 2, p.s, p.s); px.restore(); } }

/* ---------- one loop ---------- */
let running = false, last = 0, nextPetal = 0;
function loop() { if (running) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; drive(); petals(dt, now / 1000); if (now > nextPetal) { if (y < 1400) rain(1); nextPetal = now + 2600; } if (!document.hidden) requestAnimationFrame(frame); else running = false; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && open) loop(); });

const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { rootMargin: '0px 0px -14% 0px' });
document.querySelectorAll('.sign,.p.say,.place').forEach(e => io.observe(e));
// Long names shrink to fit the sky and the signs.
function fit() { document.querySelectorAll('[data-fit]').forEach(e => { e.style.fontSize = ''; const box = e.parentElement.clientWidth * (e.closest('.sign') ? 1 : .92), r = document.createRange(); r.selectNodeContents(e); const s = e.style; s.whiteSpace = 'nowrap'; const w = r.getBoundingClientRect().width / (e.closest('.sign:not(.in)') ? .6 : 1); if (w > box) s.fontSize = `${parseFloat(getComputedStyle(e).fontSize) * box / w}px`; }); }
let lastW = 0; function resize() { fit(); measure(); sizeP(); if (!gone && (!started || innerWidth !== lastW)) plant(); lastW = innerWidth; drive(); }
addEventListener('resize', resize); resize(); document.fonts?.ready.then(() => { fit(); measure(); });

/* ---------- rsvp ---------- */
const form = $('#rsvp'), nameEl = $('#name'), no = $('#no'); let pleaded = false;
let seats = 1, busy = false;
const seat = d => { seats = Math.max(1, Math.min(20, seats + d)); $('#seats').textContent = seats; };
$('#less').onclick = () => seat(-1); $('#plus').onclick = () => seat(1);
async function answer(yes) {
  const n = nameEl.value.trim(), R = C.rsvp; $('#err').textContent = ''; if (busy) return;
  if (!n) { $('#err').textContent = 'Who is this? Type your name.'; nameEl.focus(); return; }
  if (!yes && !pleaded && R.plea) { pleaded = true; $('#err').textContent = R.plea; no.textContent = "Still can't"; return; }
  const num = (R.whatsapp || '').replace(/\D/g, '');
  if (R.endpoint) {
    busy = true; $('#err').textContent = 'Sending…';
    try {
      const r = await fetch(R.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: n, attending: yes ? 'yes' : 'no', guests: yes ? seats : 0, events: yes ? C.events.map(e => e.name) : [] }) });
      const j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) throw new Error(j.error || '');
    } catch (x) { $('#err').textContent = x instanceof TypeError || !x.message ? 'That did not send. Check your connection and try again.' : x.message; busy = false; return; }
  }
  const msg = yes ? `Hi ${ONE} and ${TWO}! ${n} here. I'm coming to the wedding. Keep ${seats > 1 ? seats + ' seats' : 'a seat'} for us.`.replace('a seat for us', 'a seat for me') : `Hi ${ONE} and ${TWO}! ${n} here. I can't make it to the wedding, but I'm sending lots of love.`;
  $('#dh').textContent = yes ? `See you there, ${n}!` : `We'll miss you, ${n}.`;
  $('#dp').textContent = R.endpoint ? (yes ? R.thanks : 'Thank you for telling us.') : num ? 'One last tap so we get your reply.' : 'This is a sample, so your reply was not sent.';
  $('#ask').hidden = true; $('#done').hidden = false; $('#done').focus({ preventScroll: true });
  if (yes) { rain(70, true); paam(); }
  if (!R.endpoint && num) { $('#wa').href = `https://wa.me/${num}?text=${encodeURIComponent(msg)}`; $('#wa').hidden = false; }
}
form.onsubmit = e => { e.preventDefault(); answer(true); }; no.onclick = () => answer(false);
})();
