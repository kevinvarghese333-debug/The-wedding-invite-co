/* Petals: the swipe-to-reveal heap on the opening, plus a light particle
   sky used for the drift over the arch and the RSVP burst.
   Sprites come from one painted sheet (img/petals.webp + petals.json). */
(function () {
  'use strict';

  // requestAnimationFrame never fires in a hidden tab or preview pane, so fall back to a timer
  function frame(cb) {
    let done = false;
    requestAnimationFrame(t => { if (!done) { done = true; cb(t); } });
    setTimeout(() => { if (!done) { done = true; cb(performance.now()); } }, 60);
  }

  const sprites = [];
  const ready = new Promise((res, rej) => {
    const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = 'img/petals.webp';
  }).then(sheet => {
    const rects = window.PETAL_RECTS || [];
    rects.forEach(([x, y, w, h]) => {
      const pad = 5, c = document.createElement('canvas');
      c.width = w + pad * 2; c.height = h + pad * 2;
      const g = c.getContext('2d');
      g.shadowColor = 'rgba(110, 50, 55, .26)';
      g.shadowBlur = 4; g.shadowOffsetY = 2;
      g.drawImage(sheet, x, y, w, h, pad, pad, w, h);
      sprites.push(c);
    });
  });

  const rand = (a, b) => a + Math.random() * (b - a);
  const DPR = () => Math.min(window.devicePixelRatio || 1, 2);

  function drawPetal(g, p) {
    const s = sprites[p.spr];
    if (!s) return;
    const k = p.size / Math.max(s.width, s.height);
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.a);
    g.scale(k * (p.flip !== undefined ? Math.cos(p.flip) : 1), k);
    if (p.alpha !== undefined) g.globalAlpha = p.alpha;
    g.drawImage(s, -s.width / 2, -s.height / 2);
    g.restore();
  }

  /* ---------- the heap on the opening ---------- */
  function Heap(canvas, section, target, opts) {
    const g = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, petals = [], running = false, cleared = false;
    let photo = { x: 0, y: 0, w: 0, h: 0 }, coverTotal = 1;
    let last = null, firstTouch = false, downAt = null;

    function measure() {
      const sr = section.getBoundingClientRect();
      const tr = target.getBoundingClientRect();
      dpr = DPR();
      W = sr.width; H = sr.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      const nx = tr.left - sr.left, ny = tr.top - sr.top;
      const old = photo;
      photo = { x: nx, y: ny, w: tr.width, h: tr.height };
      return old;
    }

    function build() {
      measure();
      petals = [];
      const unit = photo.w / 260;               // petal scale follows the print size
      const n = Math.round(210 * Math.min(1.25, Math.max(.8, unit)));
      const cx = photo.x + photo.w / 2, cy = photo.y + photo.h / 2 + 10;
      for (let i = 0; i < n; i++) {
        let x, y;
        if (i < n * .82) {
          // cover the print (with its paper edge) completely
          x = photo.x - 18 + Math.random() * (photo.w + 36);
          y = photo.y - 18 + Math.random() * (photo.h + 60);
        } else {
          // a few spill around the heap
          const t = Math.random() * Math.PI * 2, r = rand(.55, .9);
          x = cx + Math.cos(t) * photo.w * r;
          y = cy + Math.sin(t) * photo.h * r * .85;
        }
        petals.push({
          x, y, a: rand(0, Math.PI * 2), size: rand(34, 56) * unit,
          spr: Math.floor(Math.random() * sprites.length),
          vx: 0, vy: 0, va: 0, fly: false, flip: 0, vf: 0, ph: Math.random() * 6,
          cover: x > photo.x && x < photo.x + photo.w && y > photo.y && y < photo.y + photo.h
        });
      }
      coverTotal = petals.filter(p => p.cover).length || 1;
      draw();
    }

    function draw() {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      for (const p of petals) drawPetal(g, p);
    }

    function launch(p, vx, vy) {
      if (p.fly) return;
      p.fly = true;
      p.vx = vx; p.vy = vy;
      p.va = rand(-.14, .14);
      p.vf = rand(.05, .14);
      p.flip = 0;
      // the swiped petal comes to the top of the pile
      petals.splice(petals.indexOf(p), 1); petals.push(p);
    }

    function step(t) {
      let moving = false;
      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];
        if (p.delay > 0) { p.delay--; moving = true; continue; }
        if (!p.fly) continue;
        moving = true;
        p.vx *= .982; p.vy = p.vy * .982 + .07;
        p.x += p.vx + Math.sin(t * .004 + p.ph) * .7;
        p.y += p.vy;
        p.a += p.va; p.flip += p.vf;
        if (p.x < -90 || p.x > W + 90 || p.y > H + 90 || p.y < -260) petals.splice(i, 1);
      }
      draw();
      if (!cleared) checkCleared();
      if (moving) frame(step); else running = false;
    }
    function kick() { if (!running) { running = true; frame(step); } }

    function checkCleared() {
      const left = petals.filter(p => p.cover && !p.fly).length;
      if (1 - left / coverTotal >= (opts.threshold || .6)) blowAway(false);
    }

    function blowAway(fast) {
      if (cleared) return;
      cleared = true;
      canvas.classList.add('done');
      const cx = photo.x + photo.w / 2;
      for (const p of petals) {
        if (p.fly) continue;
        const dir = p.x < cx ? -1 : 1;
        p.delay = fast ? Math.floor(Math.random() * 10) : Math.floor(Math.random() * 26);
        launch(p, dir * rand(5, 11), rand(-6.5, -2));
      }
      kick();
      opts.onCleared && opts.onCleared();
    }

    // segment-to-point distance squared
    function d2(px, py, ax, ay, bx, by) {
      const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
      let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0;
      t = Math.max(0, Math.min(1, t));
      const ex = ax + t * dx - px, ey = ay + t * dy - py;
      return ex * ex + ey * ey;
    }

    function local(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() };
    }

    function sweep(a, b) {
      const R = 30 * (photo.w / 260), R2 = R * R;
      const dt = Math.max(8, b.t - a.t);
      const vx = (b.x - a.x) / dt * 16, vy = (b.y - a.y) / dt * 16;
      let hit = false;
      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];
        if (p.fly) continue;
        if (d2(p.x, p.y, a.x, a.y, b.x, b.y) < R2) {
          const ox = p.x - b.x, oy = p.y - b.y, ol = Math.hypot(ox, oy) || 1;
          launch(p, vx * rand(.35, .7) + ox / ol * rand(1, 3), vy * rand(.35, .7) + oy / ol * rand(.5, 2) - rand(1.5, 3.5));
          hit = true;
        }
      }
      if (hit) kick();
    }

    function burst(at) {
      const R = 70 * (photo.w / 260), R2 = R * R;
      for (const p of petals) {
        if (p.fly) continue;
        const ox = p.x - at.x, oy = p.y - at.y, dd = ox * ox + oy * oy;
        if (dd < R2) {
          const l = Math.sqrt(dd) || 1, f = (1 - l / R) * 7 + 2;
          launch(p, ox / l * f, oy / l * f - 3);
        }
      }
      kick();
    }

    canvas.addEventListener('pointerdown', e => {
      if (cleared) return;
      e.preventDefault(); // a mouse drag would otherwise select the photo and tint it blue
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      last = local(e); downAt = last;
      opts.onTouch && opts.onTouch();
    });
    canvas.addEventListener('pointermove', e => {
      if (cleared) return;
      const p = local(e);
      // mouse sweeps on hover too; touch needs contact anyway
      if (last && (e.buttons || e.pointerType === 'mouse')) sweep(last, p);
      last = p;
    });
    const up = e => {
      if (cleared || !downAt) return;
      const p = local(e);
      if (Math.hypot(p.x - downAt.x, p.y - downAt.y) < 8) burst(p);
      downAt = null;
      if (e.pointerType !== 'mouse') last = null;
      if (!firstTouch) { firstTouch = true; opts.onFirstUp && opts.onFirstUp(); }
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', () => { downAt = null; last = null; });
    canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') last = null; });

    let rw = window.innerWidth;
    window.addEventListener('resize', () => {
      if (Math.abs(window.innerWidth - rw) < 2 && petals.length) {
        // height-only change (mobile toolbar): move petals with the print
        const old = measure();
        const dx = photo.x - old.x, dy = photo.y - old.y;
        for (const p of petals) { p.x += dx; p.y += dy; }
        draw();
        return;
      }
      rw = window.innerWidth;
      if (cleared) { measure(); petals = []; draw(); } else build();
    });

    ready.then(build);
    return { blowAway: () => blowAway(true) };
  }

  /* ---------- a free sky of falling petals ---------- */
  function Sky(canvas) {
    const g = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, ps = [], running = false, dripping = false, dripRate = 0;
    function size() {
      const r = canvas.getBoundingClientRect();
      dpr = DPR(); W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    size();
    window.addEventListener('resize', size);

    function add(p) {
      ps.push(Object.assign({
        a: rand(0, 6.28), va: rand(-.05, .05), flip: rand(0, 6), vf: rand(.03, .09),
        ph: rand(0, 6), spr: Math.floor(Math.random() * Math.max(1, sprites.length))
      }, p));
      if (!running) { running = true; frame(step); }
    }

    function step(t) {
      if (dripping && Math.random() < dripRate) {
        add({ x: rand(-10, W + 10), y: -20, vx: rand(-.3, .5), vy: rand(.5, 1.1), size: rand(12, 22), g: .004, drag: .995 });
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.vx *= p.drag; p.vy = p.vy * p.drag + p.g;
        p.x += p.vx + Math.sin(t * .0016 + p.ph) * (p.sway || .5);
        p.y += p.vy; p.a += p.va; p.flip += p.vf;
        if (p.y > H + 40 || p.x < -60 || p.x > W + 60) { ps.splice(i, 1); continue; }
        drawPetal(g, p);
      }
      if (ps.length || dripping) frame(step); else { running = false; g.clearRect(0, 0, W, H); }
    }

    return {
      ready,
      drift(on, rate) {
        dripping = on; dripRate = rate || .04;
        if (on) { size(); if (!running) { running = true; frame(step); } }
      },
      burst(n, from) {
        size();
        for (let i = 0; i < n; i++) {
          const x = from.x + rand(-from.spread, from.spread);
          add({ x, y: from.y + rand(-10, 20), vx: rand(-2.2, 2.2), vy: rand(-4.5, -.5), size: rand(14, 28), g: .055, drag: .985, sway: .9 });
        }
      }
    };
  }

  window.Petals = { Heap, Sky, ready };
})();
