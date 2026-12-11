/* A song and a city: site behaviour */
(function () {
  'use strict';
  var C = window.INVITE;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STAR = 'polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%)';

  /* ---------- The couple's words and dates, from the settings ---------- */
  var tz = C.timezone || 'Asia/Kolkata';
  function esc(t) { var d = document.createElement('div'); d.textContent = t == null ? '' : t; return d.innerHTML.replace(/"/g, '&quot;'); }
  function fmt(iso, o) { var x = new Date(iso); if (!iso || isNaN(x)) return ''; o.timeZone = tz; return new Intl.DateTimeFormat('en-GB', o).format(x); }
  function ymd(iso) { return fmt(iso, { year: 'numeric', month: '2-digit', day: '2-digit' }); }
  function clock(iso) { return fmt(iso, { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase(); }
  C.events = (C.events || []).filter(function (e) { return e && e.name && e.start; }).sort(function (a, b) { return new Date(a.start) - new Date(b.start); });
  // every day with something on it, as day / month / year
  var days = (C.events.length ? C.events.map(function (e) { return e.start; }) : [C.start]).filter(function (x, i, all) { return i === 0 || ymd(x) !== ymd(all[i - 1]); })
    .map(function (x) { return { d: fmt(x, { day: 'numeric' }), m: fmt(x, { month: 'long' }), y: fmt(x, { year: 'numeric' }) }; });
  if (days.length > 2) days = [days[0], days[days.length - 1]];
  var join = C.events.length && new Set(C.events.map(function (e) { return ymd(e.start); })).size > 2 ? 'to' : '&amp;';
  function dayLine(year) {
    var a = days[0], b = days[1], n = function (x) { return '<span>' + x.d + '</span>'; };
    if (!b) return n(a) + ' ' + a.m + ' ' + year;
    return a.m === b.m ? n(a) + ' <i>' + join + '</i> ' + n(b) + ' ' + a.m + ' ' + year : n(a) + ' ' + a.m + ' <i>' + join + '</i> ' + n(b) + ' ' + b.m + ' ' + year;
  }
  var year = days[days.length - 1].y, D = C.dates || {}, oldYear = fmt(D.first, { year: 'numeric' });
  var made = {
    days: (function () { var t = document.createElement('i'); t.innerHTML = dayLine(year); return t.textContent; })(),
    d0: fmt(C.start, { day: 'numeric' }), dots: fmt(C.start, { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, ' · '), short: fmt(C.start, { day: 'numeric', month: 'long' }) + '.',
    d1: fmt(D.first, { day: 'numeric' }), m1: fmt(D.first, { month: 'long', year: 'numeric' }), d2: fmt(D.second, { day: 'numeric' }), m2: fmt(D.second, { month: 'long', year: 'numeric' })
  };
  function get(path) { return path.split('.').reduce(function (o, p) { return o == null ? o : o[p]; }, C); }
  $$('[data-t]').forEach(function (el) { var k = el.dataset.t, v = k[0] === '@' ? made[k.slice(1)] : get(k); el.textContent = v || ''; if (!v) el.hidden = true; });
  $$('[data-src]').forEach(function (el) { var v = get(el.dataset.src); if (v) el.src = v; else (el.closest('figure, .arch') || el).hidden = true; });
  $('[data-h=days]').innerHTML = dayLine('<b>' + esc(year) + '</b>');
  $('[data-h=roll]').innerHTML = dayLine('<b class="yr"><s>' + esc(oldYear && oldYear < year ? oldYear : year) + '</s><span>' + esc(year) + '</span></b>');
  // chapters the couple left empty step out of the page and out of the menu
  function drop(id) { var el = document.getElementById(id); if (el) el.remove(); $$('[data-go=' + id + ']').forEach(function (b) { b.remove(); }); }
  var has = { photos: ((C.gallery || {}).photos || []).some(function (g) { return g && g.photo; }), fam: !!(C.families && ((C.families.bride || {}).parents || (C.families.groom || {}).parents)) };
  if (!has.photos) drop('gallery');
  if (!has.fam) drop('families');
  if (!D.first || !D.second) drop('dates');
  if (!(C.raceStart || {}).show) drop('race');
  if (!(C.pinboard || {}).clipping || !C.pinboard.cameTrue) { drop('vision'); }
  if (!(C.message || {}).text) drop('message');
  $$('.menu nav em').forEach(function (e, i) { e.textContent = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i]; });
  // a couple's own photo on the record sleeve fills it; the painting stands on its own paper
  if (!/^img\/painting/.test((C.firstNote || {}).picture || '')) $('.sleeve').classList.add('is-photo');
  (function () {
    var shots = ((C.closer || {}).photos || []).filter(function (p) { return p && p.photo; }).slice(0, 2), box = $('#polas');
    box.innerHTML = shots.map(function (p, i) { return '<figure class="pola p' + (i + 1) + '" data-reveal><img src="' + esc(p.photo) + '" alt="" loading="lazy"><figcaption>' + esc(p.caption) + '</figcaption></figure>'; }).join('');
    box.classList.toggle('one', shots.length === 1); if (!shots.length) box.hidden = true;
    var pm = $('#pmText'), t = String((C.postcard || {}).postmark || '').toUpperCase().trim() + ' · ';
    if (pm) pm.textContent = t.length > 3 ? Array(Math.max(1, Math.round(33 / t.length)) + 1).join(t) : '';
  })();
  var first = C.bride, second = C.groom, guest = { to: '', go: '', events: C.events };
  document.title = first + ' & ' + second + ' · ' + made.days;
  // long names step down until they fit the line; the brush word on the pinboard does the same
  function fitNames() {
    $$('.names, .cv-names, .foot-names, .fam-name').forEach(function (el) {
      el.style.fontSize = '';
      var room = Math.min(el.parentNode.clientWidth, window.innerWidth) - 28, parts = $$('.nm, #cvA, #cvB', el), wide = parts.length ? Math.max.apply(null, parts.map(function (p) { return p.scrollWidth; })) : el.scrollWidth;
      if (room > 0 && wide > room) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * room / wide) + 'px';
    });
    var w = $('#mfWord'); if (w) { w.style.fontSize = ''; var l = w.getComputedTextLength(); if (l > 520) w.style.fontSize = (150 * 520 / l) + 'px'; }
  }
  window.addEventListener('resize', fitNames);

  /* ---------- Sound (js/sound.js): a stand-in keeps everything working if that file is missing ---------- */
  var RS = window.RRsound || { on: false, music: null, sfx: function () {}, start: function () {}, stop: function () {}, unlock: function () {} };

  /* ---------- Cover: a wax seal; tapping it opens the invite and starts the song ---------- */
  window.RRcover = (function () {
    var cover = $('#cover'), root = document.documentElement;
    if (!cover) return Promise.resolve();
    root.classList.add('covered');
    try { history.scrollRestoration = 'manual'; } catch (e) {}
    window.scrollTo(0, 0);
    if (!RS.music) $('#coverQuiet').hidden = true;
    cover.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
    if (!reduce) {
      var fallCols = ['#FFB547', '#F2795B', '#D6457A', '#FFCF80', '#FF9EAE'];
      for (var f = 0; f < 14; f++) {
        var fp = document.createElement('i'); fp.className = 'cv-fall'; fp.setAttribute('aria-hidden', 'true');
        fp.style.left = (Math.random() * 100).toFixed(1) + '%'; fp.style.background = fallCols[f % fallCols.length];
        fp.style.setProperty('--fd', (8 + Math.random() * 6).toFixed(1) + 's');
        fp.style.setProperty('--fdl', (-Math.random() * 12).toFixed(1) + 's');
        fp.style.setProperty('--fx', ((Math.random() - 0.5) * 120).toFixed(0) + 'px');
        var fz = 0.6 + Math.random() * 0.7; fp.style.width = (10 * fz).toFixed(1) + 'px'; fp.style.height = (14 * fz).toFixed(1) + 'px';
        cover.appendChild(fp);
      }
    }
    return new Promise(function (resolve) {
      function open(withSound) {
        if (cover.classList.contains('opening')) return;
        if (withSound) RS.start(); else RS.unlock();
        RS.sfx('open');
        cover.classList.add('opening');
        if (!reduce) burst($('#coverOpen'));
        setTimeout(function () { root.classList.remove('covered'); window.scrollTo(0, 0); resolve(); }, reduce ? 0 : 700);
        setTimeout(function () { if (cover.parentNode) cover.parentNode.removeChild(cover); }, reduce ? 400 : 1700);
      }
      $('#coverOpen').addEventListener('click', function () { open(true); });
      $('#coverQuiet').addEventListener('click', function () { open(false); });
    });
  })();

  // a handful of marigold and rose petals fly out of the seal when it opens
  function burst(from) {
    var r = from.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var cols = ['#FFB547', '#F2795B', '#D6457A', '#FFCF80', '#FF9EAE', '#E2581B'], box = document.body;
    for (var i = 0; i < 30; i++) {
      var p = document.createElement('i'), ang = Math.random() * 6.283, dist = 120 + Math.random() * Math.max(window.innerWidth, window.innerHeight) * 0.45;
      p.className = 'cv-petal';
      p.style.left = cx + 'px'; p.style.top = cy + 'px'; p.style.background = cols[i % cols.length];
      p.style.setProperty('--x', (Math.cos(ang) * dist).toFixed(0) + 'px');
      p.style.setProperty('--y', (Math.sin(ang) * dist + 80).toFixed(0) + 'px');
      p.style.setProperty('--r', (Math.random() * 720 - 360).toFixed(0) + 'deg');
      p.style.setProperty('--s', (0.6 + Math.random() * 0.9).toFixed(2));
      box.appendChild(p);
      p.addEventListener('animationend', function () { this.parentNode.removeChild(this); });
    }
  }

  /* ---------- Split text into letters ---------- */
  function letters(el) {
    var text = el.textContent, i = 0;
    el.setAttribute('aria-label', text);
    el.textContent = '';
    text.split(' ').forEach(function (word, w) {
      if (w) el.appendChild(document.createTextNode(' '));
      var ws = document.createElement('span');
      ws.style.display = 'inline-block'; ws.style.whiteSpace = 'nowrap';
      ws.setAttribute('aria-hidden', 'true');
      word.split('').forEach(function (ch) {
        var s = document.createElement('span');
        s.className = 'char'; s.textContent = ch; s.style.setProperty('--i', i++);
        ws.appendChild(s);
      });
      el.appendChild(ws);
    });
  }

  /* ---------- Icons (each stroke draws itself) ---------- */
  var ICONS = {
    church: '<path pathLength="1" d="M24 3v8M20.5 6.5h7"/><path pathLength="1" d="M12 23 24 12l12 11"/><path pathLength="1" d="M15 20.5V43h18V20.5"/><path pathLength="1" d="M21 43v-7.5a3 3 0 0 1 6 0V43"/><path pathLength="1" d="M6 43h36"/><circle pathLength="1" cx="24" cy="26" r="2.6"/>',
    glasses: '<g transform="rotate(-14 17 24)"><path pathLength="1" d="M13 7h8l-1.2 13.5a2.8 2.8 0 0 1-5.6 0z"/><path pathLength="1" d="M17 23.4V38M13 38h8"/></g><g transform="rotate(14 31 24)"><path pathLength="1" d="M27 7h8l-1.2 13.5a2.8 2.8 0 0 1-5.6 0z"/><path pathLength="1" d="M31 23.4V38M27 38h8"/></g><path pathLength="1" d="M24 2v3.5M20 3.5l1.6 2.6M28 3.5l-1.6 2.6"/>',
    home: '<path pathLength="1" d="M7 22 24 8l17 14"/><path pathLength="1" d="M11 19v23h26V19"/><path pathLength="1" d="M21 42v-9h6v9"/><path pathLength="1" d="M24 27.5c-1.6-1.6-4.4-.6-4.4 1.6 0 2.2 4.4 4.6 4.4 4.6s4.4-2.4 4.4-4.6c0-2.2-2.8-3.2-4.4-1.6z" transform="translate(0 -9)"/>',
    diya: '<path pathLength="1" d="M7 30c3 8 31 8 34 0z"/><path pathLength="1" d="M41 30l4-3"/><path pathLength="1" d="M24 28c-4.5-4-3-9 0-15 3 6 4.5 11 0 15z"/><path pathLength="1" d="M18 40h12M20 44h8"/><path pathLength="1" d="M24 4v3M14.5 8l2 2M33.5 8l-2 2"/>',
    star: '<path pathLength="1" d="M24 5l3.2 15.8L43 24l-15.8 3.2L24 43l-3.2-15.8L5 24l15.8-3.2z"/><path pathLength="1" d="M39 6v6M36 9h6M9 37v5M6.5 39.5h5"/>',
    lock: '<rect pathLength="1" x="11" y="21" width="26" height="21" rx="2"/><path pathLength="1" d="M16 21v-6a8 8 0 0 1 16 0v6"/><path pathLength="1" d="M24 29v5"/>'
  };
  function icon(name) { return '<svg viewBox="0 0 48 48" aria-hidden="true">' + ICONS[name] + '</svg>'; }

  /* ---------- Calendar file ---------- */
  function ics(e) {
    function utc(x) { return new Date(x).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''); }
    var end = e.end || +new Date(e.start) + 3 * 36e5, where = [e.venue, e.place].filter(Boolean).join(', ');
    var body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Wedding Invite Co.//Invite//EN', 'BEGIN:VEVENT',
      'UID:' + utc(e.start) + '-' + C.events.indexOf(e) + '@theweddinginviteco.xyz', 'DTSTAMP:' + utc(Date.now()),
      'DTSTART:' + utc(e.start), 'DTEND:' + utc(end),
      'SUMMARY:' + first + ' & ' + second + ' · ' + e.name, 'LOCATION:' + where.replace(/,/g, '\\,'),
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
    a.download = 'invitation.ics';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function wa(text) { return 'https://wa.me/' + String(C.whatsapp).replace(/\D/g, '') + '?text=' + encodeURIComponent(text); }

  /* ---------- Events ---------- */
  (function renderEvents() {
    var list = $('#eventList'), tl = $('#timeline');
    var days = [];
    guest.events.forEach(function (e) {
      var d = days[days.length - 1];
      if (!d || d.date !== ymd(e.start)) days.push(d = { date: ymd(e.start), day: fmt(e.start, { day: '2-digit' }), dayName: fmt(e.start, { weekday: 'long' }), month: fmt(e.start, { month: 'long', year: 'numeric' }), items: [] });
      d.items.push(e);
    });
    list.innerHTML = days.map(function (d) {
      return '<div class="day"><p class="day-h" data-reveal><b>' + d.day + '</b><span>' + d.dayName + '<br>' + d.month + '</span></p>' +
        d.items.map(function (e, i) {
          var actions = '';
          if (e.map) actions += '<a class="btn ghost small" href="' + esc(e.map) + '" target="_blank" rel="noopener">Directions</a>';
          else if (C.whatsapp) actions += '<a class="btn ghost small" href="' + wa('Hi! Could you share the location for the ' + e.name + '?') + '" target="_blank" rel="noopener">Ask for location</a>';
          actions += '<button class="btn ghost small" data-ics="' + C.events.indexOf(e) + '">+ Calendar</button>';
          var art = e.picture ? '<div class="ev-pic"><img src="' + esc(e.picture) + '"' + (/^img\/ev-/.test(e.picture) ? '' : ' class="is-photo"') + ' alt="" loading="lazy" decoding="async"></div>' : '<div class="ev-icon">' + icon('star') + '</div>';
          return '<article class="ev ev-star' + (e.picture ? ' has-pic' : '') + '" data-reveal style="--d:' + (i * 0.12) + 's">' + art +
            '<p class="ev-kicker">' + esc(e.kind) + '</p><h3 class="ev-title">' + esc(e.name) + '</h3>' +
            '<p class="ev-time">' + [clock(e.start), e.end ? clock(e.end) : ''].filter(Boolean).join(' – ') + '</p><p class="ev-venue">' + [e.venue, e.place].filter(Boolean).map(esc).join('<br>') + '</p>' +
            (e.note ? '<p class="ev-note">' + esc(e.note) + '</p>' : '') +
            '<div class="ev-actions">' + actions + '</div></article>';
        }).join('') + '</div>';
    }).join('');
    list.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-ics]');
      if (b) ics(C.events[+b.dataset.ics]);
    });
  })();

  /* ---------- Families ---------- */
  (function renderFamilies() {
    if (!$('#famGrid')) return;
    function fam(f) {
      f = f || {}; var parents = esc(f.parents).split(/\s*&amp;\s*/).join(' <i>&amp;</i> ');
      return '<div class="fam" data-reveal><p class="fam-label">' + esc(f.label) + '</p><p class="fam-name" data-letters>' + esc(f.name) + '</p>' +
        '<p class="fam-rel">' + esc(f.relation) + '</p><p class="fam-parents">' + parents + '</p>' +
        '<p class="fam-house">' + esc(f.house) + '</p><p class="fam-sib">' + esc(f.siblings).split(' · ').join('<br>') + '</p></div>';
    }
    var a = C.families.bride, b = C.families.groom;
    $('#famGrid').innerHTML = fam(a) + '<div class="fam-and" data-reveal>&amp;</div>' + fam(b);
  })();

  /* ---------- Gallery + lightbox ---------- */
  (function renderGallery() {
    var m = $('#masonry'); if (!m) return;
    var shots = C.gallery.photos.filter(function (g) { return g && g.photo; });
    m.innerHTML = shots.map(function (g, i) {
      return '<figure class="tile" data-reveal style="--d:' + ((i % 3) * 0.1) + 's" data-i="' + i + '"><img src="' + esc(g.photo) + '" alt="' + esc(g.caption) +
        '" loading="lazy">' + (g.caption ? '<figcaption>' + esc(g.caption) + '</figcaption>' : '') + '</figure>';
    }).join('') + (shots.length % 2 ? '<figure class="tile more" data-reveal><div><span></span><p>More memories<br>to come.</p></div></figure>' : '');
    var lb = $('#lightbox'), img = $('img', lb), cap = $('.lb-cap', lb);
    m.addEventListener('click', function (e) {
      var t = e.target.closest('.tile[data-i]'); if (!t) return;
      var g = shots[+t.dataset.i];
      img.src = g.photo; img.alt = g.caption; cap.textContent = g.caption; lb.hidden = false;
      document.body.style.overflow = 'hidden';
    });
    lb.addEventListener('click', function () { lb.hidden = true; document.body.style.overflow = ''; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) lb.click(); });
  })();

  // letters after all rendering
  $$('[data-letters]').forEach(letters);
  fitNames(); if (document.fonts) document.fonts.ready.then(function () { fitNames(); window.dispatchEvent(new Event('resize')); });

  /* ---------- Wave bars ---------- */
  $$('.wave i').forEach(function (b, i, all) {
    var u = i / (all.length - 1), env = Math.exp(-Math.pow((u - 0.5) / 0.3, 2));
    b.style.setProperty('--a', (0.18 + env * (0.45 + 0.37 * Math.abs(Math.sin(i * 1.7)))).toFixed(2));
    b.style.setProperty('--i', i);
  });
  if ($('#firstMsg')) { $('#firstMsg').textContent = C.message.text; $('#ava').textContent = (C.message.from || first || '').trim().charAt(0).toUpperCase(); }

  /* ---------- Reveal on scroll ---------- */
  var hooks = {};
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      io.unobserve(en.target);
      var h = hooks[en.target.id]; if (h) h();
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal]').forEach(function (el) { io.observe(el); });

  /* ---------- Sky: drifting stars ---------- */
  var sky = (function () {
    var c = $('#sky'), x = c.getContext('2d'), w = 0, h = 0, stars = [], last = 0, shoot = null, nextShoot = 6000;
    function init() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var nw = window.innerWidth, nh = window.innerHeight;
      c.width = nw * dpr; c.height = nh * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (nw !== w) {
        var n = Math.round(nw * nh / 4600);
        stars = [];
        for (var i = 0; i < n; i++) stars.push({ x: Math.random() * nw, y: Math.random() * nh, r: Math.random() * 1.05 + 0.25, a: Math.random() * 0.55 + 0.2, s: Math.random() * 1.6 + 0.4, p: Math.random() * 6.3, z: Math.random() * 0.7 + 0.15, g: Math.random() < 0.14 });
      }
      w = nw; h = nh;
    }
    function frame(t) {
      requestAnimationFrame(frame);
      if (t - last < 33 || document.hidden) return;
      last = t;
      x.clearRect(0, 0, w, h);
      var sy = window.scrollY;
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var y = ((s.y - sy * s.z * 0.12 - t * 0.002 * s.z) % h + h) % h;
        var a = s.a * (0.55 + 0.45 * Math.sin(t * 0.001 * s.s + s.p));
        x.fillStyle = s.g ? 'rgba(226,196,135,' + a + ')' : 'rgba(245,238,226,' + a + ')';
        x.beginPath(); x.arc(s.x, y, s.r, 0, 6.283); x.fill();
      }
      if (!reduce) {
        if (!shoot && t > nextShoot) shoot = { x: Math.random() * w * 0.7 + w * 0.2, y: Math.random() * h * 0.4, t0: t };
        if (shoot) {
          var k = (t - shoot.t0) / 900;
          if (k >= 1) { shoot = null; nextShoot = t + 9000 + Math.random() * 9000; }
          else {
            var hx = shoot.x - k * 220, hy = shoot.y + k * 110;
            var gr = x.createLinearGradient(hx, hy, hx + 70, hy - 35);
            gr.addColorStop(0, 'rgba(245,238,226,' + (0.8 * Math.sin(k * Math.PI)) + ')'); gr.addColorStop(1, 'rgba(245,238,226,0)');
            x.strokeStyle = gr; x.lineWidth = 1; x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx + 70, hy - 35); x.stroke();
          }
        }
      }
    }
    init(); requestAnimationFrame(frame);
    return { resize: init };
  })();

  /* ---------- Opening: waveform lifts into a constellation ---------- */
  var hero = $('#top');
  var RRsky = window.RRsky = { boost: 0, points: function () { return []; } };
  (function opening() {
    var cv = $('#heroCanvas'), ctx = cv.getContext('2d'), W, H, y0, amp, zone, pts, dust = [], t0 = null, settled = false;
    var CON = [[0.08, 0.74], [0.19, 0.5], [0.3, 0.6], [0.41, 0.34], [0.5, 0.46], [0.6, 0.24], [0.71, 0.42], [0.81, 0.36], [0.92, 0.66]];
    var BRIGHT = { 0: 1, 4: 1, 8: 1 };
    function layout() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var grp = $('#skyGrp'), tf = grp.style.transform; grp.style.transform = 'none';
      var hr = grp.getBoundingClientRect(), nr = $('.names').getBoundingClientRect();
      grp.style.transform = tf;
      y0 = nr.top - hr.top + nr.height * 0.5;
      amp = Math.min(H * 0.07, 54);
      var top = 78, bot = nr.top - hr.top - 18;
      if (bot - top < 70) { top = Math.max(60, bot - 90); }
      var zh = clamp(bot - top, 60, 120);
      zone = { top: top + (bot - top - zh) * 0.6, h: zh };
      var xm = Math.min(W * 0.84, 560), x0 = (W - xm) / 2;
      pts = CON.map(function (p) { return { x: x0 + p[0] * xm, y: zone.top + p[1] * zone.h }; });
    }
    function wave(u, t, a) {
      var env = Math.exp(-Math.pow((u - 0.5) / 0.3, 2));
      return y0 + env * a * (Math.sin(u * 22 + t * 0.004) * 0.55 + Math.sin(u * 47 - t * 0.006) * 0.3 + Math.sin(u * 93 + t * 0.009) * 0.15);
    }
    var ease = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
    function star(x, y, r, a, bright) {
      ctx.fillStyle = 'rgba(245,232,200,' + a + ')';
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
      if (bright) {
        var g = ctx.createRadialGradient(x, y, 0, x, y, r * 7);
        g.addColorStop(0, 'rgba(226,196,135,' + 0.45 * a + ')'); g.addColorStop(1, 'rgba(226,196,135,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 7, 0, 6.283); ctx.fill();
        ctx.strokeStyle = 'rgba(245,232,200,' + 0.5 * a + ')'; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(x - r * 5, y); ctx.lineTo(x + r * 5, y); ctx.moveTo(x, y - r * 5); ctx.lineTo(x, y + r * 5); ctx.stroke();
      }
    }
    function drawWave(t, reveal, a, alpha) {
      if (alpha <= 0) return;
      var x0 = W * 0.05, x1 = W * 0.95, n = 240, end = Math.floor(n * reveal);
      var g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, 'rgba(196,154,74,0)'); g.addColorStop(0.25, 'rgba(196,154,74,' + alpha + ')');
      g.addColorStop(0.5, 'rgba(236,210,150,' + alpha + ')'); g.addColorStop(0.75, 'rgba(196,154,74,' + alpha + ')'); g.addColorStop(1, 'rgba(196,154,74,0)');
      [[1, 1.3, 0], [0.55, 0.8, 1.7]].forEach(function (L) {
        ctx.strokeStyle = g; ctx.globalAlpha = L[0]; ctx.lineWidth = L[1];
        ctx.shadowColor = 'rgba(226,196,135,.6)'; ctx.shadowBlur = 10;
        ctx.beginPath();
        for (var i = 0; i <= end; i++) {
          var u = i / n, x = x0 + u * (x1 - x0), y = wave(u, t + L[2] * 900, a * L[0]);
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      });
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    }
    function frame(now) {
      if (t0 === null) t0 = now;
      var t = now - t0;
      ctx.clearRect(0, 0, W, H);
      var x0 = W * 0.05, x1 = W * 0.95;
      // 1. draw the waveform left to right, then swell
      var reveal = ease(clamp((t - 500) / 1800, 0, 1));
      var swell = 1 + 0.7 * ease(clamp((t - 2300) / 800, 0, 1));
      var lift = ease(clamp((t - 3100) / 1400, 0, 1));
      drawWave(t, reveal, amp * swell, 1 - lift);
      // 2. dust rises off the peaks
      if (t > 3000 && t < 3700 && dust.length < 46) {
        for (var d = 0; d < 3; d++) { var u = Math.random(); dust.push({ x: x0 + u * (x1 - x0), y: wave(u, t, amp * swell), vy: -(0.02 + Math.random() * 0.05), vx: (Math.random() - 0.5) * 0.02, b: t, life: 1400 + Math.random() * 1400, r: Math.random() * 1 + 0.4 }); }
      }
      dust = dust.filter(function (p) {
        var k = (t - p.b) / p.life; if (k >= 1) return false;
        star(p.x + p.vx * (t - p.b), p.y + p.vy * (t - p.b), p.r, Math.sin(k * Math.PI) * 0.8, false);
        return true;
      });
      // 3. peaks travel up to become the constellation
      if (t > 3000) {
        var lines = clamp((t - 4300) / 1500, 0, 1) * (pts.length - 1);
        ctx.strokeStyle = 'rgba(196,154,74,.5)'; ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (var i = 0; i < pts.length - 1 && i < lines; i++) {
          var f = clamp(lines - i, 0, 1), A = pts[i], B = pts[i + 1];
          ctx.moveTo(A.x, A.y); ctx.lineTo(A.x + (B.x - A.x) * f, A.y + (B.y - A.y) * f);
        }
        ctx.stroke();
        pts.forEach(function (p, i) {
          var u = (p.x - x0) / (x1 - x0), sy = wave(u, 3100, amp * 1.7);
          var y = sy + (p.y - sy) * lift;
          var tw = 0.75 + 0.25 * Math.sin(t * 0.002 + i * 1.3);
          star(p.x, y, BRIGHT[i] ? 2 : 1.3, Math.min(1, lift * 1.5) * tw, BRIGHT[i] && lift > 0.6);
        });
      }
      if (t > 3500 && !hero.classList.contains('named')) name();
      if (t < 6200) requestAnimationFrame(frame);
      else { settled = true; idle(); }
    }
    function still(t) {
      var bo = RRsky.boost;
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(196,154,74,' + (0.5 + 0.4 * bo) + ')'; ctx.lineWidth = 0.8 + 0.6 * bo; ctx.beginPath();
      pts.forEach(function (p, i) { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.stroke();
      pts.forEach(function (p, i) { star(p.x, p.y, (BRIGHT[i] ? 2 : 1.3) * (1 + bo * 0.7), Math.min(1, 0.75 + 0.25 * Math.sin(t * 0.002 + i * 1.3) + bo * 0.4), !!BRIGHT[i] || bo > 0.4); });
    }
    // the city scene (js/city.js) reads the constellation in screen pixels and lights it up
    RRsky.points = function () {
      var r = cv.getBoundingClientRect(), kx = r.width / W, ky = r.height / H;
      return pts.map(function (p) { return { x: r.left + p.x * kx, y: r.top + p.y * ky }; });
    };
    var visible = true, lastIdle = 0;
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(hero);
    function idle(now) {
      requestAnimationFrame(idle);
      if (!visible || document.hidden || (now || 0) - lastIdle < 40) return;
      lastIdle = now || 0; still(now || 0);
    }
    function name() {
      hero.classList.add('named');
      setTimeout(function () { $('#bar').classList.add('ready'); }, 1400);
    }
    layout();
    window.addEventListener('resize', function () { layout(); if (settled) still(performance.now()); });
    if (reduce) { name(); settled = true; still(0); return; }
    window.RRcover.then(function () {
      setTimeout(function () { document.body.classList.add('lit'); }, 60);
      requestAnimationFrame(frame);
    });
  })();
  window.addEventListener('scroll', function once() { $('#bar').classList.add('ready'); window.removeEventListener('scroll', once); }, { passive: true });

  /* ---------- Scroll-linked motion ---------- */
  function prog(el, start, span) {
    var r = el.getBoundingClientRect(), vh = window.innerHeight;
    return clamp((vh * start - r.top) / (span || r.height), 0, 1);
  }
  var vinyl = $('#vinyl'), dawn = $('#dawn'), meet = $('#meet'), dateLine = $('.date-line'), tl = $('#timeline'),
    bar = $('#bar'), fl = $('#floatRsvp'), rsvp = $('#rsvp'), wishes = $('#wishes'), menu = $('#menu');
  var mA = $('.star-a', meet), mB = $('.star-b', meet);
  function q(t) { var u = 1 - t; return { x: u * u * 20 + 2 * u * t * 160 + t * t * 300, y: u * u * 50 + 2 * u * t * -10 + t * t * 50 }; }
  var ticking = false;
  function onScroll() {
    ticking = false;
    var sy = window.scrollY, vh = window.innerHeight;
    var pv = prog($('#story'), 0.85, vh * 0.8);
    vinyl.style.setProperty('--vx', (pv * 24).toFixed(2) + '%');
    vinyl.style.setProperty('--vr', (sy * 0.22).toFixed(1) + 'deg');
    var msg = $('#message'), pm = msg ? prog(msg, 1, msg.offsetHeight + vh) : 0;
    if (dawn) dawn.style.setProperty('--warm', (Math.sin(pm * Math.PI) * 0.6).toFixed(3));
    var pc = clamp((prog(meet, 0.92, vh * 0.5)), 0, 1) * 0.5;
    var a = q(pc), b = q(1 - pc);
    mA.setAttribute('cx', a.x.toFixed(1)); mA.setAttribute('cy', a.y.toFixed(1));
    mB.setAttribute('cx', b.x.toFixed(1)); mB.setAttribute('cy', b.y.toFixed(1));
    meet.classList.toggle('met', pc > 0.49);
    if (dateLine) { var pd = prog(dateLine, 0.8, vh * 0.35); dateLine.style.setProperty('--p', pd.toFixed(3)); dateLine.classList.toggle('full', pd >= 1); }
    var pt = clamp((vh * 0.62 - tl.getBoundingClientRect().top) / tl.offsetHeight, 0, 1);
    $('#tlFill').style.setProperty('--p', pt.toFixed(3)); tl.style.setProperty('--p', pt);
    var heroEnd = hero.offsetHeight - vh;
    bar.classList.toggle('solid', sy > Math.max(40, heroEnd - 10));
    var rr = rsvp.getBoundingClientRect(), wr = wishes.getBoundingClientRect();
    var inForms = (rr.top < vh * 0.8 && rr.bottom > 0) || (wr.top < vh && wr.bottom > 0);
    fl.classList.toggle('show', sy > Math.max(vh * 0.9, heroEnd + vh * 0.5) && !inForms && menu.hidden);
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', function () { sky.resize(); onScroll(); });
  onScroll();
  new IntersectionObserver(function (e, obs) {
    if (!e[0].isIntersecting) return;
    obs.disconnect(); setTimeout(function () { RS.sfx('needle'); }, 350);
  }, { threshold: 0.7 }).observe(vinyl);

  /* ---------- Chapter II: the phone conversation ----------
     It starts only once the whole phone is on screen, and the message bubble and its pop always land
     together while the phone is in view (if the guest has scrolled away, they wait for the phone to come back). */
  (function phoneChat() {
    var p = $('#phone'), stage = 0, waiting = false; if (!p) return;
    if (reduce) { p.className += ' s2 s3 s4'; return; }
    function whole() {
      var r = p.getBoundingClientRect(), vh = window.innerHeight;
      return (r.top >= -8 && r.bottom <= vh * 0.97) || (r.height > vh * 0.85 && r.top <= vh * 0.12 && r.bottom >= vh * 0.6);
    }
    function visible() { var r = p.getBoundingClientRect(), vh = window.innerHeight; return r.top < vh * 0.8 && r.bottom > vh * 0.25; }
    function message() {
      if (!visible()) { waiting = true; return; }
      waiting = false; stage = 2;
      p.classList.add('s2'); RS.sfx('pop');
      setTimeout(function () { p.classList.add('s3'); }, 1050);
      setTimeout(function () { p.classList.add('s4'); }, 1750);
      window.removeEventListener('scroll', check);
    }
    function check() {
      if (stage === 0 && whole()) { stage = 1; setTimeout(function () { p.classList.add('s1'); }, 250); setTimeout(message, 1650); }
      else if (waiting && whole()) message();
    }
    window.addEventListener('scroll', check, { passive: true }); check();
  })();

  /* ---------- Chapter IV: the vision board ---------- */
  (function vision() {
    var stage = $('#boardStage'), flip = $('#flip'), line = $('#visionLine'), script = $('#manifest'), card = $('#postcard'), timer = null; if (!stage) return;
    function turn() {
      if (stage.classList.contains('turned')) return;
      clearTimeout(timer);
      stage.classList.add('lift', 'turned');
      RS.sfx('whoosh');
      flip.setAttribute('aria-label', first + ' and ' + second + ', years later');
      setTimeout(function () { line.classList.add('is-in'); }, 900);
      setTimeout(function () { script.classList.add('is-in'); }, 1900);
      setTimeout(function () { card.classList.add('is-in'); }, reduce ? 0 : 4400);
      if (!reduce) { setTimeout(function () { RS.sfx('chime'); }, 1900 + 2300); setTimeout(function () { RS.sfx('stamp'); }, 4400 + 1300); }
    }
    hooks.boardStage = function () {
      setTimeout(function () { stage.classList.add('lift'); }, reduce ? 0 : 1100);
      timer = setTimeout(turn, reduce ? 300 : 4200);
    };
    flip.addEventListener('click', turn);
    // a guest who scrolls on before the clipping turns still finds the words and the postcard waiting
    if ('IntersectionObserver' in window) [line, script, card].forEach(function (el) {
      if (!el) return;
      var io = new IntersectionObserver(function (es) { if (!es[0].isIntersecting) return; io.disconnect(); turn(); setTimeout(function () { el.classList.add('is-in'); }, reduce ? 0 : 350); }, { threshold: .35 });
      io.observe(el);
    });
  })();

  /* ---------- Lights out + countdown ---------- */
  (function countdown() {
    var target = new Date(C.start).getTime();
    var els = { d: $('#cdD'), h: $('#cdH'), m: $('#cdM'), s: $('#cdS') };
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function tick() {
      var diff = Math.max(0, target - Date.now());
      var s = Math.floor(diff / 1000);
      els.d.textContent = Math.floor(s / 86400); els.h.textContent = pad(Math.floor(s / 3600) % 24);
      els.m.textContent = pad(Math.floor(s / 60) % 60); els.s.textContent = pad(s % 60);
    }
    tick(); setInterval(tick, 1000);
  })();

  /* ---------- The grid: start lights and the car ----------
     As the guest scrolls through #race the five red lights come on one by one (a beep each) while the car revs.
     At OUT they all go out, the bottom row turns green and the car launches: smoke, rubber, the engine.
     Scrolling back up rolls the car back onto the grid. */
  (function race() {
    var R = $('#race'); if (!R) return;
    var reds = $$('#race .lamp.red'), greens = $$('#race .lamp.green'), car = $('#raceCar');
    var ON = [0.14, 0.23, 0.32, 0.41, 0.5], OUT = 0.62, lit = -1, gone = false, ticking = false;
    function set(n, go) {
      reds.forEach(function (l, i) { l.classList.toggle('on', !go && i < n); });
      greens.forEach(function (l) { l.classList.toggle('on', go); });
      R.style.setProperty('--rv', (0.5 + n * 0.35).toFixed(2));
      R.style.setProperty('--spill', go ? 'rgba(90, 255, 100, .2)' : 'rgba(255, 45, 28, ' + (n * 0.07).toFixed(2) + ')');
      R.classList.toggle('rev', n > 0 && !go);
    }
    if (reduce) { set(0, true); R.classList.add('still'); return; }
    function frame() {
      ticking = false;
      var vh = window.innerHeight, r = R.getBoundingClientRect(), len = R.offsetHeight - vh;
      var p = len > 0 ? clamp(-r.top / len, 0, 1) : 0;
      // the gantry drops in and the car rolls up onto the grid as the scene arrives
      var a = clamp(1 - r.top / vh, 0, 1), e = 1 - Math.pow(1 - a, 3);
      car.style.setProperty('--roll', (1 - e).toFixed(3));
      R.style.setProperty('--gin', e.toFixed(3));
      var n = 0; ON.forEach(function (t) { if (p >= t) n++; });
      var go = gone ? p >= OUT - 0.05 : p >= OUT;   // a little slack so a wobble at the line doesn't relaunch it
      if (n === lit && go === gone) return;
      if (!go && lit >= 0 && n > lit) RS.sfx('beep');
      if (go && !gone) { car.classList.remove('back'); R.classList.add('go'); RS.sfx('go'); }
      if (!go && gone) { car.classList.add('back'); R.classList.remove('go'); void car.offsetWidth; car.classList.remove('back'); }
      set(n, go); lit = n; gone = go;
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
    window.addEventListener('resize', frame);
    frame();
  })();

  /* ---------- A few petals drifting down the whole page, carried on from the cover ---------- */
  (function drift() {
    if (reduce) return;
    var box = document.createElement('div'), cols = ['#FFB547', '#F2795B', '#D6457A', '#FFCF80', '#FF9EAE'];
    var n = window.innerWidth < 700 ? 9 : 13;
    box.className = 'drift'; box.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < n; i++) {
      var p = document.createElement('i'), z = 0.55 + Math.random() * 0.6;
      p.style.left = ((i + Math.random()) / n * 100).toFixed(1) + '%';   // spread across the width, not bunched
      p.style.background = cols[i % cols.length];
      p.style.width = (10 * z).toFixed(1) + 'px'; p.style.height = (14 * z).toFixed(1) + 'px';
      p.style.setProperty('--fd', (14 + Math.random() * 9).toFixed(1) + 's');
      p.style.setProperty('--fdl', (-Math.random() * 22).toFixed(1) + 's');
      p.style.setProperty('--fx', ((Math.random() - 0.5) * 140).toFixed(0) + 'px');
      p.style.setProperty('--o', (0.55 + Math.random() * 0.3).toFixed(2));
      box.appendChild(p);
    }
    document.body.appendChild(box);
    window.RRcover.then(function () { setTimeout(function () { box.classList.add('on'); }, 1800); });
  })();

  /* ---------- Navigation ---------- */
  var menuBtn = $('#menuBtn');
  $$('.menu nav button').forEach(function (b, i) { b.style.setProperty('--i', i); });
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', open);
    if (open) { menu.hidden = false; requestAnimationFrame(function () { menu.classList.add('open'); }); document.body.style.overflow = 'hidden'; bar.classList.add('solid'); }
    else { menu.classList.remove('open'); document.body.style.overflow = ''; setTimeout(function () { if (!menu.classList.contains('open')) menu.hidden = true; onScroll(); }, 350); }
  }
  menuBtn.addEventListener('click', function () { setMenu(menu.hidden); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-go]'); if (!b) return;
    var id = b.dataset.go, el = document.getElementById(id);
    if (!menu.hidden) setMenu(false);
    var top = id === 'top' ? 0 : el.getBoundingClientRect().top + window.scrollY - (id === 'rsvp' ? -20 : 40);
    window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  /* ---------- Sound switch: the equaliser turns the song and the little effects on and off ---------- */
  (function soundSwitch() {
    var snd = $('#sound');
    if (!window.RRsound) return;
    snd.hidden = false;
    function sync(on) {
      snd.setAttribute('aria-pressed', on ? 'true' : 'false');
      snd.setAttribute('aria-label', on ? 'Turn the sound off' : (RS.music ? 'Play our song' : 'Turn the sound on'));
    }
    sync(RS.on);
    document.addEventListener('rr:sound', function (e) { sync(e.detail); });
    snd.addEventListener('click', function () { if (RS.on) RS.stop(); else RS.start(); });
  })();
  if (C.whatsapp) { var w = $('#waLink'); w.href = wa('Hi! A question about the wedding:'); w.hidden = false; }

  /* ---------- RSVP ---------- */
  var RSVP = C.rsvp || {};
  function send(data) {
    if (!RSVP.endpoint) return new Promise(function (r) { setTimeout(r, 700); });   // the sample: nothing is sent
    return fetch(RSVP.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.ok === false) throw new Error(j.error || ''); }); });
  }
  (function rsvpForm() {
    var form = $('#rsvpForm'), checks = $('#eventChecks'), guests = $('#guests'), err = $('#rsvpErr');
    var opts = C.events.map(function (e) { return { t: esc(e.name), s: fmt(e.start, { weekday: 'short', day: 'numeric', month: 'short' }) + (e.venue ? ' · ' + esc(e.venue) : '') }; });
    if (!opts.length) checks.hidden = true;
    checks.insertAdjacentHTML('beforeend', opts.map(function (o) {
      return '<label><input type="checkbox" name="ev" value="' + o.t + '" checked><span><i><b>' + o.t + '</b><small>' + o.s + '</small></i></span></label>';
    }).join(''));
    form.addEventListener('click', function (e) {
      var b = e.target.closest('[data-step]'); if (!b) return;
      guests.textContent = clamp(+guests.textContent + +b.dataset.step, 1, 12);
    });
    form.addEventListener('change', function () {
      var yes = form.attending.value === 'Yes';
      checks.hidden = !yes || !opts.length; $('#guestsField').hidden = !yes;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); err.textContent = '';
      var name = form.name.value.trim(), yes = form.attending.value === 'Yes';
      var evs = $$('input[name=ev]:checked', form).map(function (i) { return i.value; });
      if (!name) { err.textContent = 'Please tell us your name.'; form.name.focus(); return; }
      if (yes && opts.length && !evs.length) { err.textContent = 'Please choose at least one celebration.'; return; }
      var btn = $('button[type=submit]', form); btn.disabled = true; btn.textContent = 'Sending…';
      send({ name: name, attending: yes ? 'yes' : 'no', events: yes ? evs : [], guests: yes ? +guests.textContent : 1, phone: form.phone.value.trim(), message: form.message.value.trim() })
        .then(function () {
          $('#rsvpThanksH').textContent = 'Thank you, ' + name.split(' ')[0] + '.';
          $('#rsvpThanksB').textContent = (yes ? RSVP.thanks : RSVP.missed) || '';
          $('#rsvpThanks').hidden = false;
          RS.sfx('chime');
          form.classList.add('sent');
          var top = form.getBoundingClientRect().top;
          if (top < 0 || top > innerHeight * 0.6) form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        })
        .catch(function (x) { err.textContent = x.message || 'That didn’t go through. Please check your connection and try again.'; })
        .then(function () { btn.disabled = false; btn.textContent = RSVP.button || 'Send'; });
    });
  })();

  /* ---------- Wishes ---------- */
  (function wishForm() {
    var form = $('#wishForm'), wall = $('#wall'), err = $('#wishErr');
    function card(w) {
      return '<article class="wish">' + '<p>' + esc(w.message) + '</p><b>' + esc(w.name) + '</b></article>';
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault(); err.textContent = '';
      var name = form.name.value.trim(), msg = form.message.value.trim();
      if (!name || !msg) { err.textContent = 'Please add your name and a wish.'; return; }
      var btn = $('button[type=submit]', form); btn.disabled = true; btn.textContent = 'Sending…';
      send({ type: 'blessing', name: name, message: msg })
        .then(function () {
          wall.insertAdjacentHTML('afterbegin', card({ name: name, message: msg }));
          form.reset();
          btn.textContent = 'Thank you ✦';
          RS.sfx('pop');
          setTimeout(function () { btn.textContent = 'Send wish'; btn.disabled = false; }, 2600);
        })
        .catch(function () { err.textContent = 'That didn’t go through. Please try again.'; btn.disabled = false; btn.textContent = 'Send wish'; });
    });
    if (RSVP.endpoint) {
      fetch(RSVP.endpoint + (RSVP.endpoint.indexOf('?') < 0 ? '?' : '&') + 'action=blessings').then(function (r) { return r.json(); }).then(function (d) {
        if (d && d.blessings && d.blessings.length) { wall.innerHTML = d.blessings.map(function (w) { return card(w); }).join(''); }
      }).catch(function () {});
    }
  })();
})();
