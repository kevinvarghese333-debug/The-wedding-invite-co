/* Page content from the settings, and every scroll animation. */
(function () {
  const C = window.INVITE;
  const calm = document.documentElement.classList.contains('calm');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- text helpers: bracketed values show as visible placeholders ---------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const wedding = new Date(C.weddingAt);
  const tz = C.timezone || 'Asia/Kolkata';
  const fmt = (d, opts) => new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: tz }, opts)).format(new Date(d));
  const clock = (d) => fmt(d, { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
  const day = (d) => fmt(d, { weekday: 'long' }), long = (d) => fmt(d, { day: 'numeric', month: 'long', year: 'numeric' });
  const made = { heroDate: `${day(wedding)} · ${long(wedding)}`, weekday: day(wedding), dateLong: long(wedding), time: clock(wedding) };
  const get = (path) => (path[0] === '@' ? made[path.slice(1)] : path.split('.').reduce((o, k) => (o == null ? o : o[k]), C));
  // every word and picture comes from the settings; a line left empty takes no room
  $$('[data-t]').forEach((el) => { const v = get(el.dataset.t); el.textContent = v == null ? '' : v; if (v == null || v === '') el.hidden = true; });
  $$('[data-src]').forEach((el) => { const v = get(el.dataset.src); if (v) el.src = v; else el.hidden = true; });
  if (!$('.verse').textContent) $('#staff').hidden = true;

  /* ---------- events ---------- */
  const ART = {
    'doves-rings': [524, 474], 'chairs-pair': [696, 502], glasses: [391, 576],
  };
  const ORDER = Object.keys(ART);
  const evList = $('#evList');
  C.events.forEach((ev, i) => {
    const art = ART[ev.icon] ? ev.icon : ORDER[i % ORDER.length], wh = ART[art];
    const card = document.createElement('article');
    card.className = 'ev';
    const acts = [];
    if (ev.map) acts.push(`<a class="btn" href="${esc(ev.map)}" target="_blank" rel="noopener">Directions</a>`);
    if (ev.start) acts.push(`<button class="btn" type="button" data-ics="${i}">Add to calendar</button>`);
    card.innerHTML = `
      <div class="ev-art"><img src="assets/img/art2/${art}.webp" alt="" width="${wh[0]}" height="${wh[1]}" loading="lazy"></div>
      <h3>${esc(ev.name)}</h3>
      <dl>
        <dt>When</dt><dd>${esc(day(ev.start))}, ${esc(long(ev.start))}<br>${esc([clock(ev.start), ev.note].filter(Boolean).join(' · '))}</dd>
        <dt>Where</dt><dd>${[ev.venue, ev.place].filter(Boolean).map(esc).join('<br>')}</dd>
      </dl>
      ${acts.length ? `<div class="acts">${acts.join('')}</div>` : ''}`;
    evList.appendChild(card);
  });

  // .ics download for an event with real start/end times
  evList.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ics]');
    if (!b) return;
    const ev = C.events[+b.dataset.ics];
    const z = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Wedding Invite Co.//EN', 'BEGIN:VEVENT',
      `UID:${Date.now()}@theweddinginviteco.xyz`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(ev.start)}`, `DTEND:${z(ev.end || +new Date(ev.start) + 2 * 36e5)}`,
      `SUMMARY:${C.groom} & ${C.bride} · ${ev.name}`, `LOCATION:${ev.venue}\\, ${ev.place}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = `${ev.name.toLowerCase().replace(/\s+/g, '-')}.ics`;
    a.click();
  });

  if (C.church.map) { const m = $('#mapBtn'); m.href = C.church.map; m.hidden = false; }

  /* ---------- countdown, ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  function tick() {
    let s = Math.max(0, Math.floor((wedding - Date.now()) / 1000));
    const d = Math.floor(s / 86400); s %= 86400;
    $('#cdD').textContent = pad(d);
    $('#cdH').textContent = pad(Math.floor(s / 3600));
    $('#cdM').textContent = pad(Math.floor((s % 3600) / 60));
    $('#cdS').textContent = pad(s % 60);
  }
  tick(); setInterval(tick, 1000);


  /* ---------- the couple's names, split into letters for the reveal ---------- */
  const split = (w, off) => [...w].map((c, i) => `<span class="ch" style="animation-delay:${(off + i) * 55}ms">${esc(c)}</span>`).join('');
  $$('[data-split]').forEach((el) => {
    el.innerHTML = `<span class="nm">${split(C.groom, 0)}</span> <span class="ch amp" style="animation-delay:${C.groom.length * 55}ms">&amp;</span><span class="nm">${split(C.bride, C.groom.length + 1)}</span>`;
  });

  /* ---------- family contacts ---------- */
  const people = (C.contacts.people || []).filter((p) => p.phone);
  $('#contacts').innerHTML = people.length ? `<p class="eyebrow">${esc(C.contacts.title)}</p>
    <div class="c-cols">${people.map((p) => `<div><b>${esc(p.name)}</b><a href="tel:${esc(p.phone.replace(/[^+\d]/g, ''))}">${esc(p.phone)}</a></div>`).join('')}</div>` : '';

  /* ---------- the photographs ---------- */
  const shotsIn = (C.gallery.photos || []).filter((p) => p.src);
  $('#gallery').hidden = !shotsIn.length;
  $('#ovals').style.setProperty('--cols', innerWidth > 720 ? (shotsIn.length % 4 === 0 ? 4 : Math.min(3, shotsIn.length)) : 2);
  $('#ovals').innerHTML = shotsIn.map((p) => `<button class="oval" type="button" data-full="${esc(p.src)}"><img class="ph" src="${esc(p.src)}" alt="${esc(p.alt || '')}" loading="lazy"><img class="fr" src="assets/img/art2/frame-heart.webp" alt="" width="509" height="614" loading="lazy"></button>`).join('');

  /* ---------- the reply ---------- */
  replyForm($('#replyBox'), { rsvp: C.rsvp, events: C.events.map((e) => e.name) });

  /* ---------- lightbox ---------- */
  const lb = $('#lightbox');
  const shots = $$('#ovals .oval');
  const lbImg = $('img', lb);
  let cur = 0;
  // show photo i; dir slides it in from that side (0 = just opened)
  function show(i, dir = 0) {
    cur = (i + shots.length) % shots.length;
    const a = shots[cur];
    lbImg.src = a.dataset.full; lbImg.alt = $('.ph', a).alt;
    gsap.fromTo(lbImg, { x: dir * 40, scale: dir ? 1 : .94, opacity: 0 }, { x: 0, scale: 1, opacity: 1, duration: dir ? .35 : .5, ease: 'power3.out' });
  }
  $('#ovals').addEventListener('click', (e) => {
    const a = e.target.closest('.oval');
    if (!a) return;
    lb.hidden = false;
    if (window.lenis) lenis.stop();
    show(shots.indexOf(a));
    $('.lb-close', lb).focus();
  });
  const closeLb = () => { lb.hidden = true; if (window.lenis) lenis.start(); };
  const step = (d) => show(cur + d, d);
  $('.lb-prev', lb).addEventListener('click', (e) => { e.stopPropagation(); step(-1); });
  $('.lb-next', lb).addEventListener('click', (e) => { e.stopPropagation(); step(1); });
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target.closest('.lb-close')) closeLb(); });
  addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
  });
  // swipe on phones, scroll wheel / trackpad on computers: one photo per gesture
  let sx = 0, sy = 0, wheelLock = 0;
  lb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 40) step((Math.abs(dx) > Math.abs(dy) ? -dx : -dy) > 0 ? 1 : -1);
  });
  lb.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  lb.addEventListener('wheel', (e) => {
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(d) < 12 || Date.now() < wheelLock) return;
    wheelLock = Date.now() + 550;
    step(d > 0 ? 1 : -1);
  }, { passive: false });

  /* ---------- music button ---------- */
  const song = $('#song'), mb = $('#music');
  mb.addEventListener('click', () => {
    if (song.paused) { song.dataset.want = '1'; song.play(); mb.setAttribute('aria-pressed', 'true'); mb.setAttribute('aria-label', 'Pause music'); }
    else { delete song.dataset.want; song.pause(); mb.setAttribute('aria-pressed', 'false'); mb.setAttribute('aria-label', 'Play music'); }
  });
  // Safari on iPhone can stop the song by itself mid-scroll (it pauses or stalls the stream).
  // While the guest wants music, any such stop is undone: right away, and again on their next touch,
  // since a touch always counts as permission to play.
  const keepOn = () => {
    if (!C.music) return;
    if (song.dataset.want && song.paused && !document.hidden) { const p = song.play(); if (p && p.catch) p.catch(() => {}); }
  };
  song.addEventListener('pause', () => setTimeout(keepOn, 250));
  song.addEventListener('stalled', () => setTimeout(keepOn, 800));
  song.addEventListener('ended', () => { song.currentTime = 0; keepOn(); });
  addEventListener('touchend', keepOn, { passive: true });
  addEventListener('pointerup', keepOn, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !song.paused) { song.pause(); song.dataset.resume = '1'; }
    else if (!document.hidden && song.dataset.resume) { song.play().catch(() => {}); delete song.dataset.resume; }
  });

  /* ---------- scroll + motion ---------- */
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  scrollTo(0, 0);
  const lenis = new Lenis({ lerp: .1 });
  window.lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();

  // hero waits under the gate
  gsap.set('.h-names .eyebrow, .h-foot, .scroll-cue', { opacity: 0, y: 14 });
  gsap.set('.h-portrait', { opacity: 0, scale: 1.05 });

  document.addEventListener('invite:open', (e) => {
    const quick = calm || (e.detail && e.detail.skipped);
    document.body.classList.remove('locked');
    lenis.start();
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.to('.h-portrait', { opacity: 1, scale: 1, duration: 1.8 }, 0)
      .to('.h-names .eyebrow', { opacity: 1, y: 0, duration: .9 }, .3)
      .add(() => $('#names').classList.add('go'), .45)
      .to('.h-foot, .scroll-cue', { opacity: 1, y: 0, duration: .9, stagger: .15 }, 1.3);
    if (quick) { tl.progress(1); $('#names').classList.add('go'); }
    build();
    nextArrow();
  }, { once: true });
  // small arrow at the bottom: tap to go to the next section (normal scrolling still works)
  function nextArrow() {
    const btn = $('#nextBtn');
    const secs = $$('#site > section').filter((s) => !s.hidden);
    const below = () => secs.find((s) => s.getBoundingClientRect().top > 12);
    btn.addEventListener('click', () => {
      const s = below();
      if (s) lenis.scrollTo(s, { duration: 1.1 });
    });
    // hidden on the opening photo (it has its own cue) and once there is nothing further down
    // also hidden while the door is on screen: its own "Tap to open" takes over there
    const door = $('#door');
    const atDoor = () => { const t = door.getBoundingClientRect().top; return t < innerHeight * .75 && t > -innerHeight * .5; };
    const sync = () => btn.classList.toggle('on', scrollY > innerHeight * .5 && !!below() && !atDoor());
    lenis.on('scroll', sync);
    addEventListener('resize', sync);
    sync();
  }

  // the opening photo's own little arrow: glide to the next section
  $('.scroll-cue').addEventListener('click', () => lenis.scrollTo('#begin', { duration: 1.2 }));

  if (window.__inviteSkip) document.dispatchEvent(new CustomEvent('invite:open', { detail: { skipped: true } }));

  // pictures: start loading all of them now (about 1.7 MB), not only when scrolled to
  const eager = () => $$('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
  setTimeout(eager, 400);
  addEventListener('load', () => { eager(); lenis.resize(); ScrollTrigger.refresh(); });

  function build() {
    ScrollTrigger.refresh();
    if (calm) return;

    // one standard across the page: the same smoothing behind the finger for everything tied to
    // scrolling, and the same speed, motion and start point for everything that fades in
    const S = .4;
    const R = { duration: .9, ease: 'power3.out' };
    const at = (trigger, start = 'top 85%') => ({ trigger, start });

    // hero parallax
    const ht = { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: S };
    gsap.to('.h-portrait img', { scale: 1.08, ease: 'none', scrollTrigger: ht });
    gsap.to('.h-names', { yPercent: -50, opacity: 0, ease: 'none', scrollTrigger: ht });
    gsap.to('.h-sun', { yPercent: 40, ease: 'none', scrollTrigger: ht });

    // a little plane rides the dotted arc between the two towns
    const flight = { t: 0 };
    const P0 = [24, 70], P1 = [90, 6], P2 = [230, 6], P3 = [296, 70];
    const bez = (t, i) => (1 - t) ** 3 * P0[i] + 3 * (1 - t) ** 2 * t * P1[i] + 3 * (1 - t) * t * t * P2[i] + t ** 3 * P3[i];
    const dbez = (t, i) => 3 * (1 - t) ** 2 * (P1[i] - P0[i]) + 6 * (1 - t) * t * (P2[i] - P1[i]) + 3 * t * t * (P3[i] - P2[i]);
    function flyPlane() {
      const t = Math.min(.999, Math.max(.001, flight.t));
      const a = Math.atan2(dbez(t, 1), dbez(t, 0)) * 180 / Math.PI;
      $('.plane').setAttribute('transform', `translate(${bez(t, 0).toFixed(1)} ${(bez(t, 1) - 9).toFixed(1)}) rotate(${a.toFixed(1)})`);
    }
    flyPlane();

    // how it began, part 1: as the section scrolls up, the letter opens and the first lines arrive,
    // so it is already there when it settles at the top
    const bin = gsap.timeline({ scrollTrigger: { trigger: '#begin', start: 'top 85%', end: 'top 8%', scrub: S } });
    bin.fromTo('.b-letter', { scale: .8, rotation: -6, y: 30, opacity: 0 }, { scale: 1, rotation: 0, y: 0, opacity: 1, duration: 1 })
      .to('.l1', { opacity: 1, duration: .45 }, .4)
      .to('.l2', { opacity: 1, duration: .45 }, .6)
      .to('.l3', { opacity: 1, duration: .45 }, .8);

    // part 2: a short hold at the top for the miles between them, then hands held.
    // (Part 1 owns the opacity of the letter and the first lines; part 2 dims the lines by colour and
    // fades the letter with a filter, so a fast scroll back up can never leave them out of step.)
    const ink = getComputedStyle($('.l1')).color;
    const inkSoft = ink.replace('rgb(', 'rgba(').replace(')', ', .4)');
    const bt = gsap.timeline({ scrollTrigger: { trigger: '#begin', start: 'top top', end: '+=120%', pin: '.b-pin', scrub: S } });
    bt.fromTo('.l1, .l2, .l3', { color: ink }, { color: inkSoft, duration: .4, immediateRender: false }, 0)
      .to('.b-arc', { opacity: 1, duration: .2 }, 0)
      .fromTo('.b-who', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .4, stagger: .3 }, 0)
      .fromTo('.arc-rv', { attr: { width: 0 } }, { attr: { width: 320 }, duration: .9, ease: 'none' }, .1)
      .to('.plane', { opacity: 1, duration: .1 }, .1)
      .fromTo(flight, { t: 0 }, { t: 1, duration: .9, ease: 'none', onUpdate: flyPlane }, .1)
      .from('.dot-r', { scale: 0, transformOrigin: '50% 50%', duration: .15 }, .9)
      .to('.l5', { opacity: 1, duration: .4 }, .7)
      .fromTo('.b-letter', { filter: 'opacity(1)' }, { filter: 'opacity(0)', duration: .5, immediateRender: false }, 1.1)
      .fromTo('.b-hands', { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: .6 }, 1.15)
      .to('.l6', { opacity: 1, duration: .4 }, 1.4)
      .to({}, { duration: .15 });

    // the bride and the groom step in from either side
    const cps = { trigger: '#couple', start: 'top 95%', end: 'center 58%', scrub: S };
    gsap.fromTo('.cp-l', { xPercent: -115, rotation: -9, opacity: 0 }, { xPercent: 0, rotation: 0, opacity: 1, ease: 'power2.out', scrollTrigger: cps });
    gsap.fromTo('.cp-r', { xPercent: 115, rotation: 9, opacity: 0 }, { xPercent: 0, rotation: 0, opacity: 1, ease: 'power2.out', scrollTrigger: cps });
    gsap.fromTo('.cp-amp', { scale: .4, opacity: 0 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: '#couple', start: 'top 85%', end: 'center 58%', scrub: S } });

    // the watercolour blooms in beside the verse
    gsap.fromTo('.st-art img', { opacity: 0, scale: 1.06, yPercent: 5 }, {
      opacity: 1, scale: 1, yPercent: 0, ease: 'none',
      scrollTrigger: { trigger: '#staff', start: 'top 85%', end: 'center 55%', scrub: S },
    });
    gsap.from('.st-text > *', { ...R, opacity: 0, y: 24, stagger: .15, scrollTrigger: at('.st-text') });

    // the door swings open, we walk through into the light
    const dt = gsap.timeline({ paused: true });
    dt.to('.d-hint', { autoAlpha: 0, duration: .3 })
      .to('.d-l', { rotationY: 78, duration: 1.3, ease: 'power2.inOut' }, .1)
      .to('.d-r', { rotationY: -78, duration: 1.3, ease: 'power2.inOut' }, .1)
      .to('.d-light', { boxShadow: '0 0 120px 40px rgba(255, 240, 200, .85)', duration: 1 }, .3)
      .addLabel('open', 1.4)
      .to('.d-scene', { scale: 6, duration: 1.2, ease: 'power2.in', force3D: false }, 1.25)
      .to('.d-wash', { opacity: 1, duration: .5 }, 1.95);
    let walking = false;
    const pin = $('.d-pin');
    const hold = (e) => e.preventDefault();
    function freeze(on) {
      document.documentElement.classList.toggle('frozen', on);
      if (on) {
        lenis.stop();
        addEventListener('touchmove', hold, { passive: false });
        addEventListener('wheel', hold, { passive: false });
      } else {
        removeEventListener('touchmove', hold);
        removeEventListener('wheel', hold);
        lenis.start();
      }
    }
    function walkIn() {
      if (walking) return;
      walking = true;
      const from = pin.getBoundingClientRect().top;
      freeze(true);
      pin.classList.add('d-over');
      // the door glides up to fill the screen while its soft top edge closes, then opens
      gsap.to(pin, { '--fade': '0svh', duration: .9, ease: 'sine.inOut' });
      gsap.fromTo(pin, { y: from }, {
        y: 0, duration: .9, ease: 'power2.inOut',
        onComplete: () => {
          dt.eventCallback('onComplete', () => {
            // behind the cream wash, move the page to the invitation, then let the wash fade away
            const to = $('#invitation').getBoundingClientRect().top + scrollY;
            freeze(false);
            lenis.resize();
            lenis.scrollTo(to, { immediate: true, force: true });
            window.scrollTo(0, to);
            ScrollTrigger.update();
            gsap.to(pin, {
              opacity: 0, duration: 1.1, ease: 'sine.inOut',
              onComplete: () => {
                pin.classList.remove('d-over');
                gsap.set(pin, { clearProps: 'opacity,transform,--fade' });
                dt.pause('open');
                walking = false;
              },
            });
          });
          dt.restart();
        },
      });
    }
    $('.d-open').addEventListener('click', walkIn);
    ScrollTrigger.create({
      trigger: '#door', start: 'top top', end: 'bottom top',
      // a normal scroll walks you through; a jump that already lands past the door just leaves it open
      onEnter: (self) => { if (self.scroll() > self.end - innerHeight * .5) dt.pause('open'); else walkIn(); },
      onEnterBack: () => { if (!walking) dt.pause('open'); },
      onLeaveBack: () => { if (!walking) dt.pause(0); },
    });

    // the bow settles on top of the card
    gsap.from('.bow', { ...R, ease: 'back.out(1.4)', y: -40, scale: .85, rotation: -6, opacity: 0, scrollTrigger: at('.inv-wrap') });
    gsap.from('#invitation .card > *', { ...R, opacity: 0, y: 22, stagger: .06, delay: .15, scrollTrigger: at('.inv-wrap') });

    // their church rises; the details settle in
    gsap.fromTo('.w-church img', { yPercent: 8, scale: 1.06 }, { yPercent: -4, scale: 1, ease: 'none', scrollTrigger: { trigger: '#where', start: 'top bottom', end: 'bottom top', scrub: S } });
    gsap.from('.w-card > *', { ...R, opacity: 0, y: 24, stagger: .08, scrollTrigger: at('.w-card') });

    $$('.ev').forEach((c) => {
      gsap.from(c, { ...R, opacity: 0, y: 44, scrollTrigger: at(c) });
      gsap.from($('.ev-art img', c), { ...R, scale: .9, opacity: 0, delay: .1, scrollTrigger: at(c) });
    });

    // 9. the clock and its numbers at the same pace
    gsap.from('.cd-art img', { ...R, opacity: 0, y: 40, scrollTrigger: at('.cd-art') });
    gsap.from('.clock > div', { ...R, opacity: 0, y: 24, stagger: .08, scrollTrigger: at('.clock') });

    gsap.from('#rsvp .sec-head > *', { ...R, opacity: 0, y: 24, stagger: .1, scrollTrigger: at('#rsvp') });

    // 4. Moments: each row rises in left to right, whatever the number of columns on this screen
    const ovs = $$('#ovals .oval');
    const cols = Math.max(1, ovs.filter((o) => o.offsetTop === ovs[0].offsetTop).length);
    ovs.forEach((a, i) => {
      gsap.from(a, { ...R, opacity: 0, y: 36, delay: (i % cols) * .1, scrollTrigger: at(a.parentElement.children[i - (i % cols)] || a) });
    });
    gsap.fromTo('.corner.c-tl', { x: -40, opacity: 0 }, { x: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '#gallery', start: 'top 90%', end: 'top 30%', scrub: S } });
    gsap.fromTo('.corner.c-br', { x: 40, opacity: 0 }, { x: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '#gallery', start: 'center 90%', end: 'bottom 70%', scrub: S } });

    // the very end: the gate rises out of the mist, the crowd gathers in front, light fills the arch
    gsap.from('#contacts, .maker', { ...R, opacity: 0, y: 20, stagger: .15, scrollTrigger: at('#contacts') });
    const ce = { trigger: '.c-paint', start: 'top 95%', end: 'bottom bottom', scrub: S };
    gsap.fromTo('.c-back', { yPercent: 10, scale: 1.08, opacity: 0 }, { yPercent: 0, scale: 1, opacity: 1, ease: 'none', scrollTrigger: ce });
    gsap.fromTo('.c-front', { yPercent: 24, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'power1.out', scrollTrigger: ce });
    gsap.fromTo('.c-glow', { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, ease: 'none', scrollTrigger: ce });
    gsap.from('.c-end .love', { ...R, opacity: 0, y: 26, scrollTrigger: at('.c-end') });

    ScrollTrigger.refresh();
  }
})();
