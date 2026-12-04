/* Garden Veil · page behaviour. All wording comes from window.INVITE (js/config.js). */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const C = window.INVITE || {};
  const get = (o, path) => path.split('.').reduce((v, k) => (v && typeof v === 'object' ? v[k] : undefined), o);
  const str = v => (typeof v === 'string' ? v.trim() : '');
  const one = str(get(C, 'couple.one')) || 'Elsa', two = str(get(C, 'couple.two')) || 'Abel';
  const W = C.wedding || {};

  /* ---------- fill the page from the settings ---------- */
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  // read the date as written (it carries the wedding's own time zone), not in the guest's zone
  function ymd(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(str(iso));
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = +m[3];
    return { y, mo, d, dow: DAYS[new Date(Date.UTC(y, mo - 1, d)).getUTCDay()] };
  }
  const pad = n => String(n).padStart(2, '0');
  const day = ymd(W.start);
  const place = str(W.place);
  const town = place.split(/·|,/)[0].trim();
  const dots = day ? `${pad(day.d)} · ${pad(day.mo)} · ${day.y}` : '';

  function setText(el, v) { el.textContent = v; el.hidden = !v; }
  $$('[data-c]').forEach(el => setText(el, str(get(C, el.dataset.c))));
  // two unbreakable halves, so long names wrap as "One" / "& Two" and never mid-name
  $$('[data-names]').forEach(el => {
    el.textContent = '';
    const a = document.createElement('span'); a.className = 'ln'; a.textContent = one;
    const b = document.createElement('span'); b.className = 'ln';
    const amp = document.createElement('i'); amp.textContent = '&';
    b.append(amp, ' ' + two);
    el.append(a, ' ', b);
  });
  $$('[data-one]').forEach(el => { el.textContent = one; });
  $$('[data-two]').forEach(el => { el.textContent = two; });
  $('#names').setAttribute('aria-label', `${one} and ${two}`);
  $$('[data-date]').forEach(el => {
    const k = el.dataset.date;
    const v = !day ? '' : k === 'long' ? `${day.dow} · ${day.d} ${MONTHS[day.mo - 1]} ${day.y}` : k === 'until' ? `until ${dots}` : [dots, town].filter(Boolean).join(' · ');
    setText(el, v);
  });
  document.title = `${one} & ${two}${day ? ` · ${day.d} ${MONTHS[day.mo - 1]} ${day.y}` : ''}`;

  const photo = $('#photo');
  photo.src = str(C.photo) || 'img/couple.jpg';
  photo.alt = `${one} and ${two}`;

  // the day
  const tpl = $('#evTpl'), dress = $('#dress');
  (Array.isArray(C.events) ? C.events : []).forEach(e => {
    if (!e || !(str(e.name) || str(e.time) || str(e.place))) return;
    const a = tpl.content.firstElementChild.cloneNode(true);
    setText($('.ev-time', a), str(e.time));
    setText($('h3', a), str(e.name));
    setText($('.ev-place', a), str(e.place));
    const link = $('.link-btn', a), url = str(e.map);
    if (/^https?:\/\//.test(url)) link.href = url; else link.hidden = true;
    dress.before(a);
  });
  if (!$('.ev', $('#timeline'))) $('#day').hidden = true;
  const dressText = str(C.dress);
  if (dressText) $('.r', dress).textContent = `Dress code · ${dressText}`; else dress.hidden = true;

  // travel: three pins on the painted map, each paired with a note
  const T = C.travel || {};
  const notes = (Array.isArray(T.notes) ? T.notes : []).filter(n => n && (str(n.title) || str(n.text)));
  if (T.show === false || !notes.length) $('#travel').hidden = true;
  const notesEl = $('#notes');
  notes.forEach((n, i) => {
    const d = document.createElement('div');
    d.className = 'note'; d.id = 'tip' + i; d.dataset.reveal = '';
    const h = document.createElement('h3'); h.className = 'r'; setText(h, str(n.title));
    const p = document.createElement('p'); p.className = 'r'; setText(p, str(n.text));
    d.append(h, p);
    notesEl.append(d);
  });
  $$('#map .pin').forEach((pin, i) => {
    const label = notes[i] ? str(notes[i].mapLabel) : '';
    if (label) $('span', pin).textContent = label; else pin.hidden = true;
  });

  // good to know
  const faq = (Array.isArray(C.faq) ? C.faq : []).filter(f => f && str(f.question));
  if (!faq.length) $('#faq').hidden = true;
  faq.forEach(f => {
    const d = document.createElement('details'); d.className = 'r';
    const q = document.createElement('summary'); q.textContent = str(f.question);
    const a = document.createElement('p'); a.textContent = str(f.answer);
    d.append(q, a);
    $('#faqList').append(d);
  });

  // reply by
  const by = ymd(get(C, 'rsvp.deadline'));
  setText($('#respondBy'), by ? `Kindly respond by ${by.d} ${MONTHS[by.mo - 1]} ${by.y}` : '');

  // the couple's names can be long: shrink them to fit the sky above the arch,
  // and put them on separate lines when one line would make them too small to read
  const namesEl = $('#names');
  function fitNames() {
    namesEl.classList.remove('stack');
    namesEl.style.removeProperty('--fit');
    const room = namesEl.parentElement.clientWidth - 76;   // clear of the parted curtains
    if (room <= 0) return;
    const kids = Array.from(namesEl.children);
    const row = kids.reduce((w, c) => w + c.getBoundingClientRect().width, 0) * 1.08;
    if (row <= room) return;
    let fit = room / row;
    if (fit < .5) {
      namesEl.classList.add('stack');
      fit = Math.min(.7, room / (Math.max(...kids.map(c => c.getBoundingClientRect().width)) * 1.06));
    }
    if (fit < 1) namesEl.style.setProperty('--fit', Math.max(.42, fit).toFixed(3));
    fitLines();
  }
  // the names under the photo and in the footer: shrink the longer half to fit the width
  function fitLines() {
    $$('[data-names]').forEach(el => {
      el.style.fontSize = '';
      const room = el.clientWidth - 8;
      if (room <= 0) return;
      const lines = $$('.ln', el), base = parseFloat(getComputedStyle(el).fontSize);
      const width = l => l.getBoundingClientRect().width;
      if (lines.reduce((w, l) => w + width(l), 0) + base * .3 <= room) return;
      // on two lines now; the opening keeps them a touch smaller so the photo stays in view
      const k = Math.min(el.classList.contains('open-names') ? .8 : 1, room / Math.max(...lines.map(width)));
      el.style.fontSize = (base * Math.max(.5, k)).toFixed(1) + 'px';
    });
  }
  fitNames();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitNames);
  let fitT;
  addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(fitNames, 150); });

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  document.documentElement.classList.add('locked');

  /* ---------- music ---------- */
  const song = $('#song'), musicBtn = $('#music');
  const music = str(C.music);
  if (music) song.src = music;
  let wantMusic = false;
  function fadeTo(v, ms) {
    const from = song.volume, t0 = performance.now();
    (function tick() {
      const k = clamp((performance.now() - t0) / ms);
      song.volume = from + (v - from) * k;
      if (k < 1) setTimeout(tick, 40);
    })();
  }
  function play() {
    if (!music) return;
    wantMusic = true;
    song.volume = 0;
    const p = song.play();
    if (p && p.then) p.then(() => { fadeTo(.55, 2200); setMusicUI(true); }).catch(() => setMusicUI(false));
  }
  function setMusicUI(on) {
    musicBtn.hidden = false;
    musicBtn.classList.toggle('playing', on);
    musicBtn.setAttribute('aria-pressed', String(on));
    musicBtn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
  }
  musicBtn.addEventListener('click', () => {
    if (song.paused) play(); else { wantMusic = false; song.pause(); setMusicUI(false); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) song.pause();
    else if (wantMusic) song.play().catch(() => {});
  });

  /* ---------- reveals ---------- */
  $$('[data-words]').forEach(el => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ');
  });
  $$('[data-reveal]').forEach(el => $$('.r', el).forEach((r, i) => r.style.setProperty('--i', i)));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .18, rootMargin: '0px 0px -8% 0px' });
  $$('[data-reveal]').forEach(el => io.observe(el));

  /* ---------- 1 · opening ---------- */
  const open = $('#open');
  function unlock() {
    document.documentElement.classList.remove('locked');
    document.body.classList.remove('locked');
  }
  const heap = window.Petals.Heap($('#petalCanvas'), open, $('#print'), {
    threshold: .6,
    onTouch: () => $('#openHint').classList.add('gone'),
    onFirstUp: () => { if (!wantMusic) play(); },
    onCleared: () => {
      open.classList.add('cleared');
      setTimeout(unlock, 500);
    }
  });
  $('#skipPetals').addEventListener('click', () => { heap.blowAway(); if (!wantMusic) play(); });
  $('#toVeil').addEventListener('click', () => {
    if (!wantMusic) play();
    window.scrollTo({ top: veil.offsetTop, behavior: 'smooth' });
  });

  /* ---------- 2 · veil ---------- */
  const veil = $('#veil'), curtains = $$('.curtain', veil);
  const drift = window.Petals.Sky($('#veilDrift'));
  let named = false, drifting = false;
  $('#veilHint').addEventListener('click', () => {
    const travel = veil.offsetHeight - innerHeight;
    window.scrollTo({ top: veil.offsetTop + travel * .62, behavior: 'smooth' });
  });
  function veilScroll() {
    const r = veil.getBoundingClientRect();
    const travel = veil.offsetHeight - innerHeight;
    const p = clamp(-r.top / (travel * .58));
    const s = 1 - .86 * ease(p);
    curtains.forEach(c => c.style.setProperty('--s', s.toFixed(4)));
    veil.style.setProperty('--p', p.toFixed(4));
    if (!named && p > .62) { named = true; veil.classList.add('named'); }
    const onScreen = r.bottom > 0 && r.top < innerHeight;
    const want = onScreen && p > .45;
    if (want !== drifting) { drifting = want; drift.drift(want, .05); }
  }

  /* ---------- 4 · chandelier + countdown ---------- */
  const chand = $('#chand');
  new IntersectionObserver((es, o) => es.forEach(e => {
    if (e.isIntersecting) { chand.classList.add('lit'); o.disconnect(); }
  }), { threshold: .45 }).observe(chand);
  // the chandelier swings a little when the page scrolls past it
  let lastY = scrollY, swing = 0, swingV = 0, swingRunning = false;
  function swingStep() {
    swingV += -swing * .02;
    swingV *= .94;
    swing += swingV;
    chand.style.setProperty('--sway', swing.toFixed(3) + 'deg');
    if (Math.abs(swing) > .01 || Math.abs(swingV) > .01) setTimeout(swingStep, 16);
    else { swingRunning = false; chand.style.setProperty('--sway', '0deg'); }
  }

  const start = new Date(W.start).getTime() || Date.now();
  const units = { d: $('[data-unit="d"]'), h: $('[data-unit="h"]'), m: $('[data-unit="m"]'), s: $('[data-unit="s"]') };
  function setUnit(k, v) {
    const el = units[k];
    if (el.textContent === v) return;
    el.textContent = v;
    el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick');
  }
  function clock() {
    let ms = Math.max(0, start - Date.now());
    const d = Math.floor(ms / 864e5); ms -= d * 864e5;
    const h = Math.floor(ms / 36e5); ms -= h * 36e5;
    const m = Math.floor(ms / 6e4); ms -= m * 6e4;
    const s = Math.floor(ms / 1e3);
    setUnit('d', String(d)); setUnit('h', String(h).padStart(2, '0'));
    setUnit('m', String(m).padStart(2, '0')); setUnit('s', String(s).padStart(2, '0'));
  }
  clock(); setInterval(clock, 1000);

  $('#addCal').addEventListener('click', () => {
    if (!new Date(W.start).getTime()) return;
    const f = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const esc = t => String(t).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, ' ');
    const slug = `${one}-${two}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Wedding Invite Co//EN', 'BEGIN:VEVENT',
      'UID:' + slug + '-' + (day ? day.y : 'wedding') + '@theweddinginviteco', 'DTSTAMP:' + f(Date.now()),
      'DTSTART:' + f(W.start), 'DTEND:' + f(W.end || new Date(new Date(W.start).getTime() + 6 * 36e5)),
      'SUMMARY:' + esc(`${one} & ${two} · Wedding`), 'LOCATION:' + esc(place),
      'DESCRIPTION:' + esc((C.events || []).filter(e => e && str(e.name)).map(e => [str(e.name), str(e.time)].filter(Boolean).join(', ')).join(' · ')),
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = `${slug}-wedding.ics`;
    document.body.appendChild(a); a.click(); a.remove();
  });

  /* ---------- 5 · timeline fill ---------- */
  const timeline = $('#timeline');
  function timelineScroll() {
    const r = timeline.getBoundingClientRect();
    const k = clamp((innerHeight * .72 - r.top) / r.height);
    timeline.style.setProperty('--fill', k.toFixed(4));
    $('#tlFill').style.setProperty('--fill', k.toFixed(4));
  }

  /* ---------- 6 · map ---------- */
  const map = $('#map');
  new IntersectionObserver((es, o) => es.forEach(e => {
    if (e.isIntersecting) { map.classList.add('in'); o.disconnect(); }
  }), { threshold: .3 }).observe(map);
  $$('.pin', map).forEach(pin => pin.addEventListener('click', () => {
    $$('.pin', map).forEach(p => p.classList.toggle('active', p === pin));
    const note = document.getElementById(pin.dataset.tip);
    note.classList.remove('flash'); void note.offsetWidth; note.classList.add('flash');
    note.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));

  /* ---------- 7 · faq: one open at a time ---------- */
  $$('.faq details').forEach(d => d.addEventListener('toggle', () => {
    if (d.open) $$('.faq details').forEach(o => { if (o !== d) o.open = false; });
  }));

  /* ---------- 8 · rsvp ---------- */
  const lights = $('#lights');
  function buildLights() {
    const w = lights.clientWidth, h = lights.clientHeight;
    if (!w) return;
    const NS = 'http://www.w3.org/2000/svg';
    lights.setAttribute('viewBox', `0 0 ${w} ${h}`);
    lights.innerHTML = `<defs><radialGradient id="bulbGlow"><stop offset="0" stop-color="#FFF4C8" stop-opacity=".95"/><stop offset=".35" stop-color="#FFD978" stop-opacity=".45"/><stop offset="1" stop-color="#FFD070" stop-opacity="0"/></radialGradient></defs>`;
    const strands = [
      { a: [-10, 6], b: [w + 10, 16], sag: h * .62 },
      { a: [-10, 34], b: [w + 10, 26], sag: h * .38 }
    ];
    strands.forEach((st, si) => {
      const [ax, ay] = st.a, [bx, by] = st.b;
      const mx = (ax + bx) / 2, my = (ay + by) / 2 + st.sag * 2;   // quadratic control for the sag
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', `M${ax},${ay} Q${mx},${my} ${bx},${by}`);
      path.setAttribute('class', 'wire');
      lights.appendChild(path);
      const len = path.getTotalLength(), gap = 21;
      for (let l = gap / 2 + si * 9; l < len; l += gap) {
        const pt = path.getPointAtLength(l);
        const gEl = document.createElementNS(NS, 'g');
        gEl.setAttribute('class', 'b');
        gEl.style.setProperty('--t', (-Math.random() * 2.4).toFixed(2) + 's');
        gEl.innerHTML = `<circle class="halo" cx="${pt.x}" cy="${pt.y + 4}" r="11"/><circle class="bulb" cx="${pt.x}" cy="${pt.y + 4}" r="2.7"/>`;
        lights.appendChild(gEl);
      }
    });
  }
  buildLights();
  let lw = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== lw) { lw = innerWidth; buildLights(); } });

  const sky = window.Petals.Sky($('#burst'));
  const choice = $('#choice'), reply = $('#reply'), form = $('#form');
  let answer = null, guests = 1;
  $$('.pill', choice).forEach(b => b.addEventListener('click', () => {
    answer = b.dataset.answer;
    const yes = answer === 'yes';
    $('#cardLine').textContent = yes ? 'Joyfully accepts' : 'Regretfully declines';
    $('#cardSub').textContent = yes ? 'with all our love' : 'you will be missed';
    $('#guestsRow').hidden = !yes;
    choice.classList.add('away');
    setTimeout(() => {
      choice.hidden = true;
      reply.hidden = false;
      // restart the card and seal animations
      const card = $('#card'); card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
      $('#sent').hidden = true;
      reply.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // petals fall from the top of whatever part of the section is on screen
      setTimeout(() => {
        const rs = $('#rsvp').getBoundingClientRect();
        const y = Math.max(40, -rs.top + 30);
        if (yes) sky.burst(110, { x: rs.width / 2, y, spread: rs.width / 2 });
        else sky.burst(6, { x: rs.width / 2, y, spread: rs.width / 3 });
      }, 700);
    }, 380);
  }));
  $('#change').addEventListener('click', () => {
    reply.hidden = true;
    choice.hidden = false;
    requestAnimationFrame(() => choice.classList.remove('away'));
    setTimeout(() => choice.classList.remove('away'), 60);
  });
  $$('.stepper button').forEach(b => b.addEventListener('click', () => {
    guests = clamp(guests + Number(b.dataset.step), 1, 6);
    $('#guests').textContent = guests;
  }));
  const R = C.rsvp || {};
  const send = form.querySelector('.send');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const nameEl = form.elements.namedItem('name');   // form.name is the form's own name attribute
    const name = nameEl.value.trim();
    if (!name) { nameEl.focus(); return; }
    const note = form.elements.namedItem('note').value.trim();
    const sent = $('#sent');
    const endpoint = str(R.endpoint), wa = str(R.whatsapp).replace(/\D/g, '');
    if (endpoint) {
      send.disabled = true; send.textContent = 'Sending…';
      fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, attending: answer, guests: answer === 'yes' ? guests : 1, message: note }) })
        .then(r => r.json().catch(() => ({})).then(j => { if (!r.ok || j.ok === false) throw new Error(j.error || 'failed'); }))
        .then(() => thanks(name, note))
        .catch(err => { sent.textContent = err && err.message && err.message !== 'failed' ? err.message : 'Your reply did not send. Check your connection and try again.'; sent.hidden = false; })
        .finally(() => { send.disabled = false; send.textContent = 'Send reply'; });
      return;
    }
    if (wa) {
      const msg = `RSVP for ${one} & ${two}\n${name}: ${answer === 'yes' ? `joyfully accepts (${guests} ${guests > 1 ? 'guests' : 'guest'})` : 'regretfully declines'}${note ? `\n"${note}"` : ''}`;
      window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    }
    thanks(name, note);
  });
  function thanks(name) {
    const sent = $('#sent');
    sent.textContent = `Thank you, ${name.split(' ')[0]}. ${answer === 'yes' ? 'We can’t wait to see you.' : 'We’ll miss you on the day.'}`;
    sent.hidden = false;
    if (answer === 'yes') {
      const rs = $('#rsvp').getBoundingClientRect();
      sky.burst(40, { x: rs.width / 2, y: Math.max(40, -rs.top + 30), spread: rs.width / 2 });
    }
  }

  /* ---------- scroll loop ---------- */
  let queued = false;
  function onScroll() {
    queued = false;
    veilScroll();
    timelineScroll();
    const dy = scrollY - lastY; lastY = scrollY;
    const cr = chand.getBoundingClientRect();
    if (cr.bottom > 0 && cr.top < innerHeight && Math.abs(dy) > 1) {
      swingV += clamp(dy * .004, -.25, .25);
      if (!swingRunning) { swingRunning = true; swingStep(); }
    }
  }
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); setTimeout(() => queued && onScroll(), 80); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
})();
