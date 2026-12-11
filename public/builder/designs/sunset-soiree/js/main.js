/* Sunset soirée: the motion */
(() => {
  'use strict';
  const C = window.INVITE;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ── The couple's words and dates, from the settings ── */
  const tz = C.timezone || 'Asia/Kolkata';
  const fmt = (iso, o) => { const x = new Date(iso); return iso && !isNaN(x) ? new Intl.DateTimeFormat('en-GB', { timeZone: tz, ...o }).format(x) : ''; };
  const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clock = iso => { const t = fmt(iso, { hour: 'numeric', minute: '2-digit', hour12: true }); return t.replace(':00', '').toLowerCase(); };
  const ymd = iso => fmt(iso, { year: 'numeric', month: '2-digit', day: '2-digit' });
  C.events = (C.events || []).filter(e => e && e.name && e.start).sort((a, b) => new Date(a.start) - new Date(b.start));
  const days = (() => {
    const a = (C.events[0] || {}).start || C.start, b = (C.events[C.events.length - 1] || {}).start || C.start;
    const full = { day: 'numeric', month: 'long', year: 'numeric' };
    const same = k => fmt(a, k) === fmt(b, k);
    if (ymd(a) === ymd(b)) return fmt(a, full);
    if (same({ month: 'long', year: 'numeric' })) return `${fmt(a, { day: 'numeric' })} ${new Date(b) - new Date(a) < 2 * 864e5 ? '&' : 'to'} ${fmt(b, full)}`;
    return `${fmt(a, { day: 'numeric', month: 'short' })} to ${fmt(b, full)}`;
  })();
  const made = {
    days: [days, C.town].filter(Boolean).join(' · '),
    mainDay: [fmt(C.start, { weekday: 'long' }), fmt(C.start, { day: 'numeric', month: 'long', year: 'numeric' }), C.town].filter(Boolean).join(' · '),
    d: fmt(C.start, { day: 'numeric' }), m: fmt(C.start, { month: 'long' }), y: fmt(C.start, { year: 'numeric' })
  };
  $$('[data-t]').forEach(el => {
    const k = el.dataset.t, v = k[0] === '@' ? made[k.slice(1)] : k.split('.').reduce((o, p) => o?.[p], C);
    el.textContent = v || ''; if (!v) el.hidden = true;
  });

  // Letters into spans, word by word so a name never breaks in the middle (the word stays readable to screen readers)
  function split(el) {
    const text = el.textContent;
    el.setAttribute('aria-label', text);
    el.textContent = '';
    text.trim().split(/\s+/).forEach((word, i) => {
      if (i) el.append(' ');
      const w = mk('span', 'wd'); w.setAttribute('aria-hidden', 'true');
      for (const ch of word) { const s = mk('span', 'ch'); s.textContent = ch; w.appendChild(s); }
      el.appendChild(w);
    });
    return $$('.ch', el);
  }
  $$('.split').forEach(split);
  // long names step down in size until the longest word fits its line
  const fitNames = () => $$('.cover-names, .booth-name, .ann-names, .poster-names, .hero-title').forEach(el => {
    el.style.fontSize = '';
    const room = Math.min(el.parentElement.clientWidth, innerWidth) - 24, wide = Math.max(0, ...$$('.wd, .poster-names span, .hw', el).map(w => w.scrollWidth));
    if (wide > room && room > 0) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * room / wide) + 'px';
  });
  fitNames(); document.fonts && document.fonts.ready.then(fitNames);

  /* ── Guest name ─────────────────────────────────── */
  const to = new URLSearchParams(location.search).get('to');
  if (to && to.trim()) { const d = $('#dear'); d.textContent = 'Dear ' + to.trim().slice(0, 40) + ','; d.hidden = false; }

  /* ── Build photo booths ─────────────────────────── */
  const ZOOM = [1, 1.45, 2.1];
  function frame(a, za, b, zb) {
    const f = mk('div', 'frame');
    const img = (p, z) => `<img src="${esc(p.photo)}" alt="" decoding="async" style="--x:50%;--y:${p.look ?? 30}%;--z:${z}">`;
    f.innerHTML = `<div class="card"><div class="face front"><div class="pan">${img(a, za)}</div><div class="dev"></div></div><div class="face back">${img(b, zb)}</div></div>`;
    return f;
  }
  // the paper props that pop up around each grid: left / top in % of the scene (dleft / dtop on a computer), w in vw, r = tilt
  const PROPS = {
    groom: [{ p: 'moustache', left: 2, top: 9, w: 30, r: -14 }, { p: 'bowtie', left: 74, top: 56, w: 24, r: 12 }, { p: 'bubble-gold', left: 50, top: 2, w: 30, r: 8, say: C.photoBooth.groomSays }],
    bride: [{ p: 'crown', left: 4, top: 7, w: 28, r: -12 }, { p: 'lips', left: 74, top: 55, w: 24, r: 14 }, { p: 'bubble-pink', left: 50, top: 2, w: 30, r: 8, say: C.photoBooth.brideSays }],
    together: [{ p: 'glasses', left: 2, top: 8, w: 30, r: -12 }, { p: 'ring', left: 78, top: 50, w: 18, r: 14, dleft: 84, dtop: 60 }, { p: 'heart', left: 2, top: 54, w: 20, r: -10, dleft: 64, dtop: 66 }, { p: 'bubble-gold', left: 46, top: 1.5, w: 33, r: 8, say: C.photoBooth.togetherSays }]
  };
  const SHOTS = { groom: (C.groomPhotos || []).filter(p => p && p.photo), bride: (C.bridePhotos || []).filter(p => p && p.photo), together: (C.couplePhotos || []).filter(p => p && p.photo) };
  const anyShot = [...SHOTS.together, ...SHOTS.bride, ...SHOTS.groom];
  // a booth with no photos of its own is left out; with no photos at all the whole booth goes
  $$('.booth').forEach(sec => { if (!SHOTS[sec.dataset.booth].length) sec.remove(); });
  if (!anyShot.length) $('#machine').remove();
  $$('.booth').forEach(sec => {
    const photos = SHOTS[sec.dataset.booth];
    const n = photos.length;
    const wrap = $('.strips', sec);
    for (let c = 0; c < 3; c++) {
      const strip = mk('div', 'strip');
      for (let r = 0; r < 3; r++) {
        const f = frame(photos[(c + r) % n], ZOOM[(r + 2 * c) % 3], photos[(c + r + 1) % n], ZOOM[(r + 2 * c + 1) % 3]);
        f.dataset.d = c + r; // diagonal index for the flip wave
        strip.appendChild(f);
      }
      strip.appendChild(mk('span', 'strip-stamp', [`${esc([...C.groom][0])} ♥ ${esc([...C.bride][0])}`, fmt(C.start, { day: '2-digit', month: '2-digit', year: '2-digit' }).replace(/\//g, ' · '), esc((C.title.big || '').toUpperCase())][c]));
      wrap.appendChild(strip);
    }
    // paper props on sticks
    const props = mk('div', 'props');
    props.setAttribute('aria-hidden', 'true');
    (PROPS[sec.dataset.booth] || []).forEach(q => {
      const d = mk('div', 'prop' + (q.say ? ' says' : ''));
      d.style.cssText = `--l:${q.left}%;--t:${q.top}%;--dl:${q.dleft ?? q.left}%;--dt:${q.dtop ?? q.top}%;--pw:${q.w}vw;--r:${q.r}deg`;
      d.dataset.r = q.r;
      d.innerHTML = `<div class="prop-wob"><img src="img/prop-${q.p}.webp" alt="" decoding="async">${'say' in q && q.say ? `<b>${esc(q.say)}</b>` : ''}</div>`;
      props.appendChild(d);
    });
    sec.insertBefore(props, $('.scene-flash', sec));
    // pop-out polaroid: the cut-out breaks out of the frame
    const po = (C.popOut || {})[sec.dataset.booth];
    if (po && po.photo) {
      const pop = mk('div', 'pop');
      pop.setAttribute('aria-hidden', 'true');
      pop.innerHTML = `<div class="pop-win" style="--x:50%;--y:30%">
        <div class="pop-photo"><img src="${esc(po.photo)}" alt="" decoding="async"></div>
        <div class="pop-dev"></div>
        ${po.cutout ? `<img class="pop-cut" src="${esc(po.cutout)}" alt="" decoding="async">` : ''}
      </div><p class="pop-cap">${esc([...C.groom][0])} &hearts; ${esc([...C.bride][0])}</p>`;
      sec.insertBefore(pop, props);
    }
  });

  /* ── Machine: tiny strip that prints out of the slot ── */
  if (anyShot.length) $('.m-strip').innerHTML = [SHOTS.groom[0], SHOTS.bride[1] || SHOTS.bride[0], SHOTS.together[0]].map(p => p || anyShot[0])
    .map(p => `<i style="background-image:url('${esc(p.photo)}');background-position:50% 30%"></i>`).join('');
  if ($('.m-bulbs')) $('.m-bulbs').innerHTML = Array.from({ length: 14 }, (_, i) => `<i style="--i:${i}"></i>`).join('');

  /* ── Quote, dress, hashtag, events from config ──── */
  const qLines = [C.quote.line1, C.quote.line2, C.quote.line3].filter(Boolean).map(l => esc(l).split(' '));
  if (!qLines.length) { $('#quote').remove(); qLines.push(['']); }
  qLines[0][0] = '<span class="qm">\u201C</span>' + qLines[0][0];
  qLines[qLines.length - 1][qLines[qLines.length - 1].length - 1] += '<span class="qm">\u201D</span>';
  if ($('#quoteText')) $('#quoteText').innerHTML = qLines.map(ws => `<span class="ql">${ws.map(w => `<span class="qw">${w}</span>`).join(' ')}</span>`).join('');
  $('#dressTitle').innerHTML = [C.dress.title1, C.dress.title2].filter(Boolean).map(w => `<span class="dw shimmer">${esc(w)}</span>`).join('');
  $('#dressLine').textContent = C.dress.line || '';
  $('#swatches').innerHTML = (C.dress.colours || []).filter(c => c && c.colour).map(c => `<i style="--c:${esc(c.colour)}"></i>`).join('');
  if (!C.dress.title1 && !C.dress.title2 && !C.dress.line) $('#dress').remove();

  const ICONS = {
    henna: '<path d="M16 48 L40 18 Q45 13 50 18 Q55 23 50 28 Z"/><path d="M16 48 l-6 6"/><path d="M27 35 l7 7 M33 28 l7 7"/><path d="M8 30 q6 -6 10 0 q3 5 -3 6"/><circle cx="50" cy="44" r="2"/><circle cx="56" cy="52" r="1.5"/><circle cx="44" cy="54" r="1.5"/>',
    church: '<path d="M32 4 v12 M26 9 h12"/><path d="M14 58 V32 L32 18 L50 32 V58 Z"/><path d="M27 58 v-9 a5 5 0 0 1 10 0 v9"/><circle cx="32" cy="34" r="4"/><path d="M8 58 h48"/>',
    glasses: '<g transform="rotate(-14 24 34)"><path d="M18 14 h12 l-1.5 17 a4.5 4.5 0 0 1 -9 0 Z"/><path d="M24 35.5 v14 M19 49.5 h10"/></g><g transform="rotate(14 40 34)"><path d="M34 14 h12 l-1.5 17 a4.5 4.5 0 0 1 -9 0 Z"/><path d="M40 35.5 v14 M35 49.5 h10"/></g><path d="M32 3 v6 M25 6 l3 4 M39 6 l-3 4"/>'
  };
  const PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>';
  const CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
  const gstamp = iso => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const calLink = e => 'https://calendar.google.com/calendar/render?action=TEMPLATE'
    + '&text=' + encodeURIComponent(`${e.name} · ${C.groom} & ${C.bride}`)
    + '&dates=' + gstamp(e.start) + '/' + gstamp(e.end || +new Date(e.start) + 3 * 36e5)
    + '&location=' + encodeURIComponent(e.venue || C.town || '')
    + '&details=' + encodeURIComponent([C.dress.heading, [C.dress.title1, C.dress.title2].filter(Boolean).join(' ')].filter(Boolean).join(': '));
  const items = $('#tlItems');
  C.events.forEach((e, i) => {
    if (i && ymd(e.start) === ymd(C.events[i - 1].start)) items.appendChild(mk('p', 'tl-follow', 'followed by'));
    const ev = mk('article', 'ev');
    ev.dataset.i = i;
    ev.innerHTML = `<span class="ev-dot"></span><div class="ev-card">
      ${e.photo ? `<div class="ev-paint"><img src="${esc(e.photo)}" alt="" loading="lazy" decoding="async"></div>` : ''}
      <div class="ev-top"><div><p class="ev-tod">${esc(e.mood)}</p><p class="ev-day">${fmt(e.start, { weekday: 'long' })} · ${fmt(e.start, { day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
      <svg class="ev-icon" viewBox="0 0 64 64" aria-hidden="true">${ICONS[e.icon] || ICONS.glasses}</svg></div>
      <h3 class="ev-name">${esc(e.name)}</h3>
      <p class="ev-time">${[clock(e.start), e.end && clock(e.end)].filter(Boolean).join(' – ')}</p>
      <p class="ev-venue">${esc(e.venue)}</p>
      <div class="ev-actions">
        ${e.map ? `<a class="btn solid" target="_blank" rel="noopener" href="${esc(e.map)}">${PIN}Directions</a>` : ''}
        <a class="btn" target="_blank" rel="noopener" href="${calLink(e)}">${CAL}Save the date</a>
      </div></div>`;
    items.appendChild(ev);
  });
  // disco ball over the last party of the list, with light flecks drifting across it
  const party = C.events.map(e => e.icon).lastIndexOf('glasses');
  const ev2 = party < 0 ? null : $(`.ev[data-i="${party}"]`);
  replyForm($('#replyBox'), { rsvp: C.rsvp, events: C.events.map(e => e.name) });
  if (ev2) {
    const disco = mk('div', 'disco');
    disco.setAttribute('aria-hidden', 'true');
    disco.innerHTML = '<div class="disco-swing"><img src="img/disco.webp" alt="" decoding="async">'
      + Array.from({ length: 6 }, (_, i) => `<i class="glint" style="--i:${i}"></i>`).join('') + '</div>';
    ev2.appendChild(disco);
    const fl = mk('div', 'flecks');
    fl.setAttribute('aria-hidden', 'true');
    const FC = ['#fbf1e6', '#f6c9b0', '#efc1c6', '#e6c27f'];
    fl.innerHTML = Array.from({ length: 22 }, () => {
      const sz = 3 + Math.random() * 5;
      return `<i style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${sz}px;height:${sz}px;background:${FC[Math.floor(Math.random() * 4)]};animation-delay:${-Math.random() * 6}s;animation-duration:${4 + Math.random() * 4}s"></i>`;
    }).join('');
    $('.ev-card', ev2).prepend(fl);
  }
  /* ── Fairy lights (drawn to the section's real width) ── */
  const SVGNS = 'http://www.w3.org/2000/svg';
  function drawFairy(host) {
    const W = Math.max(320, host.clientWidth), H = 110;
    const spans = W < 700 ? 2 : Math.round(W / 420);
    const seg = W / spans, sag = W < 700 ? 44 : 56;
    let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs><radialGradient id="fg${host.dataset.k}"><stop offset="0" stop-color="#ffe7a8" stop-opacity=".95"/><stop offset=".35" stop-color="#ffc062" stop-opacity=".45"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient></defs>`;
    let bulbs = '', wire = '';
    for (let k = 0; k < spans; k++) {
      const x0 = k * seg, x1 = x0 + seg, y0 = 6, cy = y0 + sag * 2;
      wire += `M${x0} ${y0} Q${x0 + seg / 2} ${cy} ${x1} ${y0} `;
      const n = Math.max(7, Math.round(seg / 30));
      for (let i = 1; i < n; i++) {
        const t = i / n, x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (x0 + seg / 2) + t * t * x1;
        const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y0;
        const c = ['#ffe4b8', '#f6c9b0', '#fbf1e6', '#efc1c6', '#e6c27f'][(i + k) % 5];
        bulbs += `<g class="bulb" style="--d:${((i * 37 + k * 11) % 23) / 10}s" transform="translate(${x.toFixed(1)} ${(y + 3).toFixed(1)})"><circle class="halo" r="15" fill="url(#fg${host.dataset.k})"/><rect x="-2" y="-3" width="4" height="4" rx="1" fill="#b48a4a"/><ellipse class="glass" cy="5" rx="3.6" ry="5.2" fill="${c}"/></g>`;
      }
    }
    host.innerHTML = svg + `<path d="${wire}" fill="none" stroke="#233158" stroke-width="1.4" opacity=".85"/>` + bulbs + '</svg>';
  }
  const fairies = $$('.fairy');
  fairies.forEach((f, i) => { f.dataset.k = i; drawFairy(f); });

  /* ── Sky lanterns rising behind the closing poster ── */
  const LAN = [[8, 46, 19, 0], [22, 30, 25, -6], [36, 58, 17, -11], [58, 34, 23, -3], [72, 52, 20, -14], [86, 28, 27, -8], [48, 22, 30, -17], [14, 24, 28, -12], [92, 40, 21, -1]];
  $('.lanterns').innerHTML = LAN.map(([l, w, d, dl]) =>
    `<i class="lan" style="left:${l}%;--lw:${w}px;animation-duration:${d}s;animation-delay:${dl}s;${w < 30 ? 'filter:blur(1px);opacity:.75' : ''}"><img src="img/lantern.webp" alt=""></i>`).join('');

  $$('.ev-icon').forEach(svg => $$('path, circle', svg).forEach(p => p.setAttribute('pathLength', '1')));

  /* ── Cover & opening ────────────────────────────── */
  const song = $('#song'), musicBtn = $('#music');
  if (C.music) song.src = C.music;

  /* ── Sound effects (made in Web Audio, follow the music button) ── */
  let ac = null, master = null;
  function audioInit() {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = .55; master.connect(ac.destination);
    } catch (e) { ac = null; }
  }
  const sfxOn = () => ac && (!C.music || !song.paused) && ac.state === 'running';
  function noise(dur) {
    const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = b; return src;
  }
  function env(g, t, peak, a, r) {
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + r);
  }
  const lastPlay = {};
  const SFX = {
    shutter() {
      const t = ac.currentTime;
      [[0, 4200], [.075, 2400]].forEach(([o, f0]) => {
        const n = noise(.08), f = ac.createBiquadFilter(), g = ac.createGain();
        f.type = 'bandpass'; f.frequency.value = f0; f.Q.value = .9;
        env(g, t + o, .9, .003, .05); n.connect(f).connect(g).connect(master); n.start(t + o); n.stop(t + o + .08);
      });
    },
    chime() {
      const t = ac.currentTime;
      [1568, 2093, 2637, 3136].forEach((fr, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.value = fr; env(g, t + i * .07, .13, .005, .9);
        o.connect(g).connect(master); o.start(t + i * .07); o.stop(t + i * .07 + 1);
      });
    },
    pop() {
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(110, t + .12);
      env(g, t, .8, .004, .14); o.connect(g).connect(master); o.start(t); o.stop(t + .2);
      const n = noise(.06), f = ac.createBiquadFilter(), g2 = ac.createGain();
      f.type = 'lowpass'; f.frequency.value = 1400; env(g2, t, .6, .002, .05);
      n.connect(f).connect(g2).connect(master); n.start(t); n.stop(t + .07);
    },
    whoosh() {
      const t = ac.currentTime, n = noise(.7), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2200, t + .55);
      env(g, t, .35, .25, .4); n.connect(f).connect(g).connect(master); n.start(t); n.stop(t + .7);
    }
  };
  function sfx(name) {
    if (!sfxOn()) return;
    const now = performance.now();
    if (now - (lastPlay[name] || 0) < 120) return;
    lastPlay[name] = now;
    try { SFX[name](); } catch (e) {}
  }
  // play a sound at a point of a scrubbed timeline, only when scrolling down
  const cue = (tl, name, at) => tl.call(() => { if (tl.scrollTrigger && tl.scrollTrigger.direction === 1) sfx(name); }, null, at);
  const coverIn = gsap.timeline({ delay: .2 })
    .from('.cover-kicker, .cover-dear', { y: 16, opacity: 0, duration: .8, ease: 'power2.out' })
    .from('.cover-names .ch', { yPercent: 110, opacity: 0, rotate: 8, stagger: .045, duration: .8, ease: 'back.out(1.6)' }, '-=.4')
    .from('.cover-names i', { scale: 0, opacity: 0, duration: .7, ease: 'back.out(2)' }, '-=.6')
    .from('.cover-date, .cover-btn, .cover-sound', { y: 16, opacity: 0, stagger: .12, duration: .7, ease: 'power2.out' }, '-=.3');

  const heroIn = gsap.timeline({ paused: true })
    .from('.hero-pre, .hero-names, .hero-kicker', { y: 14, opacity: 0, stagger: .18, duration: .7, ease: 'power2.out' })
    .from('.hw1', { yPercent: 60, opacity: 0, scale: .8, duration: 1, ease: 'expo.out' }, '-=.3')
    .from('.hw3', { yPercent: 60, opacity: 0, scale: .8, duration: 1, ease: 'expo.out' }, '-=.55')
    .from('.hero-sub, .scroll-cue', { y: 14, opacity: 0, stagger: .15, duration: .7 }, '-=.5');

  function setMusic(on) {
    musicBtn.classList.toggle('off', !on);
    musicBtn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
  }
  musicBtn.addEventListener('click', () => {
    if (song.paused) { song.play().catch(() => {}); setMusic(true); if (ac && ac.state === 'suspended') ac.resume(); } else { song.pause(); setMusic(false); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !song.paused) { song.pause(); song.dataset.resume = '1'; }
    else if (!document.hidden && song.dataset.resume) { delete song.dataset.resume; song.play().catch(() => {}); }
  });

  $('#openBtn').addEventListener('click', () => {
    song.volume = .85;
    audioInit();
    if (ac && ac.state === 'suspended') ac.resume();
    if (C.music) song.play().then(() => setMusic(true)).catch(() => setMusic(false));
    musicBtn.hidden = !C.music;
    coverIn.progress(1);
    gsap.timeline()
      .to('#flash', { opacity: 1, duration: .35, ease: 'power2.in' })
      .add(() => {
        $('#cover').remove();
        document.body.classList.remove('locked');
        ScrollTrigger.refresh();
        heroIn.play();
      })
      .to('#flash', { opacity: 0, duration: 1.1, ease: 'power2.out' })
      .from('.music', { scale: 0, duration: .5, ease: 'back.out(2)' }, '-=.6');
  }, { once: true });

  /* ── Hero → flash ───────────────────────────────── */
  gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', anticipatePin: 1, end: '+=100%', pin: true, scrub: .35 } })
    .to('.scroll-cue', { opacity: 0, duration: .2 }, 0)
    .to('.hw1', { xPercent: -18, duration: 1 }, 0)
    .to('.hw3', { xPercent: 18, duration: 1 }, 0)
    .to('.hero-inner', { scale: 1.25, duration: 1 }, 0)
    .fromTo('#hero .scene-flash', { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: .45, ease: 'power2.in' }, .55);

  /* ── Machine: curtain, 3-2-1, strip, zoom in ───── */
  if ($('#machine')) {
    const sec = $('#machine');
    const [flashIn, flashOut] = $$('.scene-flash', sec);
    const nums = $$('.m-count span', sec);
    gsap.set(nums, { opacity: 0, scale: 1.8 });
    gsap.set('.m-strip', { yPercent: -102 });
    const tl = gsap.timeline({
      defaults: { ease: 'power3.out' },
      scrollTrigger: { trigger: sec, start: 'top top', end: '+=230%', pin: true, scrub: .4, anticipatePin: 1 }
    });
    tl.from('.machine', { yPercent: 18, scale: .82, opacity: 0, duration: 1 }, 0)
      .from('.machine-kicker', { y: 20, opacity: 0, duration: .6 }, .3)
      .to('.m-cl', { scaleX: .16, skewY: 2, duration: 1.1, ease: 'power2.inOut' }, 1.1)
      .to('.m-cr', { scaleX: .16, skewY: -2, duration: 1.1, ease: 'power2.inOut' }, 1.1)
      .to('.m-glow', { opacity: 1, duration: 1 }, 1.3);
    cue(tl, 'whoosh', 1.1);
    nums.forEach((n, i) => {
      const at = 2.4 + i * .7;
      tl.to(n, { opacity: 1, scale: 1, duration: .25, ease: 'back.out(2)' }, at)
        .to(n, { opacity: 0, scale: .6, duration: .15, ease: 'power1.in' }, at + .4)
        .fromTo('.m-flash', { opacity: 0 }, { opacity: 1, duration: .05, ease: 'none' }, at + .5)
        .to('.m-flash', { opacity: 0, duration: .18, ease: 'power1.out' }, at + .55);
      cue(tl, 'shutter', at + .5);
    });
    tl.to('.m-strip', { yPercent: 0, duration: 1.2, ease: 'power1.inOut' }, 4.6)
      .from('.machine-line', { y: 16, opacity: 0, scale: .8, duration: .6, ease: 'back.out(2)' }, 4.7)
      .to('.machine-kicker, .machine-line', { opacity: 0, duration: .4 }, 6.1)
      .to('.machine', { scale: 7.5, duration: 1.4, ease: 'power2.in' }, 6.1)
      .to('.m-flash', { opacity: 1, duration: .5, ease: 'power1.in' }, 6.9)
      .fromTo(flashOut, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: .5, ease: 'power2.in' }, 7.1);
    cue(tl, 'chime', 4.7);
  }

  /* ── Entry flashes clear while each scene scrolls in ── */
  $$('.scene-flash.in').forEach(f => {
    gsap.fromTo(f, { opacity: 1 }, { opacity: 0, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: f.closest('section'), start: 'top 92%', end: 'top 20%', scrub: true } });
  });

  /* ── Booth scenes ───────────────────────────────── */
  $$('.booth').forEach(sec => {
    const strips = $$('.strip', sec);
    const frames = $$('.frame', sec);
    const devs = frames.map(f => $('.dev', f));
    const pans = frames.map(f => $('.pan', f));
    const byDiag = [...frames].sort((a, b) => a.dataset.d - b.dataset.d).map(f => $('.card', f));
    const chars = $$('.booth-name .ch, .booth-name i', sec);
    const [flashIn, flashOut] = $$('.scene-flash', sec);
    gsap.set(strips, { rotation: i => [-2.5, 1.5, 2.5][i] });

    const tl = gsap.timeline({
      defaults: { ease: 'power3.out' },
      scrollTrigger: { trigger: sec, start: 'top top', end: '+=300%', pin: true, scrub: .4, anticipatePin: 1 }
    });
    const props = $$('.prop', sec);
    const pop = $('.pop', sec);
    if (pop) gsap.set(pop, { xPercent: -50, yPercent: -50 });
    const cut = $('.pop-cut', sec);
    tl.to($('.rays', sec), { rotation: 90, duration: 9.2, ease: 'none' }, 0)
      .from(strips, { yPercent: 140, rotation: i => [-16, 8, 16][i], duration: 1.1, stagger: .16 }, .1)
      .to(devs, { opacity: 0, duration: .45, stagger: .17, ease: 'power2.out' }, 1.1)
      .from(pans, { scale: 1.3, duration: .7, stagger: .17 }, 1.1)
      .from($('.booth-kicker', sec), { y: 18, opacity: 0, duration: .5 }, 2.7)
      .from(chars, { yPercent: 115, opacity: 0, rotate: 10, duration: .6, stagger: .05, ease: 'back.out(1.7)' }, 2.85)
      .from(props, { scale: 0, rotation: -45, opacity: 0, transformOrigin: '50% 100%', duration: .6, stagger: .22, ease: 'back.out(2.2)' }, 2.1)
      .to(byDiag, { rotationY: 180, duration: .9, stagger: .13, ease: 'power2.inOut' }, 4.3)
      .to($('.strips', sec), { scale: 1.04, duration: 1.6, ease: 'sine.inOut' }, 4.3);
    // the pop-out polaroid: with a cut-out the person steps out of the frame, without one the polaroid itself springs forward
    if (pop) tl
      .to([$('.strips', sec), $('.booth-label', sec)], { opacity: .18, scale: .9, duration: .6, ease: 'power2.inOut' }, 6)
      .to(props, { y: (i, el) => (parseFloat(el.style.getPropertyValue('--t')) < 30 ? -40 : 40), opacity: .5, duration: .6 }, 6)
      .from(pop, { scale: 1.6, rotation: -14, opacity: 0, duration: .6, ease: 'back.out(1.6)' }, 6.1)
      .to($('.pop-dev', sec), { opacity: 0, duration: .6, ease: 'power2.out' }, 6.6)
      .to(pop, { rotation: 2, scale: cut ? 1 : 1.12, duration: 1.2, ease: 'sine.inOut' }, 7.1);
    if (pop && cut) tl.to(cut, { opacity: 1, duration: .05 }, 7.1)
      .to(cut, { scale: 1.32, duration: .8, ease: 'back.out(1.8)' }, 7.1)
      .to($('.pop-photo img', sec), { filter: 'brightness(.72) saturate(.85)', duration: .6 }, 7.1);
    tl.fromTo(flashOut, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: .7, ease: 'power2.in' }, 8.5);
    cue(tl, 'shutter', 1.1);
    cue(tl, 'chime', 2.1);
    if (pop) { cue(tl, 'shutter', 6.1); cue(tl, 'pop', 7.1); }
  });

  /* ── Quote ──────────────────────────────────────── */
  if ($('#quote')) gsap.timeline({ scrollTrigger: { trigger: '#quote', start: 'top top', end: '+=150%', pin: true, scrub: .35, anticipatePin: 1 } })
    .from('.qw', { opacity: 0, scale: 1.7, y: 30, filter: 'blur(10px)', duration: .7, stagger: .32, ease: 'power3.out' }, .3)
    .to({}, { duration: 1 })
    .to('.quote-text', { yPercent: -30, opacity: 0, duration: 1, ease: 'power2.in' })
    .to('.quote-bg', { opacity: 0, duration: 1 }, '<');

  /* ── Sky: sunset → dusk → starlight ─────────────── */
  gsap.timeline({ scrollTrigger: { trigger: '#announce', start: 'top bottom', end: 'bottom center', scrub: true } })
    .to('.sky-dusk', { opacity: 1, ease: 'none' }, 0);
  gsap.timeline({ scrollTrigger: { trigger: '#count', start: 'top 55%', endTrigger: '#events', end: 'top 25%', scrub: true } })
    .to('.sky-night', { opacity: 1, ease: 'none' }, 0)
    .to('#stars', { opacity: 1, ease: 'none', onUpdate() { starsOn = this.progress() > .01; } }, 0)
    .to('#moon', { opacity: 1, ease: 'none' }, .4)
    .fromTo('#moon', { yPercent: 60 }, { yPercent: 0, ease: 'none' }, 0);


  /* ── Announce ───────────────────────────────────── */
  gsap.timeline({ scrollTrigger: { trigger: '#announce', start: 'top 62%', toggleActions: 'play none none reverse' } })
    .from('.a1', { y: 20, opacity: 0, duration: .8, ease: 'power2.out' })
    .from('.a2', { y: 20, opacity: 0, duration: .8, ease: 'power2.out' }, '-=.5')
    .from('.rings img', { y: -120, scale: .4, rotation: -35, opacity: 0, duration: 1.2, ease: 'back.out(1.5)' }, '-=.3')
    .from('.rings', { '--glow': 0, duration: 1 }, '-=.5')
    .from('.rings .glint', { scale: 0, opacity: 0, stagger: .15, duration: .4, ease: 'back.out(3)' }, '-=.6')
    .from('.ann-names .ch, .ann-names i', { yPercent: 110, opacity: 0, rotate: 8, stagger: .04, duration: .7, ease: 'back.out(1.6)' }, '-=.4')
    .from('.ann-date', { y: 14, opacity: 0, duration: .6 }, '-=.3');

  /* ── Countdown ──────────────────────────────────── */
  const target = new Date(C.start).getTime();
  const units = { d: $('[data-u="d"]'), h: $('[data-u="h"]'), m: $('[data-u="m"]'), s: $('[data-u="s"]') };
  function tick() {
    let t = Math.max(0, target - Date.now());
    const v = { d: Math.floor(t / 864e5), h: Math.floor(t / 36e5) % 24, m: Math.floor(t / 6e4) % 60, s: Math.floor(t / 1e3) % 60 };
    for (const k in v) {
      const txt = String(v[k]).padStart(2, '0');
      if (units[k].textContent !== txt) {
        units[k].textContent = txt;
        if (!reduce) gsap.fromTo(units[k], { yPercent: -35, opacity: .2 }, { yPercent: 0, opacity: 1, duration: .45, ease: 'power2.out' });
      }
    }
  }
  tick(); setInterval(tick, 1000);
  gsap.from('.count-kicker, .cbox', { y: 30, opacity: 0, stagger: .1, duration: .8, ease: 'power3.out',
    scrollTrigger: { trigger: '#count', start: 'top 75%', toggleActions: 'play none none reverse' } });

  /* ── Events ─────────────────────────────────────── */
  gsap.from('.events-head > *', { y: 30, opacity: 0, stagger: .15, duration: .9, ease: 'power3.out',
    scrollTrigger: { trigger: '.events-head', start: 'top 75%', toggleActions: 'play none none reverse' } });
  gsap.timeline({ scrollTrigger: { trigger: '.timeline', start: 'top 60%', end: 'bottom 60%', scrub: .5 } })
    .to('.tl-fill', { scaleY: 1, ease: 'none' }, 0)
    .to('.tl-orb', { top: '100%', ease: 'none' }, 0);
  $$('.ev').forEach((ev, i) => {
    const icon = $$('.ev-icon path, .ev-icon circle', ev);
    gsap.set(icon, { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.timeline({ scrollTrigger: { trigger: ev, start: 'top 78%', toggleActions: 'play none none reverse' } })
      .from($('.ev-card', ev), { x: 60, opacity: 0, rotate: 3, duration: .9, ease: 'power3.out' })
      .fromTo($('.ev-paint img', ev), { clipPath: 'circle(0% at 50% 55%)', filter: 'blur(10px) saturate(.4)', scale: 1.12 },
        { clipPath: 'circle(75% at 50% 55%)', filter: 'blur(0px) saturate(1)', scale: 1, duration: 1.6, ease: 'power2.out' }, '<.2')
      .from($('.ev-dot', ev), { scale: 0, duration: .5, ease: 'back.out(3)' }, '<.1')
      .from($$('.ev-tod, .ev-day, .ev-name, .ev-time, .ev-venue, .btn', ev), { y: 14, opacity: 0, stagger: .07, duration: .55 }, '<.25')
      .to(icon, { strokeDashoffset: 0, duration: 1.2, stagger: .08, ease: 'power2.inOut' }, '<');
  });
  if ($('.tl-follow')) gsap.from('.tl-follow', { scale: .6, opacity: 0, duration: .7, ease: 'back.out(2)',
    scrollTrigger: { trigger: '.tl-follow', start: 'top 80%', toggleActions: 'play none none reverse' } });

  /* ── Disco ball drops in over the party ───────── */
  if ($('.disco')) {
    gsap.timeline({ scrollTrigger: { trigger: ev2, start: 'top 82%', toggleActions: 'play none none reverse',
        onEnter: () => { sfx('pop'); setTimeout(() => sfx('chime'), 260); } } })
      .from('.disco', { y: -320, opacity: 0, duration: .9, ease: 'power3.out' })
      .from('.disco-swing', { rotation: 28, duration: 1.8, ease: 'elastic.out(1, .35)' }, '<.2')
      .add(() => $('.disco').classList.add('live'));
  }

  /* ── Fairy lights switch on bulb by bulb ────────── */
  function wireFairy(host) {
    const bulbs = $$('.bulb', host);
    gsap.set(bulbs, { opacity: .18 });
    host._st && host._st.kill();
    host._st = gsap.to(bulbs, { opacity: 1, stagger: { each: .08, from: 'center' }, ease: 'none',
      scrollTrigger: { trigger: host, start: 'top 92%', end: 'top 35%', scrub: .4,
        onLeave: () => host.classList.add('on'), onEnterBack: () => host.classList.remove('on') } }).scrollTrigger;
    gsap.from(host, { y: -40, opacity: 0, duration: 1, ease: 'power2.out', scrollTrigger: { trigger: host, start: 'top 95%', toggleActions: 'play none none reverse' } });
  }
  fairies.forEach(wireFairy);
  let fwW = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === fwW) return; fwW = window.innerWidth;
    fairies.forEach(f => { drawFairy(f); wireFairy(f); });
  });

  // lanterns only drift while the close is on screen
  new IntersectionObserver(es => es.forEach(e => $('.lanterns').classList.toggle('lit', e.isIntersecting)), { threshold: .05 }).observe($('#close'));

  /* ── Dress ──────────────────────────────────────── */
  if ($('#dress')) gsap.timeline({ scrollTrigger: { trigger: '#dress', start: 'top 65%', toggleActions: 'play none none reverse' } })
    .from('#dress .eyebrow', { y: 14, opacity: 0, duration: .6 })
    .from('.dw', { rotationX: -90, yPercent: 40, opacity: 0, transformOrigin: '50% 100%', stagger: .2, duration: .9, ease: 'back.out(1.6)' }, '-=.2')
    .from('.swatches i', { scale: 0, y: 20, stagger: .07, duration: .5, ease: 'back.out(3)' }, '-=.4')
    .from('.dress-line', { y: 14, opacity: 0, duration: .6 }, '-=.2');

  /* ── Reply ──────────────────────────────────────── */
  gsap.from('.reply > .eyebrow, .reply-title, .reply-note', { y: 24, opacity: 0, stagger: .12, duration: .8, ease: 'power3.out',
    scrollTrigger: { trigger: '#reply', start: 'top 75%', toggleActions: 'play none none reverse' } });

  /* ── Close ──────────────────────────────────────── */
  gsap.timeline({ scrollTrigger: { trigger: '#close', start: 'top 60%', toggleActions: 'play none none reverse' } })
    .from('.close-line', { y: 20, opacity: 0, duration: .8 })
    .from('.poster', { y: 70, opacity: 0, scale: .92, duration: 1.1, ease: 'expo.out' }, '-=.4')
    .from('.poster-kicker, .poster-names span, .poster-names i, .poster-are, .poster-date, .poster-place', { y: 22, opacity: 0, stagger: .12, duration: .7, ease: 'power3.out' }, '-=.7')
    .from('.close-stage', { opacity: 0, scale: .6, duration: 1.2 }, '<')
    .from('.hashtag', { opacity: 0, letterSpacing: '.5em', duration: 1 }, '-=.3');

  /* ── Canvases: gold dust, stars, fireworks ──────── */
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  function fit(cv) {
    const r = cv.getBoundingClientRect();
    cv.width = Math.round(r.width * DPR); cv.height = Math.round(r.height * DPR);
  }

  // gold dust, always on, very light
  const dust = $('#dust'), dx = dust.getContext('2d');
  let motes = [];
  function seedDust() {
    fit(dust);
    const n = window.innerWidth < 600 ? 20 : 40;
    motes = Array.from({ length: n }, () => ({
      x: Math.random() * dust.width, y: Math.random() * dust.height,
      r: (Math.random() * 1.5 + .5) * DPR, v: (Math.random() * .25 + .08) * DPR,
      p: Math.random() * Math.PI * 2, w: Math.random() * .6 + .4
    }));
  }

  // stars, only drawn once the night sky is showing
  const stars = $('#stars'), sx = stars.getContext('2d');
  let starList = [];
  function seedStars() {
    fit(stars);
    starList = Array.from({ length: window.innerWidth < 600 ? 120 : 220 }, () => ({
      x: Math.random() * stars.width, y: Math.random() * stars.height * .85,
      r: (Math.random() * 1.1 + .3) * DPR, p: Math.random() * Math.PI * 2, s: Math.random() * 1.5 + .5
    }));
  }
  let shoot = null, starsOn = false;

  // fireworks, only while the closing scene is on screen
  const fw = $('#fireworks'), fx = fw.getContext('2d');
  let sparks = [], fwOn = false, nextBurst = 0;
  const FW_COL = ['#f6c9b0', '#efc1c6', '#fbf1e6', '#e6c27f', '#d9cbe6'];
  function burst() {
    const x = fw.width * (.15 + Math.random() * .7), y = fw.height * (.1 + Math.random() * .35);
    const col = FW_COL[Math.floor(Math.random() * FW_COL.length)];
    const n = 46;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, sp = (Math.random() * 1.6 + 1.6) * DPR;
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, col });
    }
  }
  new IntersectionObserver(es => es.forEach(e => { fwOn = e.isIntersecting; }), { threshold: .2 }).observe($('#close'));

  function resize() { seedDust(); seedStars(); fit(fw); }
  resize();
  let rw = window.innerWidth;
  window.addEventListener('resize', () => { if (window.innerWidth !== rw) { rw = window.innerWidth; resize(); } });

  let last = performance.now();
  function frameLoop(now) {
    const dt = Math.min(3, (now - last) / 16.67); last = now;
    // dust
    dx.clearRect(0, 0, dust.width, dust.height);
    for (const m of motes) {
      m.y -= m.v * dt; m.p += .03 * dt;
      m.x += Math.sin(m.p) * .2 * DPR;
      if (m.y < -10) { m.y = dust.height + 10; m.x = Math.random() * dust.width; }
      dx.globalAlpha = (.35 + .45 * Math.sin(m.p * 1.7) ** 2) * m.w;
      dx.fillStyle = '#ffd98a';
      dx.beginPath(); dx.arc(m.x, m.y, m.r, 0, 6.283); dx.fill();
    }
    // stars
    if (starsOn) {
      sx.clearRect(0, 0, stars.width, stars.height);
      for (const s of starList) {
        s.p += .02 * s.s * dt;
        sx.globalAlpha = .35 + .65 * Math.abs(Math.sin(s.p));
        sx.fillStyle = '#fff8e6';
        sx.beginPath(); sx.arc(s.x, s.y, s.r, 0, 6.283); sx.fill();
      }
      if (!shoot && Math.random() < .004 * dt) shoot = { x: Math.random() * stars.width * .7 + stars.width * .2, y: Math.random() * stars.height * .3, t: 0 };
      if (shoot) {
        shoot.t += .025 * dt;
        const len = 120 * DPR, px = shoot.x - shoot.t * 300 * DPR, py = shoot.y + shoot.t * 150 * DPR;
        const g = sx.createLinearGradient(px, py, px + len, py - len / 2);
        g.addColorStop(0, 'rgba(255,248,230,.95)'); g.addColorStop(1, 'rgba(255,248,230,0)');
        sx.globalAlpha = Math.max(0, 1 - shoot.t);
        sx.strokeStyle = g; sx.lineWidth = 1.6 * DPR;
        sx.beginPath(); sx.moveTo(px, py); sx.lineTo(px + len, py - len / 2); sx.stroke();
        if (shoot.t >= 1) shoot = null;
      }
    }
    // fireworks
    if (fwOn || sparks.length) {
      fx.globalCompositeOperation = 'destination-out';
      fx.fillStyle = 'rgba(0,0,0,.22)'; fx.fillRect(0, 0, fw.width, fw.height);
      fx.globalCompositeOperation = 'lighter';
      if (fwOn && now > nextBurst) { burst(); nextBurst = now + 900 + Math.random() * 900; }
      sparks = sparks.filter(p => p.life > 0);
      for (const p of sparks) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .035 * DPR * dt; p.vx *= .985; p.vy *= .985; p.life -= .012 * dt;
        fx.globalAlpha = Math.max(0, p.life); fx.fillStyle = p.col;
        fx.beginPath(); fx.arc(p.x, p.y, 1.6 * DPR, 0, 6.283); fx.fill();
      }
      fx.globalCompositeOperation = 'source-over';
    }
    requestAnimationFrame(frameLoop);
  }
  if (!reduce) requestAnimationFrame(frameLoop);

  // Fonts change line heights; re-measure the pinned scenes once they load.
  if (document.fonts) document.fonts.ready.then(() => { if ($('#cover') || window.scrollY < 10) ScrollTrigger.refresh(); });
})();
