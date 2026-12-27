"use client";

import { useEffect, useRef } from "react";
import { afterLoadOrScroll } from "@/components/landing/motion-gate";

/* Leaf light: the page is an ivory wall in the sun, and a coconut palm and a mango branch outside the window throw
   their shadows on it. The leaves are drawn, not a picture or a video, so they are sharp on any screen and weigh nothing.
   Scrolling stirs the leaves, and the light turns from morning to evening on the way down the page.
   Sits behind everything (fixed, z-index -1); sections without a background of their own show it. */

type Leaf = { a: number; len: number; w: number; bend: number; ph: number };
type Twig = { s: number; side: 1 | -1; len: number; a: number; ph: number; leaves: Leaf[] };
type Branch = { x: number; y: number; a: number; len: number; droop: number; ph: number; twigs: Twig[] };
type Frond = { x: number; y: number; a: number; len: number; droop: number; ph: number };

const DOWN = Math.PI / 2;

/** the same "random" numbers on every visit, so the trees always grow the same way */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function growBranch(seed: number, x: number, y: number, a: number, len: number, droop: number, twigs: number, leaf: number): Branch {
  const r = seeded(seed);
  return {
    x, y, a, len, droop, ph: r() * 6,
    twigs: Array.from({ length: twigs }, (_, i) => {
      const last = i === twigs - 1;
      const n = 6 + Math.floor(r() * 4);
      return {
        s: last ? 1 : 0.16 + (0.8 * i) / twigs + r() * 0.05,
        side: (i % 2 ? 1 : -1) as 1 | -1,
        len: len * (last ? 0.04 : 0.1 + r() * 0.13),
        a: last ? 0 : 0.55 + r() * 0.5,
        ph: r() * 6,
        // mango leaves grow in a whorl at the tip of each twig and hang
        leaves: Array.from({ length: n }, (_, k) => ({
          a: ((k + 0.5) / n - 0.5) * 3.5 + (r() - 0.5) * 0.75,
          len: leaf * (0.72 + r() * 0.5),
          w: 0.1 + r() * 0.05,
          bend: (r() - 0.5) * 0.3,
          ph: r() * 6,
        })),
      };
    }),
  };
}

/** a long pointed leaf from (x, y). Always drawn the same way round, so overlapping leaves join into one shadow. */
function leafPath(c: CanvasRenderingContext2D, x: number, y: number, a: number, len: number, w: number, bend: number) {
  const dx = Math.cos(a) * len, dy = Math.sin(a) * len;
  const nx = -dy, ny = dx;
  const at = (t: number, o: number): [number, number] => [x + dx * t + nx * o, y + dy * t + ny * o];
  c.moveTo(x, y);
  c.bezierCurveTo(...at(0.22, w * 1.15 + bend * 0.4), ...at(0.68, w + bend), ...at(1, bend * 0.9));
  c.bezierCurveTo(...at(0.68, -w + bend), ...at(0.22, -w * 1.15 + bend * 0.4), x, y);
}

function drawBranch(c: CanvasRenderingContext2D, b: Branch, t: number, wind: number) {
  const N = 22;
  const pts: [number, number, number][] = [];
  let x = b.x, y = b.y;
  const sway = Math.sin(t * 0.42 + b.ph) * 0.018 + wind * 0.035;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const a = b.a + b.droop * s * s + sway * s * 2;
    pts.push([x, y, a]);
    x += (Math.cos(a) * b.len) / N;
    y += (Math.sin(a) * b.len) / N;
  }
  c.beginPath();
  for (let i = 0; i < N; i++) {
    c.lineWidth = Math.max(0.6, b.len * 0.0085 * (1 - (0.8 * i) / N));
    c.beginPath();
    c.moveTo(pts[i][0], pts[i][1]);
    c.lineTo(pts[i + 1][0], pts[i + 1][1]);
    c.stroke();
  }
  c.lineWidth = Math.max(0.5, b.len * 0.003);
  const tips: [number, number, number][] = [];
  c.beginPath();
  for (const tw of b.twigs) {
    const p = pts[Math.min(N, Math.round(tw.s * N))];
    const a = p[2] + tw.side * tw.a + Math.sin(t * 0.7 + tw.ph) * 0.03 + wind * 0.07;
    const a2 = a + (DOWN - a) * 0.45;
    const mx = p[0] + Math.cos(a) * tw.len * 0.5, my = p[1] + Math.sin(a) * tw.len * 0.5;
    const ex = mx + Math.cos(a2) * tw.len * 0.55, ey = my + Math.sin(a2) * tw.len * 0.55;
    c.moveTo(p[0], p[1]);
    c.quadraticCurveTo(mx, my, ex, ey);
    tips.push([ex, ey, a2]);
  }
  c.stroke();
  c.beginPath();
  b.twigs.forEach((tw, i) => {
    const [ex, ey, dir] = tips[i];
    for (const l of tw.leaves) {
      const open = dir + l.a;
      const a = open + (DOWN - open) * 0.42 + Math.sin(t * 1.05 + l.ph + tw.ph) * (0.035 + Math.abs(wind) * 0.09) + wind * 0.12;
      leafPath(c, ex, ey, a, l.len, l.w, l.bend);
    }
  });
  c.fill();
}

