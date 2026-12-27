"use client";

import { useEffect, useRef } from "react";
import { afterLoadOrScroll } from "@/components/landing/motion-gate";

/* Leaf light: the page is an ivory wall in the sun, and a cherry tree in full bloom outside the window throws its shadow
   on it. The tree is drawn, not a picture or a video, so it is sharp on any screen and weighs nothing.
   Scrolling stirs the branches, and the light turns from morning to evening on the way down the page.
   Sits behind everything (fixed, z-index -1); sections without a background of their own show it. */

type Tuft = { s: number; a: number; v: number; size: number; ph: number };
type Twig = { s: number; a: number; len: number; ph: number; tufts: Tuft[] };
type Limb = { s: number; a: number; len: number; hang: number; ph: number; twigs: Twig[] };
type Bough = { x: number; y: number; a: number; len: number; droop: number; ph: number; limbs: Limb[] };
type Pt = [x: number, y: number, a: number];

const DOWN = Math.PI / 2;
const INK = "rgb(88,58,46)";

/** the same "random" numbers on every visit, so the tree always grows the same way */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- the blossom: clusters are drawn once into a small sheet, then stamped along the twigs ---------- */

const KINDS = 16, UNIT = 20, CELL_W = 5 * UNIT, CELL_H = 5.6 * UNIT, ROOT_X = 1.3 * UNIT;

/** five rounded petals, each with the little notch at its tip, and a darker heart with its stamens. Petals let some light
    through, so flowers that overlap stay readable as flowers. `tilt` turns the flower away from the light. */
function blossom(c: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, turn: number, tilt: number) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(1, tilt);
  c.rotate(rot);
  c.globalAlpha = 0.5;
  c.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5, cos = Math.cos(a) * r, sin = Math.sin(a) * r;
    const at = (u: number, v: number): [number, number] => [u * cos - v * sin, u * sin + v * cos];
    c.moveTo(...at(0.06, 0));
    c.bezierCurveTo(...at(0.3, -0.34), ...at(0.74, -0.52), ...at(1, -0.17));
    c.lineTo(...at(0.83, 0));
    c.lineTo(...at(1, 0.17));
    c.bezierCurveTo(...at(0.74, 0.52), ...at(0.3, 0.34), ...at(0.06, 0));
  }
  c.fill();
  c.globalAlpha = 0.8;
  c.lineWidth = r * 0.055;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i + 0.5) * Math.PI * 0.2, d = r * (i % 2 ? 0.46 : 0.36);
    c.moveTo(0, 0);
    c.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  c.stroke();
  c.beginPath();
  c.arc(0, 0, r * 0.15, 0, 7);
  c.fill();
  c.restore();
}

/** a small oval leaf with a drawn-out tip */
function leaf(c: CanvasRenderingContext2D, x: number, y: number, a: number, len: number, w: number) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(len * 0.2, -w, len * 0.62, -w, len, 0);
  c.bezierCurveTo(len * 0.62, w, len * 0.2, w, 0, 0);
  c.fill();
  c.restore();
}

/** the clusters: two to four flowers on thin stems from one point, with a bud and a young leaf or two */
function clusters() {
  const el = document.createElement("canvas");
  el.width = CELL_W * KINDS;
  el.height = CELL_H;
  const c = el.getContext("2d")!;
  c.fillStyle = c.strokeStyle = INK;
  c.lineCap = "round";
  const r = seeded(11);
  for (let k = 0; k < KINDS; k++) {
    c.setTransform(1, 0, 0, 1, k * CELL_W + ROOT_X, CELL_H / 2);
    const leafy = k % 5 === 4;
    const n = leafy ? 1 : 2 + Math.floor(r() * 2.6);
    const stem = (x: number, y: number) => {
      c.lineWidth = UNIT * 0.085;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(x * 0.5, y * 0.35, x, y);
      c.stroke();
    };
    for (let i = 0; i < n; i++) {
      const a = n > 1 ? (i / (n - 1) - 0.5) * (0.95 + n * 0.42) + (r() - 0.5) * 0.2 : (r() - 0.5) * 0.4;
      const d = UNIT * (i % 2 ? 1.75 + r() * 0.5 : 1.35 + r() * 0.4), x = Math.cos(a) * d, y = Math.sin(a) * d;
      stem(x, y);
      blossom(c, x, y, UNIT * (0.86 + r() * 0.2), r() * 6, a, r() < 0.25 ? 0.55 + r() * 0.2 : 0.88 + r() * 0.12);
    }
    const bud = (r() - 0.5) * 2.4, far = UNIT * (1.8 + r() * 0.8);
    stem(Math.cos(bud) * far, Math.sin(bud) * far);
    leaf(c, Math.cos(bud) * far, Math.sin(bud) * far, bud, UNIT * 0.6, UNIT * 0.24);
    c.globalAlpha = 0.85;
    for (let i = 0; i < (leafy ? 3 : k % 2); i++) {
      const a = (leafy ? (i / 2 - 0.5) * 2 : 1.2) + (r() - 0.5) * 0.4;
      leaf(c, 0, 0, a, UNIT * (1.5 + r() * 0.6), UNIT * (0.34 + r() * 0.1));
    }
    c.globalAlpha = 1;
  }
  return el;
}

