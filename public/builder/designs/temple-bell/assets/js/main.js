/* Fills the page from the settings (window.INVITE), then runs the bell gate, music, scroll motion,
   countdown and calendar links. Days, times and dates are all worked out from each celebration's start and end. */
(function () {
  const cfg = window.INVITE;
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* Keeps a title on the same line as the name after it. */
  const titled = (s) => s.replace(/\b(Late|Shrimati|Shri|Smt) /g, '$1 ');

  /* ---------- Text ---------- */
  const tz = cfg.timezone || 'Asia/Kolkata';
  const fmt = (iso, o) => { const x = new Date(iso); return !iso || isNaN(x) ? '' : new Intl.DateTimeFormat('en-GB', { timeZone: tz, ...o }).format(x); };
  const clock = (iso) => fmt(iso, { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
  const span = (e) => [clock(e.start), clock(e.end)].filter(Boolean).join(' – ');
  const dayKey = (iso) => fmt(iso, { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-');
  const longDay = (iso) => fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^(\w+) /, '$1, ');
  const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), cfg);
  const hide = (el) => { if (el) el.hidden = true; };

  /* The celebrations. A picture left empty is chosen from the name. */
  const ART = [[/meh?e?nd|henna/i, 'mehndi'], [/haldi|turmeric|pithi/i, 'haldi'], [/sangeet|reception|cocktail|party|ring|engage|dance/i, 'sangeet'], [/kerala|malayal|nair|tamil|thali|hast/i, 'kerala'], [/./, 'mangalsutra']];
  const events = (cfg.events || []).filter((e) => e && e.name).map((e, i) => ({ ...e, id: i + 1, start: e.start || cfg.start,
    art: e.picture || `assets/img/oval/${ART.find(([re]) => re.test(`${e.name} ${e.sub || ''}`))[1]}.jpg` }));
  events.forEach((e) => { if (!(Date.parse(e.end) > Date.parse(e.start))) e.end = ''; });
  const dated = events.filter((e) => dayKey(e.start)).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const first = dated[0] ? dated[0].start : cfg.start, last = dated.length ? dated[dated.length - 1].start : cfg.start;
  const range = (a, b, o) => {
    if (dayKey(a) === dayKey(b)) return fmt(a, { ...o, day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');
    const y = fmt(a, { year: 'numeric' }) !== fmt(b, { year: 'numeric' }), mo = y || fmt(a, { month: 'long' }) !== fmt(b, { month: 'long' });
    return [fmt(a, { ...o, day: 'numeric', ...(mo && { month: 'long' }), ...(y && { year: 'numeric' }) }), fmt(b, { ...o, day: 'numeric', month: 'long', year: 'numeric' })].map((t) => t.replace(',', '')).join(o.weekday ? ' to ' : ' – ');
  };
  const V = cfg.venue || {};
  const made = {
    range: first ? range(first, last, {}) : '', dates: first ? range(first, last, { weekday: 'long' }) : '',
    where: [V.name, V.area].filter(Boolean).join(', '), dots: fmt(cfg.start || first, { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, ' · '),
  };
  $$('[data-t]').forEach((el) => {
    const k = el.dataset.t, v = k[0] === '@' ? made[k.slice(1)] : get(k);
    el.textContent = k.startsWith('families.') ? titled(v || '') : (v || '');
    if (!v) hide(el);
  });
  const pair = [cfg.bride, cfg.groom].filter(Boolean);
  $$('[data-pair]').forEach((el) => { el.innerHTML = pair.map(esc).join(' <span class="amp">&amp;</span> '); });
  if (pair.length < 2) { hide($('.n-amp')); hide($('.fam-amp')); }
  document.title = [pair.join(' & '), made.range].filter(Boolean).join(' · ');

  /* Portraits, or an initial in the arch when there isn't one. */
  ['bride', 'groom'].forEach((s) => {
    const img = $(`#photo-${s}`), src = get(`families.${s}.photo`);
    if (src) { img.src = src; img.alt = cfg[s] || ''; return; }
    const mono = document.createElement('span'); mono.className = 'mono cn'; mono.setAttribute('aria-hidden', 'true'); mono.textContent = (cfg[s] || '').trim().charAt(0); img.replaceWith(mono);
  });
  const photos = ((cfg.moments || {}).photos || []).filter((p) => p && p.photo);
  $('#reel').innerHTML = photos.map((p, i) => `<figure class="shot s${i % 4 + 1}"><img src="${esc(p.photo)}" alt="${i ? '' : esc(pair.join(' and '))}" loading="lazy" decoding="async"></figure>`).join('');
  $('#reel').classList.toggle('many', photos.length > 4);
  if (!photos.length) { hide($('#moments')); $('#pink').classList.add('no-moments'); }
  if (photos.length < 2) hide($('.reel-hint'));

  /* Names stay on one line: long ones step down in size until they fit. */
  const fit = () => $$('[data-fit]').forEach((el) => {
    el.style.fontSize = '';
    const s = getComputedStyle(el.parentElement), room = Math.min(el.parentElement.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), innerWidth - 36);
    const r = document.createRange(); r.selectNodeContents(el); const w = r.getBoundingClientRect().width;
    if (room > 0 && w > room) el.style.fontSize = `${(parseFloat(getComputedStyle(el).fontSize) * room / w * 0.97).toFixed(1)}px`;
  });
  fit(); addEventListener('resize', fit); if (document.fonts) document.fonts.ready.then(fit);

  const swatches = (e) => {
    const list = (e.swatches || []).filter((x) => /^#[0-9a-f]{3,8}$/i.test(x)).map((x) => `<i style="background:${x}"></i>`);
    if (/glitter|glitz|glam|sparkl|bling/i.test(e.dress)) list.unshift('<i class="glitter"></i>');
    return list.length ? `<span class="swatches" aria-hidden="true">${list.join('')}</span>` : '';
  };

  /* ---------- Timeline: one card per day, joined by a line that fills as you scroll ---------- */
  const stay = cfg.stay || {}, near = (iso, lo, hi) => { const x = Date.parse(iso); return x >= Date.parse(first) - lo * 864e5 && x <= Date.parse(last) + hi * 864e5; };
  const rows = dated.map((e) => ({ at: e.start, time: span(e), name: e.name, dress: e.dress, e }));
  if (stay.checkIn && near(stay.checkIn, 4, 0)) rows.push({ at: stay.checkIn, time: `${clock(stay.checkIn)} onwards`, name: 'Check-in', note: stay.note });
  if (stay.checkOut && near(stay.checkOut, 0, 4)) rows.push({ at: stay.checkOut, time: `By ${clock(stay.checkOut)}`, name: 'Check-out' });
  rows.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const days = [];
  rows.forEach((r) => { const k = dayKey(r.at); let x = days.find((q) => q.k === k); if (!x) days.push(x = { k, date: longDay(r.at), slots: [] }); x.slots.push(r); });
  const WORDS = ['', 'One day', 'Two days', 'Three days', 'Four days', 'Five days', 'Six days', 'A whole week'];
  $('#tl-label').textContent = days.length > 1 ? `${WORDS[days.length] || `${days.length} days`} together` : 'The day';
  const dayNo = (e) => { const i = days.findIndex((x) => x.k === dayKey(e.start)); return [days.length > 1 && i >= 0 ? `Day ${i + 1}` : '', longDay(e.start)].filter(Boolean).join(' · '); };
  $('#days').innerHTML = '<div class="flow" aria-hidden="true"><i class="flow-fill"></i><i class="flow-spark"></i></div>'
    + days.map((x, i) => `
    <article class="day">
      <div class="day-pin" aria-hidden="true"><small>Day</small><b>${i + 1}</b></div>
      <header class="day-head"><span class="day-num">Day ${i + 1}</span><span class="day-date">${esc(x.date)}</span></header>
      <ol class="day-list">${x.slots.map((s) => `
        <li class="slot${s.e ? '' : ' minor'}">
          <p class="slot-time">${esc(s.time)}</p>
          <div class="slot-body">
            <h3>${s.e ? `<a href="#ev-${s.e.id}">${esc(s.name)}</a>` : esc(s.name)}</h3>
            ${s.note ? `<p class="slot-note">${esc(s.note)}</p>` : ''}
            ${s.dress ? `<p class="slot-dress"><span>Dress code</span> ${esc(s.dress)} ${swatches(s.e)}</p>` : ''}
          </div>
        </li>`).join('')}
      </ol>
    </article>`).join('');
  if (rows.length < 2) hide($('#timeline'));

  /* ---------- Celebrations: paintings in gold oval frames ---------- */
  const crown = '<path d="M200-8c11 15 16 25 16 35 0 8-7 15-16 21-9-6-16-13-16-21 0-10 5-20 16-35z"/>'
    + '<path d="M178 46c-15-1-26-8-33-21 13-3 24 1 33 10zM222 46c15-1 26-8 33-21-13-3-24 1-33 10z"/>';
  const ovalFrame = () => '<svg class="oval-frame" viewBox="0 0 400 500" aria-hidden="true">'
    + '<ellipse class="of-beads" cx="200" cy="250" rx="194" ry="244"/>'
    + '<ellipse class="of-line of-draw" pathLength="1" cx="200" cy="250" rx="184" ry="234" stroke-width="5"/>'
    + '<ellipse class="of-line of-draw" pathLength="1" cx="200" cy="250" rx="174" ry="224" stroke-width="1.5"/>'
    + `<g class="of-crown">${crown}</g><g class="of-crown" transform="rotate(180 200 250)">${crown}</g></svg>`;
  $('#event-list').innerHTML = events.map((e) => `
    <article class="event" id="ev-${e.id}">
      <figure class="oval-wrap">
        <div class="oval"><img src="${esc(e.art)}" alt="" loading="lazy" decoding="async"></div>
        ${ovalFrame()}
      </figure>
      <div class="event-text">
        <p class="event-day">${esc(dayNo(e))}</p>
        <h3>${esc(e.name)}${e.sub ? `<span>${esc(e.sub)}</span>` : ''}</h3>
        ${span(e) ? `<p class="event-when">${esc(span(e))}</p>` : ''}
        ${e.venue ? `<p class="event-where">${esc(e.venue)}${e.map ? ` · <a href="${esc(e.map)}" target="_blank" rel="noopener">Map</a>` : ''}</p>` : ''}
        ${e.note ? `<p class="event-note">${esc(e.note)}</p>` : ''}
        ${e.dress ? `<p class="event-dress"><span class="dress-label">Dress code</span>${esc(e.dress)}${swatches(e)}</p>` : ''}
        ${e.start ? `<button class="btn btn-ghost" type="button" data-cal="${e.id}">Add to calendar</button>` : ''}
      </div>
    </article>`).join('');
  if (!events.length) hide($('#events'));
  if (!dated.length) hide($('.tl-foot'));

  /* ---------- Venue ---------- */
  const icons = {
    air: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M6 27l6-1 7 4 9-6-14-9 4-2 18 6 6-4c2-1 4 0 4 2l-4 5-26 16-4-1 4-6-6-3-4 1z"/></svg>',
    rail: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="13" y="6" width="22" height="28" rx="5"/><path d="M13 20h22M19 6v14M29 6v14"/><circle cx="18.5" cy="27" r="1.6"/><circle cx="29.5" cy="27" r="1.6"/><path d="M17 34l-5 8M31 34l5 8M15 39h18"/></svg>',
    road: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M8 30l3-9c1-3 3-4 6-4h14c3 0 5 1 6 4l3 9v8H8z"/><path d="M8 30h32M13 38v3M35 38v3"/><circle cx="14" cy="33.5" r="1.6"/><circle cx="34" cy="33.5" r="1.6"/><path d="M14 23h20"/></svg>',
  };
  const icon = (t) => icons[/air|fly|flight|plane/i.test(t) ? 'air' : /train|rail|metro/i.test(t) ? 'rail' : 'road'];
  const routes = (V.routes || []).filter((r) => r && (r.title || r.text));
  $('#routes').innerHTML = routes.map((r) => `
    <article class="route" data-reveal>
      ${icon(r.title || '')}
      <div><h3>${esc(r.title || '')}</h3><p>${esc(r.text || '')}</p></div>
    </article>`).join('');
  const spot = encodeURIComponent([V.name, V.address || V.area].filter(Boolean).join(', '));
  if (!routes.length) { hide($('#routes')); hide($('#fine')); $('.venue-grid').classList.add('one'); }
  if (!spot && !V.map) hide($('.map'));
  if (!spot) hide($('#map'));
  if (!spot && !V.map && !routes.length) hide($('#venue'));
  $('#map-link').href = V.map || `https://www.google.com/maps/search/?api=1&query=${spot}`;
  /* The map loads only when it is close, so the page opens fast. */
  const map = $('#map');
  if (spot) new IntersectionObserver((entries, io) => {
    if (entries.some((en) => en.isIntersecting)) { map.src = `https://maps.google.com/maps?q=${spot}&z=13&output=embed`; io.disconnect(); }
  }, { rootMargin: '600px' }).observe(map);

  /* ---------- RSVP ---------- */
  window.replyForm($('#replyBox'), { rsvp: cfg.rsvp, events: events.map((e) => e.name) });

  /* ---------- Good to know ---------- */
  /* One tap-to-copy button per hashtag. A long tag may break between its words on a phone
     (GauriKa / Sid), never in the middle of one. */
  const tagList = $('#hashtags');
  const info = cfg.details || {}, tags = (info.hashtags || []).filter(Boolean);
  tags.forEach((text) => {
    const tag = document.createElement('button');
    tag.type = 'button';
    tag.className = 'tag';
    const label = document.createElement('span');
    text.replace(/([a-z])(?=[A-Z])/g, '$1|').split('|').forEach((word, i) => {
      if (i) label.append(document.createElement('wbr'));
      label.append(word);
    });
    const note = document.createElement('small');
    note.textContent = 'Tap to copy';
    tag.append(label, note);
    tag.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text);
        note.textContent = 'Copied';
      } catch (_) {
        note.textContent = 'Press and hold to copy';
      }
      setTimeout(() => { note.textContent = 'Tap to copy'; }, 2400);
    });
    tagList.append(tag);
  });
  const wa = String(info.whatsapp || '').replace(/\D/g, '');
  if (wa) {
    const a = $('#contact-link'), n = $('#contact-number');
    a.href = n.href = `https://wa.me/${wa}?text=${encodeURIComponent(`Hi! I have a question about ${pair.join(' & ')}’s wedding.`)}`;
    n.textContent = info.whatsapp;
    a.hidden = n.hidden = false;
  }
  const cards = $$('.good-card');
  [tags.length, info.stay, info.weather, info.questions || wa].forEach((on, i) => { if (!on) cards[i].remove(); });
  if (!$('.good-card')) $('#good').parentElement.hidden = true;

  /* ---------- Calendar ---------- */
  const utc = (t) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const until = (e) => e.end || Date.parse(e.start) + 3 * 36e5;
  const where = (e) => e.venue || [V.name, V.address || V.area].filter(Boolean).join(', ');
  const title = (e) => `${e.name} · ${pair.join(' & ')}`;
  const details = (e) => [e.note, e.dress && `Dress code: ${e.dress}`].filter(Boolean).join('\n');
  const icsText = (list) => {
    const fold = (s) => s.replace(/[,;\\]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Wedding Invite Co.//Invite//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    list.forEach((e) => lines.push(
      'BEGIN:VEVENT',
      `UID:${utc(e.start)}-${e.id}@theweddinginviteco.xyz`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${utc(e.start)}`,
      `DTEND:${utc(until(e))}`,
      `SUMMARY:${fold(title(e))}`,
      `LOCATION:${fold(where(e))}`,
      `DESCRIPTION:${fold(details(e))}`,
      'END:VEVENT',
    ));
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  };
  const icsHref = (list) => `data:text/calendar;charset=utf-8,${encodeURIComponent(icsText(list))}`;
  const googleHref = (e) => {
    const q = new URLSearchParams({ action: 'TEMPLATE', text: title(e), dates: `${utc(e.start)}/${utc(until(e))}`, location: where(e), details: details(e) });
    return `https://calendar.google.com/calendar/render?${q}`;
  };
  const menu = $('#cal-menu');
  const closeMenu = () => { menu.hidden = true; };
  document.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-cal]');
    if (btn) {
      const e = events.find((x) => x.id === +btn.dataset.cal);
      $('#cal-google').href = googleHref(e);
      const ics = $('#cal-ics');
      ics.href = icsHref([e]);
      ics.setAttribute('download', 'celebration.ics');
      const r = btn.getBoundingClientRect();
      menu.hidden = false;
      const left = Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - menu.offsetWidth - 12);
      menu.style.left = `${Math.max(12, left)}px`;
      menu.style.top = `${window.scrollY + r.bottom + 8}px`;
      $('#cal-google').focus({ preventScroll: true });
      return;
    }
    if (!ev.target.closest('#cal-menu')) closeMenu();
    else setTimeout(closeMenu, 50);
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeMenu(); });
  $('#cal-all').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = icsHref(dated);
    a.download = 'wedding.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
  });

  /* ---------- Countdown: each number rolls in when it changes ---------- */
  const target = Date.parse(first);
  if (!target) hide($('#countdown'));
  const cd = Object.fromEntries($$('[data-cd]').map((el) => [el.dataset.cd, el]));
  $('#cd-note').textContent = dated[0] ? `${dated[0].name}, ${longDay(first).replace(',', '')} at ${clock(first).replace(':00', '')}` : '';
  const pad = (n) => String(n).padStart(2, '0');
  const set = (el, v) => {
    if (el.textContent === v) return;
    el.textContent = v;
    if (reduce) return;
    el.classList.remove('roll');
    void el.offsetWidth;
    el.classList.add('roll');
  };
  const tick = () => {
    const left = Math.max(0, (target || 0) - Date.now());
    const s = Math.floor(left / 1000);
    set(cd.d, pad(Math.floor(s / 86400)));
    set(cd.h, pad(Math.floor(s / 3600) % 24));
    set(cd.m, pad(Math.floor(s / 60) % 60));
    set(cd.s, pad(s % 60));
    if (!left) {
      $('#countdown .kicker').textContent = (cfg.countdown || {}).done || '';
      clearInterval(timer);
    }
  };
  const timer = setInterval(tick, 1000);
  tick();

  /* ---------- Music ---------- */
  let audio = null;
  const sound = $('#sound');
  if (cfg.music) {
    audio = new Audio(cfg.music);
    audio.loop = true;
    audio.preload = 'auto';
    sound.hidden = false;
    sound.setAttribute('aria-label', 'Play music');
    sound.addEventListener('click', () => {
      if (audio.paused) {
        audio.volume = 0.6;
        audio.play().catch(() => {});
      } else {
        gsap.killTweensOf(audio);
        audio.pause();
      }
    });
    audio.addEventListener('play', () => { sound.classList.add('playing'); sound.setAttribute('aria-label', 'Pause music'); });
    audio.addEventListener('pause', () => { sound.classList.remove('playing'); sound.setAttribute('aria-label', 'Play music'); });
  }
  /* The music pauses when the guest leaves: another tab or app, a locked phone, a closed
     laptop lid, or another window on a computer. It picks up again, fading in, when they come
     back, unless they had paused it themselves. Clicking into the map doesn't count as leaving. */
  if (audio) {
    let resume = false;
    const leave = () => {
      if (audio.paused) return;
      resume = true;
      gsap.killTweensOf(audio);
      audio.pause();
    };
    const back = () => {
      if (!resume || document.hidden) return;
      resume = false;
      audio.volume = 0;
      audio.play().then(() => gsap.to(audio, { volume: 0.6, duration: 1.2, ease: 'sine.out' })).catch(() => {});
    };
    document.addEventListener('visibilitychange', () => (document.hidden ? leave() : back()));
    window.addEventListener('pagehide', leave);
    window.addEventListener('pageshow', back);
    window.addEventListener('blur', () => setTimeout(() => {
      if (document.activeElement && document.activeElement.tagName === 'IFRAME') return;
      if (!document.hasFocus()) leave();
    }, 0));
    window.addEventListener('focus', back);
  }
  /* Ringing the bell is the guest's first tap, which is what lets the browser start audio. */
  const playMusic = () => {
    if (!audio) return;
    audio.volume = 0;
    audio.play().then(() => gsap.to(audio, { volume: 0.6, duration: 3.5, ease: 'sine.out' })).catch(() => {});
  };

  /* The bell's sound, synthesised so there is no file to load. */
  function strike() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.value = 0.32;
    out.connect(ctx.destination);
    [[523, 1, 3.2], [1046, 0.55, 2.4], [1568, 0.3, 1.7], [2437, 0.16, 1.1], [3400, 0.09, 0.7]].forEach(([f, level, decay], i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f * (1 + (i % 2 ? 0.0016 : -0.0012));
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(level, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + decay);
      o.connect(g).connect(out);
      o.start(now);
      o.stop(now + decay + 0.05);
    });
    setTimeout(() => ctx.close(), 3600);
  }

  /* ---------- Cusped arches where one colour band meets the next ----------
     One 120 x 100 tile, repeated across: a scalloped arch filled with the colour of the
     band below, with a thin line along its edge. */
  const NS = 'http://www.w3.org/2000/svg';
  const CURVE = 'M0 72A20 20 0 0 1 20 46A20 20 0 0 1 40 26Q52 20 60 6Q68 20 80 26A20 20 0 0 1 100 46A20 20 0 0 1 120 72';
  let archId = 0;
  $$('[data-arches]').forEach((el) => {
    const id = 'arch' + ++archId;
    el.innerHTML = `<svg xmlns="${NS}" preserveAspectRatio="none"><defs>`
      + `<pattern id="${id}" width="120" height="101" patternUnits="userSpaceOnUse">`
      + `<path d="${CURVE}V100H0Z" fill="${el.dataset.arches}"/>`
      + `<path d="${CURVE}" fill="none" stroke="${el.dataset.line}" stroke-width="2"/>`
      + `</pattern></defs><rect width="100%" height="100%" fill="url(#${id})"/></svg>`;
  });

  /* ---------- Scrolling ---------- */
  gsap.registerPlugin(ScrollTrigger);
  let lenis = null;
  if (!reduce) {
    lenis = new Lenis({ lerp: 0.11 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  /* Lenis scrolls by script, so overflow:hidden alone won't hold the page behind the gate. */
  if (root.classList.contains('gated') && lenis) lenis.stop();
  window.scrollTo(0, 0);
  window.lenis = lenis;

  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    const el = document.querySelector(a.getAttribute('href'));
    if (!el) return;
    ev.preventDefault();
    if (lenis) lenis.scrollTo(el, { offset: -8, duration: 1.4 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---------- Gate: ring the bell ---------- */
  const gate = $('#gate');
  if (root.classList.contains('gated')) {
    const bell = $('#bell');
    const bellImg = $('img', bell);
    let idle = null;
    if (!reduce) {
      gsap.set(bellImg, { rotation: -1.6 });
      idle = gsap.to(bellImg, { rotation: 1.6, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    }
    let rung = false;
    bell.addEventListener('click', () => {
      if (rung) return;
      rung = true;
      if (idle) idle.kill();
      playMusic();
      strike();
      const done = () => {
        root.classList.remove('gated');
        gate.remove();
        if (lenis) lenis.start();
      };
      if (reduce) { done(); intro(); return; }
      gsap.timeline({ onComplete: done })
        .to(bellImg, { rotation: 8, duration: 0.16, ease: 'power2.out' })
        .to(bellImg, { rotation: -6.5, duration: 0.34, ease: 'sine.inOut' })
        .to(bellImg, { rotation: 5, duration: 0.32, ease: 'sine.inOut' })
        .to(bellImg, { rotation: -3, duration: 0.3, ease: 'sine.inOut' })
        .to(bellImg, { rotation: 0, duration: 0.28, ease: 'sine.out' })
        .fromTo('.ripples i', { scale: 0.06, opacity: 0.85 }, { scale: 1, opacity: 0, duration: 1.7, ease: 'power2.out', stagger: 0.22 }, 0.1)
        .to('.gate-card', { opacity: 0, y: 16, duration: 0.5, ease: 'power2.in' }, 0.2)
        .to('.toran-l', { xPercent: -105, duration: 1.3, ease: 'power3.inOut' }, 0.8)
        .to('.toran-r', { xPercent: 105, duration: 1.3, ease: 'power3.inOut' }, 0.8)
        .to(bell, { yPercent: -112, duration: 1.1, ease: 'power3.in' }, 0.95)
        .to(gate, { opacity: 0, duration: 0.8, ease: 'sine.inOut' }, 1.5)
        .call(intro, null, 1.6);
    });
  } else {
    gate.remove();
    requestAnimationFrame(intro);
  }

  /* ---------- Motion ---------- */
  function intro() {
    if (reduce) return;
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.fromTo('.hero .leaf-tr', { '--lx': '24vw', '--ly': '-14vh' }, { '--lx': '0vw', '--ly': '0vh', duration: 1.6, ease: 'power2.out' }, 0)
      .fromTo('.hero .leaf-bl', { '--lx': '-24vw', '--ly': '14vh' }, { '--lx': '0vw', '--ly': '0vh', duration: 1.6, ease: 'power2.out' }, 0)
      .fromTo('.hero-ganesha', { opacity: 0, scale: 0.86, y: 12 }, { opacity: 1, scale: 1, y: 0, duration: 1.2 }, 0.15)
      .fromTo('.hero .invocation, .hero .blessing, .hero .invite-line', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.14 }, 0.45);
    $$('.hero .names > span').forEach((el, i) => {
      tl.fromTo(el, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: i === 1 ? 0.6 : 1.15, ease: 'power2.inOut' }, i ? '>-0.15' : 1.05);
    });
    tl.fromTo('.hero-when, .scroll-cue', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.15 }, '>-0.2');
    setTimeout(() => ScrollTrigger.refresh(), 100);
  }

  if (reduce) {
    $$('[data-reveal]').forEach((el) => { el.style.opacity = 1; el.style.transform = 'none'; });
  } else {
    /* Hero leaves drift apart as the card scrolls away. */
    gsap.to('.hero .leaf-tr', { y: -90, x: 40, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero .leaf-bl', { y: 60, x: -40, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    /* The pink doorway: the back row of arches rises into place and the marigold
       strands settle as it scrolls up. */
    gsap.fromTo('.arches-back', { y: 60 }, { y: 0, ease: 'none', scrollTrigger: { trigger: '#pink', start: 'top bottom', end: 'top 45%', scrub: true } });
    gsap.fromTo('.drape', { rotation: 1.5, scaleY: 0.86 }, { rotation: 0, scaleY: 1, ease: 'none', scrollTrigger: { trigger: '#pink', start: 'top 90%', end: 'top 15%', scrub: true } });

    $$('[data-reveal]').forEach((el) => {
      gsap.to(el, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });

    /* Family portraits open upward inside their arches. */
    $$('.arch img').forEach((img) => {
      gsap.fromTo(img, { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.15 }, {
        clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.4, ease: 'power3.inOut',
        scrollTrigger: { trigger: img, start: 'top 85%', once: true },
      });
    });

    /* Photos deal in from the right. */
    if (photos.length) gsap.fromTo('.shot', { x: 80, opacity: 0 }, { x: 0, opacity: 1, duration: 1, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '#reel', start: 'top 85%', once: true } });

    /* Timeline: the line from day to day fills as you scroll, with a spark at its tip and
       light running down it. Each day's medallion spins onto the line, the plum header opens
       from the middle, the date settles in and the rows step in one after another. A medallion
       turns pink once the line reaches it. */
    if (rows.length > 1) {
    const flowScroll = { trigger: '.flow', start: 'top 65%', end: 'bottom 65%', scrub: 0.6 };
    gsap.fromTo('.flow-fill', { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: flowScroll });
    /* The spark moves by transform rather than `top`, so it never re-lays out the page. */
    gsap.fromTo('.flow-spark', { y: 0 }, { y: () => $('.flow').offsetHeight, ease: 'none', scrollTrigger: { ...flowScroll, invalidateOnRefresh: true } });
    $$('.day').forEach((day) => {
      const pin = $('.day-pin', day);
      gsap.timeline({ scrollTrigger: { trigger: day, start: 'top 85%', once: true } })
        .fromTo(day, { opacity: 0, y: 46 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 0)
        .fromTo(pin, { scale: 0, rotation: -140 }, { scale: 1, rotation: 0, duration: 0.85, ease: 'back.out(2.2)' }, 0.15)
        .fromTo($('.day-head', day), { clipPath: 'inset(0% 50% 0% 50% round 12px 12px 0px 0px)' }, { clipPath: 'inset(0% 0% 0% 0% round 12px 12px 0px 0px)', duration: 0.8, ease: 'power2.inOut' }, 0.3)
        .fromTo($('.day-date', day), { opacity: 0, letterSpacing: '0.32em' }, { opacity: 1, letterSpacing: '0.06em', duration: 1, ease: 'power2.out' }, 0.6)
        .fromTo($$('.slot', day), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.14, ease: 'power3.out' }, 0.75)
        .fromTo($$('.swatches i', day), { scale: 0 }, { scale: 1, duration: 0.45, stagger: 0.06, ease: 'back.out(3)' }, 1.1);
      ScrollTrigger.create({ trigger: pin, start: 'top 65%', onEnter: () => pin.classList.add('lit'), onLeaveBack: () => pin.classList.remove('lit') });
    });
    }

    /* Celebrations: the gold frame draws itself, then the painting opens inside it. */
    $$('.event').forEach((card) => {
      const lines = $$('.of-draw', card);
      gsap.set(lines, { attr: { 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 } });
      gsap.set($$('.of-beads, .of-crown', card), { opacity: 0 });
      gsap.timeline({ scrollTrigger: { trigger: card, start: 'top 78%', once: true } })
        .to(lines, { attr: { 'stroke-dashoffset': 0 }, duration: 1.2, ease: 'power2.inOut', stagger: 0.12 }, 0)
        .fromTo($('.oval', card), { clipPath: 'ellipse(0% 0% at 50% 50%)' }, { clipPath: 'ellipse(72% 72% at 50% 50%)', duration: 1, ease: 'power2.out' }, 0.25)
        .to($$('.of-beads, .of-crown', card), { opacity: 1, duration: 0.6 }, 0.7)
        .fromTo($('.event-text', card), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0.55)
        .fromTo($$('.swatches i', card), { scale: 0 }, { scale: 1, duration: 0.5, stagger: 0.08, ease: 'back.out(3)' }, 0.95);
    });

    gsap.fromTo('.foot-names', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'power2.inOut', scrollTrigger: { trigger: '.foot', start: 'top 75%', once: true } });
  }

  /* ---------- Section dock ---------- */
  const dock = $('#dock');
  ScrollTrigger.create({ trigger: '#families', start: 'top 70%', onEnter: () => dock.classList.add('on'), onLeaveBack: () => dock.classList.remove('on') });
  /* it steps aside for the last lines of the page */
  ScrollTrigger.create({ trigger: '.foot-note', start: 'bottom 88%', onEnter: () => dock.classList.remove('on'), onLeaveBack: () => dock.classList.add('on') });
  $$('.dock a').forEach((a) => {
    const sec = $(a.getAttribute('href'));
    if (!sec || !sec.offsetHeight) { a.remove(); return; }
    ScrollTrigger.create({
      trigger: sec, start: 'top 50%', end: 'bottom 50%',
      onToggle: (self) => { if (self.isActive) { $$('.dock a').forEach((x) => x.classList.toggle('active', x === a)); } else if (a.classList.contains('active')) { a.classList.remove('active'); } },
    });
  });

  /* Fonts, late images and the reply form can all change heights, so re-measure. */
  let refreshTimer = 0;
  function remeasure() { clearTimeout(refreshTimer); refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 150); }
  window.addEventListener('load', remeasure);
  if (document.fonts) document.fonts.ready.then(remeasure);
  $$('img').forEach((img) => { if (!img.complete) img.addEventListener('load', remeasure, { once: true }); });
  new ResizeObserver(remeasure).observe($('#replyBox'));
}());