function drawFrond(c: CanvasRenderingContext2D, f: Frond, t: number, wind: number) {
  const N = 30;
  let x = f.x, y = f.y;
  const sway = Math.sin(t * 0.33 + f.ph) * 0.05 + wind * 0.07;
  c.beginPath();
  const rib: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const a = f.a + f.droop * Math.pow(s, 1.5) + sway * s;
    rib.push([x, y]);
    if (i > 2) {
      const len = f.len * 0.3 * Math.pow(Math.sin(Math.PI * (0.13 + 0.84 * s)), 0.75);
      for (const side of [1, -1]) {
        const open = a + side * (0.98 - 0.6 * s);
        const la = open + (DOWN - open) * 0.1 + Math.sin(t * 0.9 + i * 0.9 + f.ph) * (0.018 + Math.abs(wind) * 0.04);
        leafPath(c, x, y, la, len, 0.032, side * 0.06);
      }
    }
    x += (Math.cos(a) * f.len) / N;
    y += (Math.sin(a) * f.len) / N;
  }
  c.fill();
  for (let i = 0; i < N; i++) {
    c.lineWidth = Math.max(0.5, f.len * 0.012 * (1 - (0.85 * i) / N));
    c.beginPath();
    c.moveTo(...rib[i]);
    c.lineTo(...rib[i + 1]);
    c.stroke();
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

const INK = "rgb(88,58,46)";

export function LeafLight() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = wrap.current!, el = canvas.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const out = el.getContext("2d");
    if (!out) return;
    let raf = 0, last = 0, clock = 40, wind = 0, push = 0, lastY = window.scrollY, W = 0, H = 0;
    let paint = (_t: number, _w: number, _p: number) => {};

    const build = () => {
      const w = box.clientWidth, h = box.clientHeight;
      if (w === W && h === H) return;
      W = w; H = h;
      const phone = w < 700;
      const u = phone ? h * 0.62 : Math.min(Math.max(w * 0.56, h * 0.9), w * 0.78);
      const K = 0.5;
      el.width = Math.round(w * K);
      el.height = Math.round(h * K);
      const far = sheet(w, h, 0.5, 2), mid = sheet(w, h, 0.5, 2), near = sheet(w, h, 0.5, 1);
      const palms: Frond[] = phone
        ? [
            { x: -0.42 * w, y: 0.3 * h, a: -0.5, len: u * 0.82, droop: 1.65, ph: 0.4 },
            { x: -0.3 * w, y: 0.86 * h, a: -0.75, len: u * 0.6, droop: 1.5, ph: 2.1 },
          ]
        : [
            { x: -0.14 * w, y: 0.56 * h, a: -0.92, len: u * 0.8, droop: 1.3, ph: 0.4 },
            { x: -0.1 * w, y: -0.06 * h, a: 0.05, len: u * 0.98, droop: 0.8, ph: 2.1 },
          ];
      const boughs = [
        growBranch(7, 1.12 * w, -0.08 * h, Math.PI * 0.86, u * 0.86, -0.7, 14, u * 0.105),
        growBranch(23, 1.12 * w, 0.2 * h, Math.PI * 0.95, u * 0.56, -1.0, 9, u * 0.11),
      ];
      const tips = [
        growBranch(41, 0.84 * w, -0.14 * h, Math.PI * 0.64, u * 0.56, -0.25, 9, u * 0.098),
        growBranch(59, 1.12 * w, 0.46 * h, Math.PI * 0.92, u * 0.36, -1.05, 6, u * 0.108),
      ];
      paint = (t, wd, p) => {
        // the sun goes down the page with the reader: the shadows slide apart and grow longer
        const lay = (s: ReturnType<typeof sheet>, dx: number, alpha: number, fn: (c: CanvasRenderingContext2D) => void) => {
          s.draw(INK, (c) => {
            c.transform(1, 0, 0, 1 + p * 0.14, dx * p * w, 0);
            fn(c);
          });
          out.globalAlpha = alpha;
          out.drawImage(s.el, 0, 0, el.width, el.height);
        };
        out.clearRect(0, 0, el.width, el.height);
        lay(far, 0.05, 0.5, (c) => palms.forEach((f) => drawFrond(c, f, t, wd)));
        lay(mid, -0.04, 0.62, (c) => boughs.forEach((b) => drawBranch(c, b, t, wd)));
        lay(near, -0.08, 0.8, (c) => tips.forEach((b) => drawBranch(c, b, t + 3, wd)));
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
      paint(clock, wind, light());
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(frame);
    };
    const once = () => paint(clock, 0.2, light());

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
