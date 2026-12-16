/* Everything on the page that belongs to the families, from the settings (window.INVITE). Runs before the page's own script. */
(() => {
  'use strict';
  const C = window.INVITE, tz = C.timezone || 'Asia/Kolkata';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = t => { const d = document.createElement('i'); d.textContent = t == null ? '' : t; return d.innerHTML.replace(/"/g, '&quot;'); };
  const lines = t => esc(t).replace(/\n/g, '<br>').replace(/&amp; /g, '&amp;&nbsp;');
  const get = path => path.split('.').reduce((o, k) => (o == null ? o : o[k]), C);
  const hide = (el, on = true) => { if (el) el.hidden = on; };
  const fmt = (iso, o) => { const x = new Date(iso); return !iso || isNaN(x) ? '' : new Intl.DateTimeFormat('en-GB', { ...o, timeZone: tz }).format(x); };
  const clock = iso => fmt(iso, { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase(), weekday = iso => fmt(iso, { weekday: 'long' }), date = iso => fmt(iso, { day: 'numeric', month: 'long', year: 'numeric' });
  const join = (a, by) => a.filter(Boolean).join(by);
  const split = t => { const p = String(t || '').split(/\s*(?:&|\+|\band\b)\s*/i).filter(Boolean); return [p[0] || '', p.slice(1).join(' & ')].filter(Boolean); };
  const couples = { first: split((C.couples || {}).first), second: split((C.couples || {}).second) };

  const events = (C.events || []).filter(e => e && (e.name || e.venue)).map((e, i) => ({ ...e, start: e.start || (i ? '' : C.start) }));
  const main = events[0] || { name: '', start: C.start, venue: '', place: '' }, start = main.start || C.start;
  const made = { when: join([weekday(start), date(start), clock(start)], ' · '), where: join([main.venue, main.place], ', '), weekday: weekday(start), date: date(start), time: clock(start), venue: join([main.venue, main.place], ', ') };

  if (C.cover) C.cover.button = C.cover.button || 'Tap to open';   // without it nobody could open the invitation
  $$('[data-t]').forEach(el => { const k = el.dataset.t, v = k[0] === '@' ? made[k.slice(1)] : get(k); el.innerHTML = lines(v); hide(el, !v); });
  $$('[data-pair]').forEach(el => { el.innerHTML = couples[el.dataset.pair].map(esc).join(' &amp; '); hide(el, !el.innerHTML); });
  $$('[data-stack]').forEach(el => { el.innerHTML = couples[el.dataset.stack].map(esc).join('<span class="amp">&amp;</span>'); });
  $$('[data-names]').forEach(el => { el.innerHTML = couples[el.dataset.names].map(n => `<span data-fit>${esc(n)}</span>`).join('<i>&amp;</i>'); });
  if (!couples.first.length || !couples.second.length) { hide($('.hero-divider')); hide($('#gate .pair>i')); }
  $$('.when>div').forEach(x => hide(x, x.lastElementChild.hidden));

  // the church, by night at the top and by day further down
  const church = (C.church || {}).picture || '';
  $$('[data-church]').forEach(el => { if (el.dataset.alt) el.alt = main.venue || 'The church'; if (church) el.src = church; else hide(el.closest('.arch') || el); });
  document.body.classList.toggle('no-church', !church);

  // a few words of the invitation are set in gold
  let lead = lines(get('invite.text'));
  String(get('invite.goldWords') || '').split(',').map(w => esc(w.trim())).filter(Boolean).forEach(w => { lead = lead.split(w).join(`<em>${w}</em>`); });
  $('#lead').innerHTML = lead; hide($('#invite'), !lead);

  // which thread something belongs to: the first couple's (lilac), the second couple's (sage), or both (gold)
  const has = (text, names) => names.some(n => new RegExp('(^|[^\\p{L}])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\p{L}])', 'iu').test(text));
  const thread = (...texts) => { for (const t of texts) { const a = has(t || '', couples.first), b = has(t || '', couples.second); if (a && !b) return 'mauve'; if (b && !a) return 'sage'; if (a && b) return 'gold'; } return 'gold'; };

  $('#chapters').innerHTML = (get('story.chapters') || []).filter(c => c && (c.title || c.text)).map(c => {
    const t = thread(c.title, c.text), side = t === 'mauve' ? ' right' : t === 'sage' ? ' left' : '';
    return `<div class="chapter ${t}${side} reveal">` + (c.photo ? `<img class="mini" src="${esc(c.photo)}" alt="" style="object-position:center 20%">` : '') + (c.label ? `<div class="num">${esc(c.label)}</div>` : '') + (c.title ? `<h3>${lines(c.title)}</h3>` : '') + (c.text ? `<p>${lines(c.text)}</p>` : '') + '</div>';
  }).join('');
  $('#altarWhen').innerHTML = [made.where, join([join([weekday(start), date(start)], ', '), clock(start)], ' · ')].filter(Boolean).map(esc).join('<br>');

  // the two couples
  const card = (key, colour, i) => {
    const s = C[key] || {}, people = (s.people || []).filter(p => p && p.name); if (!people.length && !s.photo) return '';
    const badge = s.label ? `<span class="badge">${esc(s.label)}</span>` : '';
    return `<article class="ccard ${colour} reveal${i ? ' d1' : ''}${s.photo ? ' has-photo' : ''}">` + (s.photo ? `<div class="ph"><img src="${esc(s.photo)}" alt="${esc(people.map(p => p.name).join(' and '))}">${badge}</div>` : '') + (people.length ? '<div class="body">' : '<div hidden>') + (s.photo ? '' : badge)
      + people.map(p => `<div class="who">${p.role ? `<div class="role">${esc(p.role)}</div>` : ''}<div class="nm" data-fit>${esc(join([p.name, p.surname], ' '))}</div><div class="par">${lines(p.parents)}${p.house ? `<b>${esc(p.house)}</b>` : ''}</div></div>`).join('<div class="and">&amp;</div>') + '</div></article>';
  };
  const cards = [card('firstCouple', 'mauve', 0), card('secondCouple', 'sage', 1)].filter(Boolean);
  $('#cards').innerHTML = cards.join(''); $('#cards').dataset.n = cards.length; hide($('#couples'), !cards.length);

  // the day
  const mapOf = e => e.map || (join([e.venue, e.place], ', ') ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(join([e.venue, e.place], ', ')) : '');
  const many = new Set(events.filter(e => e.start).map(e => date(e.start))).size > 1;
  $('#timeline').innerHTML = events.map((e, i) => `<div class="titem reveal${i % 2 ? ' d1' : ''}">` + (e.start ? `<div class="t">${clock(e.start)}${many ? `<small>${fmt(e.start, { weekday: 'short', day: 'numeric', month: 'short' })}</small>` : ''}</div>` : '')
    + `<div><h4>${esc(e.name || e.venue)}</h4>` + (e.name && e.venue || e.place ? `<p>${esc(join([e.name && e.venue, e.place], ', '))}</p>` : '') + (e.note ? `<p>${lines(e.note)}</p>` : '')
    + `<div class="go">${mapOf(e) ? `<a target="_blank" rel="noopener" href="${esc(mapOf(e))}">Directions</a>` : ''}${e.start ? `<button type="button" data-save="${i}">Add to calendar</button>` : ''}</div></div></div>`).join('');

  // calendar: Google on Android and Windows, a file on Apple devices
  const stamp = x => new Date(x).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  $('#timeline').addEventListener('click', ev => {
    const b = ev.target.closest('[data-save]'); if (!b) return;
    const e = events[+b.dataset.save], title = join([e.name, join([couples.first.join(' & '), couples.second.join(' & ')], ' · ')], ' · '), loc = join([e.venue, e.place], ', '), a0 = stamp(e.start), a1 = stamp(+new Date(e.start) + 2 * 36e5);
    if (!/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)) { window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) + '&dates=' + a0 + '/' + a1 + '&location=' + encodeURIComponent(loc), '_blank', 'noopener'); return; }
    const safe = t => String(t).replace(/([\;,])/g, '\\$1'), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Wedding Invite Co.//Invite//EN', 'BEGIN:VEVENT', 'UID:' + a0 + '-' + b.dataset.save + '@theweddinginviteco.xyz', 'DTSTAMP:' + stamp(Date.now()), 'DTSTART:' + a0, 'DTEND:' + a1, 'SUMMARY:' + safe(title), 'LOCATION:' + safe(loc), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' }));
    a.download = 'wedding.ics'; document.body.append(a); a.click(); a.remove();
  });

  // the photographs, one group for each couple
  const group = (key, colour, names) => {
    const ps = ((C[key] || {}).photos || []).filter(p => p && p.photo), n = ps.length; if (!n) return '';
    return `<div class="gal-group ${colour}"><div class="gal-label reveal"><span class="script">${names.map(esc).join(' &amp; ')}</span></div><div class="gal ${n === 2 || n === 4 ? 'two' : n === 1 ? '' : 'three'}" data-n="${n}"${n % 2 && n > 1 ? ' data-odd' : ''}>${ps.map((p, i) => `<figure class="reveal${i % 2 ? ' d1' : ''}" tabindex="0" role="button" aria-label="Open photograph ${i + 1}"><img loading="lazy" src="${esc(p.photo)}" alt="${esc(names.join(' and '))}"></figure>`).join('')}</div></div>`;
  };
  $('#galleries').innerHTML = group('firstCouple', 'mauve', couples.first) + group('secondCouple', 'sage', couples.second); hide($('#moments'), !$('#galleries').innerHTML);

  // the homes
  const fams = (get('families.homes') || []).filter(f => f && (f.names || f.house));
  $('#fams').dataset.n = fams.length; hide($('#families'), !fams.length);
  $('#fams').innerHTML = fams.map((f, i) => `<div class="fam ${thread(f.note)} reveal${i ? ' d' + Math.min(i, 3) : ''}">${f.house ? `<div class="house">${esc(f.house)}</div>` : ''}<div class="pp">${lines(f.names)}</div>${f.note ? `<div class="of">${lines(f.note)}</div>` : ''}</div>`).join('');

  // the venue, the reply, the closing and the music
  $('#venueWhen').innerHTML = [join([weekday(start), date(start)], ', '), clock(start)].filter(Boolean).map(esc).join('<br>');
  const map = mapOf(main); if (map) $('#mapBtn').href = map; hide($('#mapBtn'), !map || !get('venue.button')); hide($('#venue'), !made.venue);
  window.replyForm($('#reply'), { rsvp: C.rsvp, events: events.map(e => e.name || e.venue), names: [...couples.first, ...couples.second] });
  $('#from').innerHTML = esc(get('closing.label')) + (get('closing.from') ? `<b>${lines(get('closing.from'))}</b>` : ''); hide($('#from'), !get('closing.from'));
  if (C.music) $('#audio').src = C.music;
  $$('.sec-head, .fin-head, .fin-blessing').forEach(h => hide(h, ![...h.children].some(x => !x.hidden && x.hasAttribute('data-t'))));
  window.INVITE_AT = new Date(start).getTime(); window.INVITE_DONE = get('day.done') || '';

  // long names step down in size until they sit on one line
  const fit = () => {
    $$('[data-fit]').forEach(el => {
      el.style.fontSize = '';
      const s = getComputedStyle(el.parentElement), room = Math.min(el.parentElement.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), innerWidth - 40);
      const r = document.createRange(); r.selectNodeContents(el); const w = r.getBoundingClientRect().width;
      if (room > 0 && w > room) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * room / w * .96).toFixed(1) + 'px';
    });
    // both couples at the top share one size
    const row = $('.hero-couples'); row.style.setProperty('--fit', 1);
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0, parts = [...row.children].filter(x => x.offsetWidth), need = parts.reduce((t, x) => t + x.offsetWidth, 0) + gap * (parts.length - 1), room = Math.min($('#hero').clientWidth - 40, 1000);
    const wrap = getComputedStyle(row).flexWrap === 'wrap' && innerWidth < 1000;
    if (need > room && !wrap) row.style.setProperty('--fit', (room / need * .96).toFixed(3));
  };
  fit(); addEventListener('resize', fit); if (document.fonts) document.fonts.ready.then(fit);
})();