/* ---------- the tree: boughs carry limbs, limbs carry twigs, twigs carry the clusters ---------- */

type Growth = { x: number; y: number; a: number; len: number; droop: number; limbs: number; limb: number; flower: number };

function growBough(seed: number, g: Growth): Bough {
  const r = seeded(seed);
  const tuft = (s: number, side: number): Tuft => ({ s, a: side * (0.5 + r() * 0.8), v: Math.floor(r() * KINDS), size: g.flower * (0.82 + r() * 0.36), ph: r() * 6 });
  return {
    x: g.x, y: g.y, a: g.a, len: g.len, droop: g.droop, ph: r() * 6,
    limbs: Array.from({ length: g.limbs }, (_, i) => {
      const s = 0.12 + (0.88 * (i + r() * 0.5)) / g.limbs;
      const len = g.limb * (0.65 + r() * 0.6) * (1 - 0.35 * s);
      const n = Math.max(3, Math.round(len / (g.flower * 3.1)));
      return {
        s: Math.min(1, s), a: (i % 2 ? 1 : -1) * (0.5 + r() * 0.6), len, hang: 0.35 + r() * 0.4, ph: r() * 6,
        twigs: Array.from({ length: n }, (_, k) => {
          const last = k === n - 1;
          return {
            s: last ? 1 : 0.14 + (0.86 * k) / n + r() * 0.06,
            a: last ? 0 : (k % 2 ? 1 : -1) * (0.55 + r() * 0.6),
            len: g.flower * (2.2 + r() * 3.4), ph: r() * 6,
            tufts: [tuft(0.3, r() < 0.5 ? 1 : -1), tuft(0.68, r() < 0.5 ? 1 : -1), { ...tuft(1, 1), a: (r() - 0.5) * 0.5 }],
          };
        }),
      };
    }),
  };
}

/** walks along a curved branch and returns the points on it */
function walk(x: number, y: number, len: number, n: number, angle: (s: number) => number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = angle(i / n);
    pts.push([x, y, a]);
    x += (Math.cos(a) * len) / n;
    y += (Math.sin(a) * len) / n;
  }
  return pts;
}

function line(c: CanvasRenderingContext2D, pts: Pt[], from: number, to: number) {
  for (let i = 0; i < pts.length - 1; i++) {
    c.lineWidth = from + ((to - from) * i) / (pts.length - 1);
    c.beginPath();
    c.moveTo(pts[i][0], pts[i][1]);
    c.lineTo(pts[i + 1][0], pts[i + 1][1]);
    c.stroke();
  }
}

