/* The families' words, names and dates, from the settings (window.INVITE). Runs before the page's own script. */
(() => {
  const C = window.INVITE, tz = C.timezone || 'Asia/Kolkata';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = t => { const d = document.createElement('i'); d.textContent = t == null ? '' : t; return d.innerHTML.replace(/"/g, '&quot;'); };
  const fmt = (iso, o) => { const x = new Date(iso); return !iso || isNaN(x) ? '' : new Intl.DateTimeFormat('en-GB', { ...o, timeZone: tz }).format(x); };
  const clock = iso => fmt(iso, { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
  const split = t => { const p = String(t || '').split(/\s*(?:&|\+|\band\b)\s*/i).filter(Boolean); return [p[0] || '', p.slice(1).join(' & ')]; };
  const initial = t => String(t || '').trim().charAt(0).toUpperCase();
  const people = side => (C[side] && C[side].people || []).filter(p => p && p.name);
  const start = C.start, events = (C.events || []).filter(e => e && e.name).map(e => ({ ...e, start: e.start || start }));
  const main = events[0] || { name: '', start, venue: '', place: '' };
  const X = window.TWO = { C, tz, esc, fmt, clock, split, initial, people, events, main, start,
    day: +fmt(start, { day: 'numeric' }), month: +fmt(start, { month: 'numeric' }), year: +fmt(start, { year: 'numeric' }),
    homes: [((C.son || {}).home || {}).name, (C.parents || {}).home, ((C.daughter || {}).home || {}).name].map(h => h || '') };
  const made = {
    when: [fmt(start, { weekday: 'long' }), fmt(start, { day: 'numeric', month: 'long', year: 'numeric' }), clock(start)].filter(Boolean).join(' · '),
    where: [main.venue, main.place].filter(Boolean).join(', '), month: fmt(start, { month: 'long' }), year: String(X.year)
  };
  const get = path => path.split('.').reduce((o, k) => (o == null ? o : o[k]), C);
  $$('[data-t]').forEach(el => {
    const k = el.dataset.t, v = k[0] === '@' ? made[k.slice(1)] : get(k);
    // a family house named inside a line is set in the stronger weight
    let html = esc(v); X.homes.filter(Boolean).forEach(h => { html = html.split(esc(h)).join('<b>' + esc(h) + '</b>'); });
    html = html.replace(/<\/b>([,.;:!?…]+)/g, '$1</b>'); // a comma stays with its word
    if (el.closest('.caps, .lead')) el.innerHTML = html.replace(/\n/g, '<br>'); else el.textContent = v || '';
    if (!v) el.hidden = true;
  });
  $$('[data-pair]').forEach(el => {
    const [a, b] = split(C.couples[el.dataset.pair]);
    el.insertAdjacentHTML('beforeend', `<span>${esc(a)}</span>` + (b ? ` <i>&amp;</i> <span>${esc(b)}</span>` : ''));
  });
  $$('[data-home]').forEach(el => { const t = X.homes[+el.dataset.home].replace(/\s+house$/i, ''); el.textContent = t; if (!t) (el.closest('figure') || el).hidden = true; });
  document.title = [C.couples.first, C.couples.second].filter(Boolean).join(' · ') + ' · ' + made.when;

  // calendar entry: Google on Android and Windows, a file on Apple devices
  const stamp = x => new Date(x).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  X.save = (e) => {
    const title = e.name + ' · ' + [C.couples.first, C.couples.second].filter(Boolean).join(' · '), loc = [e.venue, e.place].filter(Boolean).join(', ');
    const a0 = stamp(e.start), a1 = stamp(+new Date(e.start) + 3 * 36e5);
    if (!/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)) {
      window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) + '&dates=' + a0 + '/' + a1 + '&location=' + encodeURIComponent(loc), '_blank', 'noopener'); return;
    }
    const safe = t => String(t).replace(/([\;,])/g, '\\$1');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Wedding Invite Co.//Invite//EN', 'BEGIN:VEVENT', 'UID:' + a0 + '-' + events.indexOf(e) + '@theweddinginviteco.xyz', 'DTSTAMP:' + stamp(Date.now()),
      'DTSTART:' + a0, 'DTEND:' + a1, 'SUMMARY:' + safe(title), 'LOCATION:' + safe(loc), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' }));
    a.download = 'wedding.ics'; document.body.appendChild(a); a.click(); a.remove();
  };

  // long names step down in size until they sit on one line
  X.fit = () => $$('[data-fit]').forEach(el => {
    el.style.fontSize = ''; el.style.whiteSpace = 'nowrap';
    const box = el.parentElement, s = getComputedStyle(box), room = Math.min(box.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), innerWidth - 40);
    const r = document.createRange(); r.selectNodeContents(el); const w = r.getBoundingClientRect().width;
    if (room > 0 && w > room) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * room / w * .98).toFixed(1) + 'px';
  });
  addEventListener('resize', () => X.fit());
  document.fonts && document.fonts.ready.then(() => X.fit());
})();
