/* A small reply form. replyForm(box, { rsvp, events, names }) builds it inside `box`.
   On a live invitation the reply goes to the couple's list. Before that (a sample or a draft) it only says thank you. */
window.replyForm = function (box, o) {
  if (!box) return;
  const R = o.rsvp || {}, events = (o.events || []).filter(Boolean);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const id = 'rf' + Math.random().toString(36).slice(2, 7);
  const form = el('form', 'rf'); form.noValidate = true;
  const label = (text, forId) => { const l = el('label', 'rf__label', text); if (forId) l.htmlFor = forId; return l; };

  const name = el('input', 'rf__input'); name.id = id + 'n'; name.name = 'name'; name.autocomplete = 'name'; name.placeholder = 'Full name'; name.maxLength = 80;
  const row = el('div', 'rf__row'); row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', 'Will you join us?');
  const choice = (value, text, on) => {
    const w = el('label', 'rf__pick'), i = el('input'); i.type = 'radio'; i.name = id + 'a'; i.value = value; i.checked = !!on;
    w.append(i, el('span', '', text)); row.append(w); return i;
  };
  const yes = choice('yes', R.yes || 'Happily, yes', true), no = choice('no', R.no || 'Sorry, can’t come');

  const more = el('div', 'rf__more');
  const picks = [];
  if (events.length > 1) {
    const list = el('div', 'rf__events');
    events.forEach((e) => { const w = el('label', 'rf__event'), i = el('input'); i.type = 'checkbox'; i.checked = true; i.value = e; w.append(i, el('span', '', e)); list.append(w); picks.push(i); });
    more.append(label('Joining us for'), list);
  }
  const guests = el('div', 'rf__guests');
  let n = 1; const out = el('output', '', '1');
  const step = (text, d, aria) => { const b = el('button', '', text); b.type = 'button'; b.setAttribute('aria-label', aria); b.addEventListener('click', () => { n = Math.min(20, Math.max(1, n + d)); out.textContent = n; }); return b; };
  guests.append(el('span', 'rf__label', 'How many of you?'), step('−', -1, 'One fewer'), out, step('+', 1, 'One more'));
  more.append(guests);

  const note = el('textarea', 'rf__input'); note.id = id + 'm'; note.name = 'message'; note.rows = 3; note.maxLength = 600; note.placeholder = 'Blessings, wishes, anything we should know';
  const err = el('p', 'rf__err'); err.setAttribute('role', 'alert'); err.hidden = true;
  const send = el('button', 'rf__send', R.button || 'Send our reply'); send.type = 'submit';
  form.append(label('Your name', name.id), name, label('Will you join us?'), row, more, label('A note for the couple (optional)', note.id), note, err, send);

  const sync = () => { more.hidden = no.checked; }; yes.addEventListener('change', sync); no.addEventListener('change', sync);
  const fail = (t) => { err.textContent = t; err.hidden = false; };
  name.addEventListener('input', () => { err.hidden = true; });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!name.value.trim()) { fail('Please add your name.'); name.focus(); return; }
    const coming = yes.checked, joined = coming ? (picks.length ? picks.filter((p) => p.checked).map((p) => p.value) : events) : [];
    if (coming && picks.length && !joined.length) { fail('Please pick at least one celebration.'); return; }
    err.hidden = true; send.disabled = true; send.textContent = 'Sending…';
    const data = { name: name.value.trim(), attending: coming ? 'yes' : 'no', guests: coming ? n : 0, events: joined, message: note.value.trim() };
    try {
      if (R.endpoint) {
        const r = await fetch(R.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.ok === false) throw new Error(j.error || '');
      }
      const done = el('div', 'rf__done');
      done.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle pathLength="1" cx="32" cy="32" r="28"/><path pathLength="1" d="M20 33l9 9 16-19"/></svg>';
      done.append(el('p', '', coming ? (R.thanks || 'Thank you. We can’t wait to see you.') : (R.missed || 'Thank you for telling us. You will be missed.')));
      done.tabIndex = -1; form.replaceWith(done); done.focus({ preventScroll: true });
    } catch (x) {
      fail(x.message || 'Your reply did not send. Check your connection and try again.');
      send.disabled = false; send.textContent = R.button || 'Send our reply';
    }
  });

  box.append(form);
  // the form rises in, one line after another
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    form.classList.add('rf--wait');
    new IntersectionObserver((es, ob) => es.forEach((x) => { if (x.isIntersecting) { form.classList.remove('rf--wait'); ob.disconnect(); } }), { threshold: .12 }).observe(form);
  }
};
