/* ---------- stars ---------- */
document.querySelectorAll('.stars').forEach(box => {
  const n = box.parentElement.id === 'gate' ? 90 : 55;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i'); s.className = 'star';
    const z = Math.random() * 2 + .6;
    s.style.cssText = `width:${z}px;height:${z}px;left:${Math.random()*100}%;top:${Math.random()*70}%;animation-delay:${Math.random()*3.5}s;animation-duration:${2.5+Math.random()*3}s`;
    box.appendChild(s);
  }
});

/* ---------- gate + music ---------- */
const gate = document.getElementById('gate'), audio = document.getElementById('audio'), mBtn = document.getElementById('music');
let hasMusic = !!audio.getAttribute('src');
audio.addEventListener('error', () => { hasMusic = false; mBtn.classList.remove('show'); });
function setPlaying(p){ mBtn.classList.toggle('playing', p); }
let actx = null, userMuted = false;
document.getElementById('openBtn').addEventListener('click', () => {
  try { actx = new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch (e) {}
  gate.classList.add('gone'); document.body.classList.remove('locked');
  startPetals();
  if (hasMusic) audio.play().then(() => { mBtn.classList.add('show'); setPlaying(true); }).catch(() => { if (hasMusic) mBtn.classList.add('show'); });
  document.querySelectorAll('#hero .reveal').forEach(el => el.classList.add('in'));
});
mBtn.addEventListener('click', () => { if (audio.paused) audio.play().then(() => setPlaying(true)); else { audio.pause(); setPlaying(false); } userMuted = audio.paused; });

/* ---------- wedding bells (synthesised church bell) ---------- */
function strike(t, f, vol){
  const out = actx.createGain(); out.connect(actx.destination);
  // church-bell partials: hum, prime, tierce, quint, nominal + upper
  [[.5,.55,4.2],[1,1,3.4],[1.19,.55,2.6],[1.5,.3,2],[2,.45,1.6],[2.51,.18,1],[3.01,.12,.7],[4.08,.07,.45]].forEach(([m, a, d]) => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.value = f * m; o.detune.value = (Math.random() - .5) * 6;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * vol, t + .006);
    g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05);
  });
}
function ringBells(){
  if (!actx || userMuted) return;
  actx.resume();
  const t = actx.currentTime + .05, hi = 523.25, lo = 392;   // two bells, one for each couple
  [hi, lo, hi, lo, hi, lo].forEach((f, i) => strike(t + i * .62, f, .16));
  if (!audio.paused) {                     // let the bells sing over the piano
    const v0 = 1; audio.volume = .35;
    setTimeout(() => { let v = audio.volume; const up = setInterval(() => { v = Math.min(v0, v + .05); audio.volume = v; if (v >= v0) clearInterval(up); }, 120); }, 4200);
  }
}

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
document.querySelectorAll('.reveal').forEach(el => { if (!el.closest('#hero')) io.observe(el); });

/* ---------- story threads ---------- */
const track = document.getElementById('storyTrack'), svg = document.getElementById('storySvg');
function buildPaths(){
  const H = track.offsetHeight, W = track.offsetWidth;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const home = track.querySelector('.story-parents'), altar = track.querySelector('#altar .arch:not([hidden])') || track.querySelector('#altar');
  const at = el => { let y = 0; for (; el && el !== track; el = el.offsetParent) y += el.offsetTop; return y; };   // where it sits once it has floated into place
  const y0 = at(home) + home.offsetHeight + 10;
  const y1 = at(altar) + 6;
  const C = W / 2, off = W < 600 ? 16 : Math.min(90, W * .08), L = off, R = W - off;
  const a = y0 + (y1 - y0) * .18, b = y0 + (y1 - y0) * .8, k = Math.min(120, (b - a) / 2);
  const sage = `M${C} ${y0} C ${C} ${a}, ${L} ${a}, ${L} ${a + k} L ${L} ${b - k} C ${L} ${b}, ${C} ${b}, ${C} ${y1}`;
  const mauve = `M${C} ${y0} C ${C} ${a}, ${R} ${a}, ${R} ${a + k} L ${R} ${b - k} C ${R} ${b}, ${C} ${b}, ${C} ${y1}`;
  ['pS0','pS'].forEach(id => document.getElementById(id).setAttribute('d', sage));
  ['pM0','pM'].forEach(id => document.getElementById(id).setAttribute('d', mauve));
  ['pS','pM'].forEach(id => { const p = document.getElementById(id), len = p.getTotalLength(); p.dataset.len = len; p.style.strokeDasharray = len; });
}
function drawPaths(){
  const r = track.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, (innerHeight * .65 - r.top) / r.height));
  ['pS','pM'].forEach(id => { const el = document.getElementById(id); el.style.strokeDashoffset = el.dataset.len * (1 - p); });
}
window.addEventListener('load', () => { buildPaths(); drawPaths(); });
window.addEventListener('resize', () => { buildPaths(); drawPaths(); });
window.addEventListener('scroll', drawPaths, { passive: true });
buildPaths();
if (window.ResizeObserver) new ResizeObserver(() => { buildPaths(); drawPaths(); }).observe(track);


