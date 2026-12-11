/* The gate: a bottle of champagne stands in a warm ivory glow, little gold stars twinkling.
   Tap and the cork pops (with the sound), the spray and gold stars burst out of the bottle,
   the names write themselves letter by letter, the song fades in, and the page opens under
   falling gold confetti. */
(function () {
  const gate = document.getElementById('gate');
  const btn = document.getElementById('gateBtn');
  const song = document.getElementById('song');
  const pop = document.getElementById('pop');
  const music = window.INVITE.music;
  if (song && music) song.src = music;
  const calm = document.documentElement.classList.contains('calm');
  if (!gate || !window.gsap) return;

  // ?skip jumps straight to the page (handy for checking sections)
  if (/[?&]skip\b/.test(location.search)) {
    gate.remove();
    window.__inviteSkip = true;   // main.js opens the page once its listener is in place
    return;
  }

  // twinkling stars around the glow
  const tw = gate.querySelector('.g-twinkle');
  for (let i = 0; i < 16; i++) {
    const s = document.createElement('i');
    const a = Math.random() * Math.PI * 2, r = 18 + Math.random() * 30;
    s.style.left = (50 + Math.cos(a) * r * (innerHeight > innerWidth ? 1.4 : .8)).toFixed(1) + '%';
    s.style.top = (40 + Math.sin(a) * r).toFixed(1) + '%';
    s.style.animationDelay = -(Math.random() * 3).toFixed(2) + 's';
    s.style.scale = (.5 + Math.random() * .9).toFixed(2);
    tw.appendChild(s);
  }

  // the bottle rises in, then gives a little restless wiggle now and then
  gsap.from('.g-pop', { yPercent: 100, duration: 1.4, ease: 'power3.out', delay: .2 });
  const wiggle = calm ? null : gsap.timeline({ repeat: -1, repeatDelay: 2.2, delay: 2 })
    .to('.g-bottle', { rotation: 2.5, duration: .12, ease: 'sine.inOut' })
    .to('.g-bottle', { rotation: -2.5, duration: .12, ease: 'sine.inOut', yoyo: true, repeat: 3 })
    .to('.g-bottle', { rotation: 0, duration: .15, ease: 'sine.out' });
  const bob = calm ? null : gsap.to('.gate-hint', { y: -6, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  const halo = calm ? null : gsap.to('.gate-cross .halo', { scale: 1.12, opacity: .95, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  const pulse = calm ? null : gsap.to('.gate-hint .tap', { opacity: .45, duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });

  // The song waits until the pop has finished. Phones only allow sound that starts from a tap,
  // so the tap starts the song silently and stops it at once; that lets it play by itself later.
  // (A volume fade alone can't hold it back: iPhones ignore volume set by the page.)
  let songOn = false;
  function unlockSong() {
    if (!song || !music) return;
    song.muted = true;
    const p = song.play();
    if (p && p.then) p.then(() => { if (!songOn) { song.pause(); song.currentTime = 0; } }).catch(() => {});
  }
  function playSong() {
    if (!song || !music || songOn) return;
    songOn = true;
    song.dataset.want = '1';
    song.currentTime = 0;
    song.muted = false;
    song.volume = 0;
    const p = song.play();
    if (p && p.catch) p.catch(() => {});
    gsap.to(song, { volume: .7, duration: 3, ease: 'sine.in' });
    const m = document.getElementById('music');
    if (m) { m.hidden = false; gsap.fromTo(m, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: .6, delay: .8, ease: 'back.out(2)' }); }
  }

  const KINDS = ['gstar', 'gdot', 'gstrip', 'gdot', 'gstar', 'gblush'];
  function bit(i) { const el = document.createElement('i'); el.className = KINDS[i % KINDS.length]; return el; }

  // gold bits burst up out of the bottle's mouth
  function burst(n) {
    const box = document.getElementById('shower');
    if (!box || calm) return;
    const b = gate.querySelector('.g-bottle').getBoundingClientRect();
    const x0 = b.left + b.width / 2, y0 = b.top;
    for (let i = 0; i < n; i++) {
      const s = bit(i);
      box.appendChild(s);
      const ang = -Math.PI / 2 + (Math.random() - .5) * 1.5;
      const dist = innerHeight * (.25 + Math.random() * .5);
      gsap.set(s, { x: x0, y: y0, scale: .5 + Math.random() * .8, rotation: Math.random() * 360 });
      gsap.to(s, {
        x: x0 + Math.cos(ang) * dist, y: y0 + Math.sin(ang) * dist, rotation: '+=' + (180 + Math.random() * 360),
        duration: 1.1 + Math.random() * .8, ease: 'power3.out',
      });
      gsap.to(s, { opacity: 0, duration: .6, delay: 1 + Math.random() * .8, onComplete: () => s.remove() });
    }
  }

  // then gold confetti drifts down over the opening page
  function shower(n) {
    const box = document.getElementById('shower');
    if (!box || calm) return;
    const W = innerWidth, H = innerHeight;
    for (let i = 0; i < n; i++) {
      const s = bit(i);
      box.appendChild(s);
      const x = Math.random() * W, sc = .6 + Math.random() * .8;
      gsap.set(s, { x, y: -40 - Math.random() * H * .5, rotation: Math.random() * 360, scale: sc, opacity: .95 });
      gsap.to(s, {
        y: H + 60, x: x + (Math.random() - .5) * 200,
        rotation: '+=' + (Math.random() > .5 ? 1 : -1) * (200 + Math.random() * 300),
        duration: 3.4 + Math.random() * 2.6, delay: Math.random() * 1.3, ease: 'power1.in',
        onComplete: () => s.remove(),
      });
      gsap.to(s, { rotationY: 180, duration: .7 + Math.random(), repeat: 4, yoyo: true, ease: 'sine.inOut' });
    }
  }

  let opened = false;
  function open() {
    if (opened) return;
    opened = true;
    // the pop plays on the tap; the song follows once the pop has ended
    // (or at 2 s, in case the pop couldn't play)
    unlockSong();
    if (pop) {
      pop.volume = .9;
      pop.addEventListener('ended', playSong, { once: true });
      const p = pop.play(); if (p && p.catch) p.catch(() => {});
    }
    gsap.delayedCall(2, playSong);
    [wiggle, bob, halo, pulse].forEach((t) => t && t.kill());
    btn.setAttribute('aria-hidden', 'true');
    btn.disabled = true;

    const tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } });
    tl.set('.g-bottle', { rotation: 0 })
      .to('.gate-hint', { opacity: 0, y: 10, duration: .4 }, 0)
      .to('.g-bottle', { scaleY: .97, duration: .06, ease: 'power1.in' }, 0)
      .to('.g-bottle', { scaleY: 1, duration: .5, ease: 'elastic.out(1.2, .4)' }, .06)
      // the cork flies up and away, spinning
      .fromTo('.g-cork', { opacity: 1, y: 0, rotation: 0 },
        { y: () => -innerHeight * 1.1, rotation: 400, duration: 1.1, ease: 'power2.out' }, .04)
      .to('.g-cork', { opacity: 0, duration: .3 }, .8)
      .fromTo('.g-flash', { opacity: 1, scale: .2 }, { opacity: 0, scale: 1.6, duration: .9, ease: 'power2.out' }, .04)
      // the spray rises out of the bottle and settles away
      .fromTo('.g-splash', { opacity: 1, scale: .15 }, { scale: 1, duration: .9, ease: 'power3.out' }, .06)
      .to('.g-splash', { opacity: 0, y: -30, duration: 1.1, ease: 'power1.in' }, .9)
      .add(() => burst(46), .08)
      .to('.gate-cross .halo', { scale: 2.6, opacity: 1, duration: 1.6, ease: 'power2.out' }, .1)
      .to('.gate-rays', { opacity: .9, scale: 1.15, duration: 1.6, ease: 'power2.out' }, .2)
      // the bottle bows out, the names write themselves in
      .to('.g-pop', { yPercent: 115, duration: 1.4, ease: 'power2.in' }, 1.2)
      .fromTo('.gate-names', { opacity: 0 }, { opacity: 1, duration: .5, ease: 'none' }, 1.1)
      .fromTo('.g-small', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .9, ease: 'power2.out' }, 1.1)
      .add(() => gate.querySelector('.g-names').classList.add('go'), 1.2)
      .add(() => shower(44), 2)
      .to(gate, { opacity: 0, duration: 1.3, ease: 'power2.inOut' }, 3.8)
      .add(() => {
        gate.remove();
        document.dispatchEvent(new CustomEvent('invite:open'));
      });
    if (calm) tl.timeScale(3);
  }

  btn.addEventListener('click', open);
  // the whole screen is tappable too
  gate.addEventListener('click', (e) => { if (!btn.contains(e.target)) open(); });
})();