function drawBough(c: CanvasRenderingContext2D, b: Bough, stamps: HTMLCanvasElement, t: number, wind: number) {
  const base = c.getTransform();
  const sway = Math.sin(t * 0.42 + b.ph) * 0.016 + wind * 0.03;
  const main = walk(b.x, b.y, b.len, 18, (s) => b.a + b.droop * s * s + sway * s * 2);
  line(c, main, b.len * 0.013, b.len * 0.004);
  for (const l of b.limbs) {
    const p = main[Math.round(l.s * 18)];
    const start = p[2] + l.a;
    const give = Math.sin(t * 0.6 + l.ph) * 0.03 + wind * 0.09;
    // the weight of the flowers pulls the limb down along its length
    const limb = walk(p[0], p[1], l.len, 8, (s) => start + (DOWN - start) * l.hang * Math.sqrt(s) + give * s);
    line(c, limb, b.len * 0.0045, b.len * 0.0016);
    for (const w of l.twigs) {
      const q = limb[Math.round(w.s * 8)];
      const a0 = q[2] + w.a;
      const a = a0 + (DOWN - a0) * 0.25 + Math.sin(t * 0.8 + w.ph) * 0.04 + wind * 0.1;
      const dx = Math.cos(a) * w.len, dy = Math.sin(a) * w.len;
      c.lineWidth = b.len * 0.0014;
      c.beginPath();
      c.moveTo(q[0], q[1]);
      c.lineTo(q[0] + dx, q[1] + dy);
      c.stroke();
      for (const f of w.tufts) {
        const f0 = a + f.a;
        const fa = f0 + (DOWN - f0) * 0.3 + Math.sin(t * 1.15 + f.ph) * (0.06 + Math.abs(wind) * 0.12) + wind * 0.14;
        const k = f.size / UNIT, turn = k * (0.9 + 0.1 * Math.sin(t * 0.9 + f.ph * 2));
        c.transform(Math.cos(fa) * k, Math.sin(fa) * k, -Math.sin(fa) * turn, Math.cos(fa) * turn, q[0] + dx * f.s, q[1] + dy * f.s);
        c.drawImage(stamps, f.v * CELL_W, 0, CELL_W, CELL_H, -ROOT_X, -CELL_H / 2, CELL_W, CELL_H);
        c.setTransform(base);
      }
    }
  }
}

/** a drawing surface at a fraction of the screen's size, with its own soft blur (halving and doubling the picture:
    works in every browser, unlike canvas filters, and costs almost nothing at this size) */
function sheet(w: number, h: number, scale: number, soft: number) {
  const make = (k: number) => {
    const el = document.createElement("canvas");
    el.width = Math.max(1, Math.round(w * scale * k));
    el.height = Math.max(1, Math.round(h * scale * k));
    return el;
  };
  const el = make(1);
  const c = el.getContext("2d")!;
  const steps = Array.from({ length: soft }, (_, i) => make(1 / 2 ** (i + 1)));
  const copy = (from: HTMLCanvasElement, to: HTMLCanvasElement) => {
    const k = to.getContext("2d")!;
    k.globalCompositeOperation = "copy";
    k.drawImage(from, 0, 0, to.width, to.height);
  };
  return {
    el,
    draw(ink: string, fn: (c: CanvasRenderingContext2D) => void) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = "source-over";
      c.clearRect(0, 0, el.width, el.height);
      c.setTransform(scale, 0, 0, scale, 0, 0);
      c.fillStyle = c.strokeStyle = ink;
      c.lineCap = "round";
      fn(c);
      const chain = [el, ...steps];
      for (let i = 1; i < chain.length; i++) copy(chain[i - 1], chain[i]);
      c.setTransform(1, 0, 0, 1, 0, 0);
      for (let i = chain.length - 1; i > 0; i--) copy(chain[i], chain[i - 1]);
    },
  };
}