/* ---------- finale doves (scroll-scrubbed) ---------- */
const finStage = document.getElementById('finStage'), finDoves = document.getElementById('finDoves');
const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
function finale(){
  const r = finStage.getBoundingClientRect();
  const p = seg(innerHeight - r.top, innerHeight * .1, innerHeight * .1 + Math.min(innerHeight * .8, r.height * 1.1));
  const cf = ease(seg(p, 0, .3)), jn = ease(seg(p, .15, .75)), nm = ease(seg(p, .72, 1));
  finStage.style.setProperty('--cf', cf.toFixed(3));
  finStage.style.setProperty('--jn', jn.toFixed(3));
  finStage.style.setProperty('--nm', nm.toFixed(3));
  finDoves.classList.toggle('tied', jn >= 1);
  if (jn >= 1 && !rung) { rung = true; ringBells(); }
  else if (jn < .3) rung = false;          // re-arm if they scroll back up
}
let rung = false;
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { addEventListener('scroll', finale, { passive: true }); addEventListener('resize', finale); finale(); }

/* ---------- countdown ---------- */
const target = window.INVITE_AT;
const pad = n => String(n).padStart(2, '0');
function tick(){
  let d = target - Date.now();
  if (isNaN(d)) { document.getElementById('count').hidden = true; return; }
  if (d <= 0) { const note = document.getElementById('countNote'); document.getElementById('count').hidden = true; note.textContent = window.INVITE_DONE; note.hidden = !window.INVITE_DONE; return; }
  const D = Math.floor(d / 864e5); d %= 864e5;
  const H = Math.floor(d / 36e5); d %= 36e5;
  const M = Math.floor(d / 6e4); const S = Math.floor((d % 6e4) / 1e3);
  document.getElementById('cd-d').textContent = pad(D); document.getElementById('cd-h').textContent = pad(H);
  document.getElementById('cd-m').textContent = pad(M); document.getElementById('cd-s').textContent = pad(S);
}
tick(); setInterval(tick, 1000);

/* ---------- lightbox ---------- */
const lb = document.getElementById('lightbox');
let lbFrom = null;
const lbOpen = fig => { const img = fig.querySelector('img'); lbFrom = fig; lb.querySelector('img').src = img.src; lb.querySelector('img').alt = img.alt; lb.classList.add('on'); lb.querySelector('button').focus(); };
const lbClose = () => { if (!lb.classList.contains('on')) return; lb.classList.remove('on'); if (lbFrom) lbFrom.focus({ preventScroll: true }); };
document.querySelectorAll('.gal figure').forEach(f => { f.addEventListener('click', () => lbOpen(f)); f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lbOpen(f); } }); });
lb.addEventListener('click', lbClose); addEventListener('keydown', e => e.key === 'Escape' && lbClose());

/* ---------- petals (sage, mauve, gold) ---------- */
function startPetals(){
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.getElementById('petals'), x = c.getContext('2d');
  const cols = ['#9fb79a','#b892b5','#e2c58c','#c9a9c6','#b7caa9'];
  let W, H, ps = [];
  const size = () => { W = c.width = innerWidth * devicePixelRatio; H = c.height = innerHeight * devicePixelRatio; c.style.width = innerWidth + 'px'; c.style.height = innerHeight + 'px'; };
  size(); addEventListener('resize', size);
  const count = innerWidth < 700 ? 16 : 28;
  const mk = (top) => ({ x: Math.random() * W, y: top ? -20 : Math.random() * H, r: (4 + Math.random() * 5) * devicePixelRatio, vy: (.35 + Math.random() * .6) * devicePixelRatio, sw: Math.random() * 6.28, rot: Math.random() * 6.28, vr: (Math.random() - .5) * .03, col: cols[Math.random() * cols.length | 0], a: .45 + Math.random() * .4 });
  for (let i = 0; i < count; i++) ps.push(mk(false));
  (function loop(){
    x.clearRect(0, 0, W, H);
    ps.forEach((p, i) => {
      p.y += p.vy; p.sw += .012; p.x += Math.sin(p.sw) * .5 * devicePixelRatio; p.rot += p.vr;
      if (p.y > H + 20) ps[i] = mk(true);
      x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.globalAlpha = p.a; x.fillStyle = p.col;
      x.beginPath(); x.ellipse(0, 0, p.r, p.r * .55, 0, 0, 6.28); x.fill(); x.restore();
    });
    requestAnimationFrame(loop);
  })();
}
