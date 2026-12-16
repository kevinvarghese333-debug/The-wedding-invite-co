/* Everything on the page that belongs to the couple, from the settings (window.INVITE). Runs before the page's own scripts. */
(() => {
  'use strict';
  const C = window.INVITE, tz = C.timezone || 'Asia/Kolkata';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = t => { const d = document.createElement('i'); d.textContent = t == null ? '' : t; return d.innerHTML.replace(/"/g, '&quot;'); };
  const get = path => path.split('.').reduce((o, k) => (o == null ? o : o[k]), C);
  const lines = t => esc(t).replace(/\n/g, '<br>').replace(/&amp; /g, '&amp;&nbsp;');
  const hide = (el, on = true) => { if (el) el.hidden = on; };
  const fmt = (iso, o) => { const x = new Date(iso); return !iso || isNaN(x) ? '' : new Intl.DateTimeFormat('en-GB', { ...o, timeZone: tz }).format(x); };
  const clock = iso => fmt(iso, { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
  const longDate = iso => fmt(iso, { day: 'numeric', month: 'long', year: 'numeric' }), weekday = iso => fmt(iso, { weekday: 'long' });
  const day = iso => [weekday(iso), longDate(iso)].filter(Boolean).join(', ');
  const bride = (C.bride || {}).name || '', groom = (C.groom || {}).name || '', pair = [bride, groom].filter(Boolean);
  const initial = t => [...String(t).trim()][0] || '';

  const events = (C.events || []).filter(e => e && (e.name || e.venue)).map((e, i) => ({ ...e, start: e.start || (i ? '' : C.start) }));
  const main = events[0] || { name: '', start: C.start, venue: '', place: '' }, next = events[1];
  const start = C.start || main.start;
  const made = { date: longDate(start), day: day(start), dots: fmt(start, { day: '2-digit', month: '2-digit', year: '2-digit' }).replace(/\//g, '.'), where: [main.venue, main.place, clock(main.start)].filter(Boolean).join(' · ') };

  $$('[data-t]').forEach(el => { const k = el.dataset.t, v = k[0] === '@' ? made[k.slice(1)] : get(k); el.innerHTML = lines(v); hide(el, !v); });
  // the last word of a few titles is set in blue italics
  $$('[data-em]').forEach(el => { const v = String(get(el.dataset.em) || '').trim(); el.innerHTML = lines(v).replace(/([^\s>]+)$/, '<em>$1</em>'); hide(el, !v); });
  $$('[data-pair]').forEach(el => { el.innerHTML = pair.map(esc).join(' <i>&amp;</i> '); });
  $$('[data-initials]').forEach(el => { const a = pair.map(p => esc(initial(p))); el.innerHTML = el.dataset.initials === 'plain' ? a.join(' &amp; ') : el.classList.contains('wax-letters') ? a.join('<i>&amp;</i>') : a.join('<span>&amp;</span>'); });
  $$('[data-family]').forEach(el => { const p = C[el.dataset.family] || {}; const t = [p.parents ? [p.relation, p.parents].filter(Boolean).join('\n') : '', el.dataset.home ? p.home : ''].filter(Boolean).join(el.dataset.home ? ',\n' : '\n'); el.innerHTML = lines(t); hide(el, !t); });

  // photos, and the sections that change shape without one
  $$('[data-img]').forEach(el => { const v = get(el.dataset.img), a = el.dataset.alt; el.alt = !a ? '' : a === 'pair' ? pair.join(' and ') : get(a) || ''; if (v) el.src = v; else hide(el.closest('.hero-photo-wrap, .story-photo, .portrait-image') || el); });
  const bare = (sel, path) => $(sel).classList.toggle('no-photo', !get(path));
  bare('.hero', 'hero.photo'); bare('.beginning', 'story.photo'); bare('.promise', 'verse.photo');
  hide($('.beginning'), !['title', 'text', 'last', 'photo'].some(k => get('story.' + k)));
  hide($('.little-flower'), !get('story.last'));
  hide($('.promise'), !get('verse.text') && !get('verse.photo'));
  if (!get('verse.text')) { hide($('.promise-text')); hide($('.promise-wash')); }
  $$('.section-heading').forEach(h => hide(h, [...h.children].every(x => x.hidden)));

  // the formal invitation
  const line2 = [main.venue, main.place].filter(Boolean).join(', '), when2 = [weekday(main.start), clock(main.start)].filter(Boolean).join(' · ');
  $('#inviteWhere').innerHTML = [when2, line2].filter(Boolean).map(esc).join('<br>');
  hide($('#cross'), !get('invite.cross'));
  const nextLine = next ? [next.venue || next.name, next.venue && next.place].filter(Boolean).join(', ') : '';
  $('#inviteNext').textContent = nextLine;
  if (!nextLine || !get('invite.after')) { hide($('#inviteNext')); hide($('.reception-intro')); hide($('.ornament')); }

  // the celebrations: your own picture, or a painting chosen from the name
  const CHURCH = /church|chapel|cathedral|basilica|shrine|betroth|holy|mass\b|matrimony|\bst\.?\s/i;
  const art = e => { const n = CHURCH.test([e.name, e.venue].join(' ')) ? 'engagement' : 'reception'; return `<figure class="event-illustration"><img src="assets/${n}-watercolor.webp" srcset="assets/${n}-watercolor-480.webp 480w, assets/${n}-watercolor-960.webp 960w, assets/${n}-watercolor.webp 1536w" sizes="(max-width:760px)calc(100vw - 40px),50vw" alt="${n === 'engagement' ? 'Painting of a white church framed in blue and white flowers' : 'Painting of a table laid with blue and white flowers'}" width="1536" height="1024" loading="lazy" decoding="async"></figure>`; };
  const box = $('#events'); box.dataset.n = events.length; box.classList.toggle('odd', events.length > 1 && events.length % 2 === 1);
  box.innerHTML = events.map(e => {
    const map = e.map || ([e.venue, e.place].filter(Boolean).length ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([e.venue, e.place].filter(Boolean).join(', ')) : '');
    return `<article class="event-scene reveal">${e.picture ? `<figure class="event-illustration own"><img src="${esc(e.picture)}" alt="" loading="lazy" decoding="async"></figure>` : art(e)}<div class="event-details">`
      + (e.venue && e.name ? `<p class="eyebrow">${esc(e.name)}</p>` : '') + `<h3>${esc(e.venue || e.name)}</h3>` + (e.place ? `<p class="event-place">${esc(e.place)}</p>` : '')
      + (clock(e.start) ? `<p class="event-time">${clock(e.start)}</p>` : '') + (e.start ? `<p class="event-day">${day(e.start)}</p>` : '') + (e.note ? `<p class="event-time smaller">${lines(e.note)}</p>` : '')
      + (map ? `<a class="line-link" target="_blank" rel="noopener noreferrer" href="${esc(map)}">Open in Maps</a>` : '') + '</div></article>';
  }).join('');
  hide($('#celebration'), !events.length); hide($('#save'), !main.start);

  // calendar: a file on Apple devices, Google elsewhere
  const stamp = x => new Date(x).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  $('#save').addEventListener('click', () => {
    const title = e => [e.name, pair.join(' & ')].filter(Boolean).join(' · '), loc = e => [e.venue, e.place].filter(Boolean).join(', '), end = e => stamp(+new Date(e.start) + 2 * 36e5);
    if (!/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)) {
      window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title(main)) + '&dates=' + stamp(main.start) + '/' + end(main) + '&location=' + encodeURIComponent(loc(main)), '_blank', 'noopener'); return;
    }
    const safe = t => String(t).replace(/([\;,])/g, '\\$1');
    const body = events.filter(e => e.start).flatMap((e, i) => ['BEGIN:VEVENT', 'UID:' + stamp(e.start) + '-' + i + '@theweddinginviteco.xyz', 'DTSTAMP:' + stamp(Date.now()), 'DTSTART:' + stamp(e.start), 'DTEND:' + end(e), 'SUMMARY:' + safe(title(e)), 'LOCATION:' + safe(loc(e)), 'END:VEVENT']);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Wedding Invite Co.//Invite//EN', ...body, 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' }));
    a.download = 'invitation.ics'; document.body.append(a); a.click(); a.remove();
  });

  // the photographs
  const photos = (get('moments.photos') || []).filter(p => p && p.photo);
  $('#gallery').dataset.n = photos.length;
  $('#gallery').innerHTML = photos.map((p, i) => `<button class="gallery-item reveal" data-photo="${esc(p.photo)}" data-caption="${esc(p.caption)}" aria-label="View photo${p.caption ? ': ' + esc(p.caption) : ' ' + (i + 1)}"><span class="gallery-photo"><img src="${esc(p.photo)}" alt="${esc(p.caption || pair.join(' and '))}" loading="lazy" decoding="async"></span>${p.caption ? `<span class="gallery-caption">${esc(p.caption)}</span>` : '<span style="display:block;height:10px"></span>'}</button>`).join('');
  hide($('#moments'), !photos.length); hide($('.site-nav nav a[href="#moments"]'), !photos.length); hide($('.site-nav nav a[href="#celebration"]'), !events.length);
  if (photos.length < 2) { hide($('#previousPhoto')); hide($('#nextPhoto')); hide($('#photoCount')); }

  // the reply, the closing and the music
  window.replyForm($('#reply'), { rsvp: C.rsvp, events: events.map(e => e.name || e.venue), names: pair });
  const from = get('closing.from'), share = get('closing.sharing');
  $('#sharing').innerHTML = (share ? esc(share) + (from ? '<br>' : '') : '') + (from ? `<b>${lines(from)}</b>` : ''); hide($('#sharing'), !from);
  $('#footLine').textContent = [pair.join(' & '), made.date].filter(Boolean).join(' · ');
  if (C.music) $('#music').src = C.music; else hide($('#quietOpen'));
  window.INVITE_AT = new Date(main.start || start).getTime();

  // the initials stay inside the wreath on the seal
  const wax = $('.wax-letters'), seal = $('.wax-seal');
  const press = () => { wax.style.removeProperty('--k'); const k = seal.clientWidth * .5 / (wax.offsetWidth || 1); if (k < 1) wax.style.setProperty('--k', k.toFixed(3)); };
  // long names step down in size until they sit on one line
  const fit = () => $$('[data-fit]').forEach(el => {
    el.style.fontSize = '';
    const s = getComputedStyle(el.parentElement), room = Math.min(el.parentElement.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), innerWidth - 36);
    const r = document.createRange(); r.selectNodeContents(el); const w = r.getBoundingClientRect().width;
    if (room > 0 && w > room) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * room / w * .97).toFixed(1) + 'px';
  });
  const size = () => { fit(); press(); };
  size(); addEventListener('resize', size); if (document.fonts) document.fonts.ready.then(size);
})();