export function LeafLight() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = wrap.current!, el = canvas.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const out = el.getContext("2d");
    if (!out) return;
    let raf = 0, last = 0, clock = 40, wind = 0, push = 0, lastY = window.scrollY, W = 0, H = 0;
    let paint = (_t: number, _w: number, _p: number, _all: boolean) => {};

    const build = () => {
      const w = box.clientWidth, h = box.clientHeight;
      if (w === W && h === H) return;
      W = w; H = h;
      const phone = w < 700;
      const u = phone ? h * 0.62 : Math.min(Math.max(w * 0.56, h * 0.9), w * 0.78);
      const K = 0.75; // the shadows are soft: three quarters of the screen's size is plenty
      el.width = Math.round(w * K);
      el.height = Math.round(h * K);
      const far = sheet(w, h, 0.25, 1), mid = sheet(w, h, 0.5, 0), near = sheet(w, h, 0.75, 0);
      const stamps = clusters();
      const flower = u * (phone ? 0.025 : 0.0205);
      const back = [
        growBough(5, { x: -0.1 * w, y: -0.12 * h, a: 0.42, len: u * 0.74, droop: 0.35, limbs: 8, limb: u * 0.34, flower: flower * 1.9 }),
      ];
      const boughs = [
        growBough(7, { x: 1.08 * w, y: -0.02 * h, a: Math.PI * 0.97, len: u * 0.88, droop: -0.3, limbs: phone ? 9 : 11, limb: u * 0.46, flower }),
        growBough(29, { x: 1.1 * w, y: (phone ? 0.63 : 0.24) * h, a: Math.PI * (phone ? 1.02 : 0.92), len: u * (phone ? 0.26 : 0.42), droop: -0.75, limbs: phone ? 5 : 6, limb: u * (phone ? 0.26 : 0.34), flower }),
      ];
      const tips = [
        growBough(47, { x: 0.94 * w, y: -0.14 * h, a: Math.PI * 0.74, len: u * 0.58, droop: -0.3, limbs: phone ? 6 : 7, limb: u * 0.4, flower: flower * 1.08 }),
      ];
      const layers: { s: ReturnType<typeof sheet>; dx: number; alpha: number; trees: Bough[] }[] = [
        { s: far, dx: 0.05, alpha: 0.55, trees: back },
        { s: mid, dx: -0.04, alpha: 0.8, trees: boughs },
        { s: near, dx: -0.08, alpha: 0.95, trees: tips },
      ];
      let turn = 0;
      paint = (t, wd, p, all) => {
        // the flowers move so slowly that the layers can take turns: one is redrawn per picture unless the page is moving
        const due = [1, 2, 0, 2, 1, 2][turn++ % 6];
        out.clearRect(0, 0, el.width, el.height);
        layers.forEach(({ s, dx, alpha, trees }, i) => {
          if (all || i === due)
            s.draw(INK, (c) => {
              // the sun goes down the page with the reader: the shadows slide apart and grow longer
              c.transform(1, 0, 0, 1 + p * 0.14, dx * p * w, 0);
              trees.forEach((b) => drawBough(c, b, stamps, t + i, wd));
            });
          out.globalAlpha = alpha;
          out.drawImage(s.el, 0, 0, el.width, el.height);
        });
      };
    };

    const progress = () => Math.min(1, window.scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    const light = () => {
      const p = progress();
      box.style.setProperty("--eve", p.toFixed(3));
      // full strength on the opening screen, quieter behind the reading
      box.style.setProperty("--shade", (1 - 0.52 * Math.min(1, window.scrollY / (innerHeight * 0.9))).toFixed(3));
      return p;
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = now - last;
      if (dt < 31) return; // 30 pictures a second is plenty for something this slow
      last = now;
      const step = Math.min(dt, 100) / 1000;
      clock += step;
      const y = window.scrollY;
      push = push * 0.92 + Math.max(-1, Math.min(1, (y - lastY) / 260)) * 0.16;
      lastY = y;
      const breeze = 0.32 * Math.sin(clock * 0.21) + 0.22 * Math.sin(clock * 0.53 + 1.3);
      wind += (breeze + push * 1.5 - wind) * 0.12;
      paint(clock, wind, light(), Math.abs(push) > 0.04);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(frame);
    };
    const once = () => paint(clock, 0.2, light(), true);

    const cancel = afterLoadOrScroll(() => {
      build();
      once();
      box.dataset.on = "";
      if (still) window.addEventListener("scroll", light, { passive: true });
      else {
        run();
        document.addEventListener("visibilitychange", run);
      }
    });
    const ro = new ResizeObserver(() => {
      if (!("on" in box.dataset)) return;
      build();
      once();
    });
    ro.observe(box);
    return () => {
      cancel();
      ro.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", light);
      document.removeEventListener("visibilitychange", run);
    };
  }, []);

  return (
    <div ref={wrap} className="leaf-light" aria-hidden>
      <canvas ref={canvas} />
      <i />
    </div>
  );
}
