/* The song and the little sounds.
   One switch (the equaliser in the top bar) turns all of it on or off.
   The effects are synthesised with Web Audio, so there are no extra files to load. */
(function () {
  'use strict';
  var C = window.INVITE || {};
  var S = window.RRsound = { on: false, ctx: null, out: null, music: null, sfx: sfx, start: start, stop: stop, unlock: unlock };

  if (C.music) {
    S.music = new Audio(C.music);
    S.music.loop = true;
    S.music.preload = 'none';   // nothing downloads until the guest asks for sound
  }

  // Web Audio must be created or resumed inside a tap
  function unlock() {
    try {
      if (!S.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        S.ctx = new AC();
        S.out = S.ctx.createGain(); S.out.gain.value = 0.9;
        var comp = S.ctx.createDynamicsCompressor();
        S.out.connect(comp); comp.connect(S.ctx.destination);
      }
      if (S.ctx.state === 'suspended') S.ctx.resume();
    } catch (e) { S.ctx = null; }
  }

  var fadeTimer = null;
  function fadeTo(v, ms, done) {
    var m = S.music; if (!m) return;
    clearInterval(fadeTimer);
    var from = m.volume, t0 = Date.now();
    fadeTimer = setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / ms);
      try { m.volume = from + (v - from) * k; } catch (e) {}
      if (k >= 1) { clearInterval(fadeTimer); if (done) done(); }
    }, 40);
  }

  function start() {
    unlock();
    S.on = true;
    if (S.music) {
      try { S.music.volume = 0; } catch (e) {}
      var p = S.music.play();
      if (p && p.catch) p.catch(function () {});
      fadeTo(0.62, 2400);
    }
    document.dispatchEvent(new CustomEvent('rr:sound', { detail: true }));
  }
  function stop() {
    S.on = false;
    if (S.music) fadeTo(0, 500, function () { S.music.pause(); });
    document.dispatchEvent(new CustomEvent('rr:sound', { detail: false }));
  }

  // pause with the tab, carry on when the guest comes back
  document.addEventListener('visibilitychange', function () {
    if (!S.music || !S.on) return;
    if (document.hidden) S.music.pause();
    else { var p = S.music.play(); if (p && p.catch) p.catch(function () {}); }
  });

  /* ---------- effects ---------- */
  function env(g, t, a, v, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function tone(o) {
    var c = S.ctx, t = c.currentTime + (o.at || 0);
    var osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.glide || 0.08));
    env(g, t, o.a || 0.005, o.v || 0.1, o.d || 0.3);
    osc.connect(g); g.connect(o.dest || S.out);
    osc.start(t); osc.stop(t + (o.a || 0.005) + (o.d || 0.3) + 0.05);
  }
  var noiseBuf = null;
  function noise(dur, spikes) {
    var c = S.ctx, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) {
      d[i] = (Math.random() * 2 - 1) * (spikes ? 0.05 : 1);
      if (spikes && Math.random() < spikes) d[i] = (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.7);
    }
    return b;
  }
  function play(buf, o) {
    var c = S.ctx, t = c.currentTime + (o.at || 0), src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf;
    f.type = o.filter || 'bandpass'; f.frequency.setValueAtTime(o.f || 1500, t); f.Q.value = o.q || 0.8;
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.sweep || 0.4));
    env(g, t, o.a || 0.01, o.v || 0.1, o.d || 0.4);
    src.connect(f); f.connect(g); g.connect(S.out);
    src.start(t); src.stop(t + (o.a || 0.01) + (o.d || 0.4) + 0.05);
  }
  function bell(f, at, v) {
    [[1, 1, 2.2], [2.76, 0.4, 1.2], [5.4, 0.22, 0.6]].forEach(function (p) {
      tone({ f: f * p[0], at: at, v: v * p[1], a: 0.004, d: p[2] });
    });
  }

  var FX = {
    // the first message lands
    pop: function () {
      tone({ f: 520, f2: 980, glide: 0.06, v: 0.22, a: 0.004, d: 0.11 });
      tone({ f: 1320, at: 0.055, v: 0.09, a: 0.003, d: 0.12 });
    },
    // the needle drops on the record
    needle: function () {
      tone({ f: 90, f2: 50, glide: 0.12, v: 0.25, a: 0.003, d: 0.18 });
      play(noise(2.2, 0.0012), { filter: 'highpass', f: 900, v: 0.5, a: 0.05, d: 2.1 });
    },
    // the gold thread joins their two windows
    chime: function () {
      bell(1046.5, 0, 0.12);
      bell(1568, 0.16, 0.09);
    },
    // the metro pulls away
    metro: function () {
      [784, 659.3, 523.3].forEach(function (f, i) { tone({ f: f, type: 'triangle', at: i * 0.3, v: 0.09, a: 0.01, d: 0.7 }); });
    },
    // the start lights, one by one
    beep: function () { tone({ f: 440, type: 'square', v: 0.035, a: 0.004, d: 0.16 }); },
    // lights out: the engine screams away through one gear change, fading as the car leaves
    go: function () {
      var c = S.ctx, t = c.currentTime + 0.03, lp = c.createBiquadFilter(), g = c.createGain();
      lp.type = 'lowpass'; lp.Q.value = 3;
      lp.frequency.setValueAtTime(600, t); lp.frequency.exponentialRampToValueAtTime(2400, t + 0.55);
      lp.frequency.setValueAtTime(1500, t + 0.6); lp.frequency.exponentialRampToValueAtTime(3000, t + 1.2);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.08, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
      lp.connect(g); g.connect(S.out);
      [1, 1.012, 0.5].forEach(function (m) {
        var o = c.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(90 * m, t); o.frequency.exponentialRampToValueAtTime(430 * m, t + 0.55);
        o.frequency.linearRampToValueAtTime(300 * m, t + 0.62); o.frequency.exponentialRampToValueAtTime(560 * m, t + 1.25);
        o.frequency.exponentialRampToValueAtTime(470 * m, t + 1.7);
        o.connect(lp); o.start(t); o.stop(t + 1.75);
      });
      play(noise(1.4), { f: 300, f2: 2600, sweep: 1.0, v: 0.07, a: 0.25, d: 1.0, at: 0.05 });
      play(noise(0.6), { filter: 'lowpass', f: 900, v: 0.12, a: 0.01, d: 0.5 });   // tyres biting
    },
    // the clipping turns over
    whoosh: function () { play(noise(0.8), { f: 400, f2: 2400, sweep: 0.5, q: 1.2, v: 0.12, a: 0.12, d: 0.5 }); },
    // the postmark lands
    stamp: function () {
      tone({ f: 140, f2: 60, glide: 0.1, v: 0.3, a: 0.002, d: 0.16 });
      play(noise(0.2), { filter: 'lowpass', f: 1800, v: 0.12, a: 0.002, d: 0.08 });
    },
    // the wax seal snaps: a dull thump under a few brittle cracks, crumbs of wax, then the paper gives way
    open: function () {
      tone({ f: 190, f2: 68, glide: 0.08, v: 0.3, a: 0.002, d: 0.13 });
      [[0, 0.34, 2600], [0.021, 0.22, 3500], [0.048, 0.27, 2100], [0.092, 0.15, 4300]].forEach(function (c) {
        play(noise(0.08), { filter: 'highpass', f: c[2], q: 0.7, at: c[0], v: c[1], a: 0.001, d: 0.04 });
      });
      play(noise(0.34, 0.012), { filter: 'highpass', f: 2400, q: 0.6, at: 0.11, v: 0.55, a: 0.004, d: 0.3 });
      play(noise(0.9), { f: 650, f2: 2300, sweep: 0.5, q: 0.9, at: 0.32, v: 0.075, a: 0.09, d: 0.55 });
    }
  };

  function sfx(name) {
    if (!S.on || !S.ctx || document.hidden || !FX[name]) return;
    try { if (S.ctx.state === 'suspended') S.ctx.resume(); FX[name](); } catch (e) {}
  }
})();
