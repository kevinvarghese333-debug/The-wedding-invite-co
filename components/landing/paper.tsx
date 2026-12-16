"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Ticks } from "@/components/landing/occasions";
import { EnquireButton } from "@/components/landing/enquiry";
import { afterLoadOrScroll } from "@/components/landing/motion-gate";

/** a 1×1 transparent image: what phones get instead of decorations they don't show */
const NO_IMAGE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

const HEADLINE = "People don't remember boring invitation cards. They remember experiences.";
const LINES_WIDE = ["PEOPLE DON'T REMEMBER", "BORING INVITATION CARDS.", "THEY REMEMBER", "EXPERIENCES."];
const LINES_NARROW = ["PEOPLE DON'T", "REMEMBER BORING", "INVITATION CARDS.", "THEY REMEMBER", "EXPERIENCES."];

/* ---------- dot-matrix headline that lights up around the cursor ---------- */

function DotHeadline() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = wrap.current!;
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dots: { x: number; y: number }[] = [];
    let rows: number[][] = []; // dot x positions per row, left to right, so a frame only visits dots near the glow
    let base: HTMLCanvasElement | null = null;
    let W = 0, H = 0, gap = 6, r = 1.7, R = 150;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const target = { x: -999, y: -999 };
    const pos = { x: -999, y: -999 };
    let hovering = false;
    let raf = 0;
    let t0 = performance.now();
    let visible = true;
    let live = false; // the wandering glow starts once the page has loaded (or on the first scroll or touch)
    let lastFrame = 0;
    let liveAt = 0;
    const coarse = window.matchMedia("(pointer: coarse)").matches; // phones: 30 frames a second is plenty

    const build = () => {
      W = el.clientWidth;
      const narrow = W < 640;
      const lines = narrow ? LINES_NARROW : LINES_WIDE;
      gap = narrow ? 4 : W < 1000 ? 5 : 6;
      r = gap * 0.34;
      R = narrow ? 95 : 160;
      const probe = document.createElement("canvas").getContext("2d")!;
      const family = "Anton, Impact, 'Arial Narrow', sans-serif";
      probe.font = `100px ${family}`;
      const widest = Math.max(...lines.map((l) => probe.measureText(l).width));
      const size = Math.min(Math.floor((100 * W * 0.98) / widest), narrow ? 64 : 112);
      const lh = size * 1.04;
      H = Math.ceil(lh * lines.length);
      el.style.height = `${H}px`;
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.width = `${W}px`; cv.style.height = `${H}px`;

      const off = document.createElement("canvas");
      off.width = W; off.height = H;
      const o = off.getContext("2d")!;
      o.fillStyle = "#000";
      o.font = `${size}px ${family}`;
      o.textAlign = "center";
      o.textBaseline = "alphabetic";
      lines.forEach((l, i) => o.fillText(l, W / 2, size * 0.9 + i * lh));
      const data = o.getImageData(0, 0, W, H).data;
      dots = [];
      rows = [];
      for (let y = gap / 2; y < H; y += gap) {
        const xs: number[] = [];
        for (let x = gap / 2; x < W; x += gap) if (data[((y | 0) * W + (x | 0)) * 4 + 3] > 120) { dots.push({ x, y }); xs.push(x); }
        rows.push(xs);
      }

      base = document.createElement("canvas");
      base.width = W * dpr; base.height = H * dpr;
      const b = base.getContext("2d")!;
      b.scale(dpr, dpr);
      b.fillStyle = `rgba(247, 214, 196, ${narrow ? 0.5 : 0.38})`;
      for (const d of dots) { b.beginPath(); b.arc(d.x, d.y, r, 0, 6.2832); b.fill(); }
    };

    const draw = (now: number) => {
      raf = 0;
      if (!base) return;
      if (coarse && now - lastFrame < 33) {
        if (visible && !reduce) raf = requestAnimationFrame(draw);
        return;
      }
      lastFrame = now;
      if (!hovering) {
        const t = (now - t0) / 1000;
        target.x = W * (0.5 + 0.38 * Math.sin(t * 0.45));
        target.y = H * (0.5 + 0.32 * Math.sin(t * 0.83 + 1.2));
        if (pos.x < -900) { pos.x = target.x; pos.y = target.y; }
      }
      pos.x += (target.x - pos.x) * 0.12;
      pos.y += (target.y - pos.y) * 0.12;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(base, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const t = now / 1000;
      const r0 = Math.max(0, Math.floor((pos.y - R - gap / 2) / gap));
      const r1 = Math.min(rows.length - 1, Math.ceil((pos.y + R - gap / 2) / gap));
      for (let ri = r0; ri <= r1; ri++) {
        const y = gap / 2 + ri * gap, xs = rows[ri];
        for (let j = 0; j < xs.length; j++) {
        const x = xs[j];
        if (x < pos.x - R) continue;
        if (x > pos.x + R) break;
        const d = { x, y };
        const dx = d.x - pos.x, dy = d.y - pos.y;
        const dist = Math.hypot(dx, dy);
        if (dist > R) continue;
        const k = 1 - dist / R;
        const ring = Math.max(0, 1 - Math.abs(dist / R - (0.55 + 0.12 * Math.sin(t * 2.2))) * 3.2);
        const glow = Math.min(1, k * 0.55 + ring * 0.85);
        const ang = Math.atan2(dy, dx);
        const mix = (Math.sin(ang * 2 + t * 1.3) + 1) / 2;
        const cr = Math.round(242 - 2 * mix);
        const cg = Math.round(196 - 58 * mix);
        const cb = Math.round(109 + 51 * mix);
        ctx.fillStyle = `rgba(${cr},${cg},${cb},${0.25 + glow * 0.75})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, r * (1 + glow * 0.7), 0, 6.2832);
        ctx.fill();
        }
      }
      // phones: the glow makes one pass after the page loads, then rests until a finger touches the headline
      if (coarse && !hovering && (!live || now - liveAt > 6000)) { live = false; return; }
      if (visible && !reduce) raf = requestAnimationFrame(draw);
    };

    const kick = () => { if (!raf && visible && !reduce && (live || hovering)) raf = requestAnimationFrame(draw); };
    const onMove = (e: PointerEvent) => {
      const b = cv.getBoundingClientRect();
      target.x = e.clientX - b.left; target.y = e.clientY - b.top;
      if (!hovering) { hovering = true; if (pos.x < -900) { pos.x = target.x; pos.y = target.y; } }
      kick();
    };
    const onLeave = () => { hovering = false; t0 = performance.now() - 2000; };

    let ro: ResizeObserver | undefined;
    let stopWaiting = () => {};
    const start = () => {
      build();
      // the still dots straight away; the moving glow once the page has loaded
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(base!, 0, 0);
      if (reduce) return;
      stopWaiting = afterLoadOrScroll(() => { live = true; liveAt = performance.now(); kick(); });
      let lastW = W;
      ro = new ResizeObserver(() => { if (el.clientWidth !== lastW) { lastW = el.clientWidth; build(); kick(); } });
      ro.observe(el);
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); });
    io.observe(el);
    const host = el.closest("section") ?? el;
    host.addEventListener("pointermove", onMove as EventListener);
    host.addEventListener("pointerleave", onLeave);
    document.fonts.load("100px Anton").then(start, start);

    return () => {
      cancelAnimationFrame(raf);
      stopWaiting();
      ro?.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", onMove as EventListener);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={wrap} className="pc-dots" aria-hidden>
      <canvas ref={canvas} />
    </div>
  );
}

/* ---------- simple fairy lights: a thin wire with small warm bulbs ---------- */

function FairyLights({ className }: { className: string }) {
  const W = 600, H = 120, n = 19;
  const p0 = [0, 6], c = [300, 150], p1 = [600, 14];
  const pt = (t: number) => [
    (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0],
    (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1],
  ];
  const bulbs = Array.from({ length: n }, (_, i) => pt((i + 0.5) / n));
  return (
    <svg className={className} viewBox={`0 0 ${W} ${H}`} aria-hidden>
      <path d={`M${p0} Q${c} ${p1}`} fill="none" stroke="#2A0A0E" strokeWidth="1.4" opacity=".7" />
      {bulbs.map(([x, y], i) => (
        <g key={i} className="pc-bulb" style={{ animationDelay: `${-((i * 0.37) % 2.6)}s` }}>
          <line x1={x} y1={y} x2={x} y2={y + 7} stroke="#2A0A0E" strokeWidth="1" opacity=".7" />
          <circle cx={x} cy={y + 12} r="11" fill="url(#pc-glow)" />
          <circle cx={x} cy={y + 11} r="3.6" fill="#FFE6B0" />
        </g>
      ))}
      <defs>
        <radialGradient id="pc-glow">
          <stop offset="0" stopColor="#FFD58A" stopOpacity=".75" />
          <stop offset="1" stopColor="#FFB45C" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

/* ---------- hero: maroon stage, cutouts in the corners, envelope opens on scroll ---------- */

export function PaperHero({ builder, ticks, reviews }: { builder: string; ticks: string[]; reviews?: React.ReactNode }) {
  const stage = useRef<HTMLElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let ctx: { revert: () => void } | undefined;
    let cancelled = false;
    // the scroll animations load after the page has (or on the first scroll), so they don't delay the first paint
    const stopWaiting = afterLoadOrScroll(() => void (async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      if (cancelled || !stage.current) return;
      gsap.registerPlugin(ScrollTrigger);
      ctx = gsap.context(() => {
        const vw = (n: number) => () => (n * window.innerWidth) / 100;
        const vh = (n: number) => () => (n * window.innerHeight) / 100;
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: stage.current, start: "top 64px", end: "+=150%", pin: true, scrub: 0.7, anticipatePin: 1 },
        });
        tl.to(".pc-copy", { y: vh(-25), opacity: 0, duration: 0.32 }, 0)
          .to(".pc-hint", { opacity: 0, duration: 0.08 }, 0)
          .to(".pc-lights.l", { y: vh(-40), rotation: -10, duration: 0.4 }, 0)
          .to(".pc-lights.r", { y: vh(-40), rotation: 10, duration: 0.4 }, 0)
          .to("#pc-couple", { x: vw(-55), y: vh(-20), rotation: -18, duration: 0.5 }, 0.03)
          .to("#pc-lotus", { x: vw(50), y: vh(-35), rotation: 30, duration: 0.5 }, 0.03)
          .to("#pc-camera", { x: vw(-55), y: vh(30), rotation: -30, duration: 0.5 }, 0.07)
          .to("#pc-ringbox", { x: vw(55), y: vh(30), rotation: 25, duration: 0.5 }, 0.07)
          .to(
            ".pc-env-wrap",
            {
              y: () => {
                const s = stage.current!.getBoundingClientRect();
                const r = stage.current!.querySelector(".pc-env")!.getBoundingClientRect();
                return s.top + s.height / 2 - (r.top + r.height / 2);
              },
              scale: 1.3,
              duration: 0.4,
            },
            0.08,
          )
          .to(".pc-seal", { scale: 1.25, opacity: 0, duration: 0.1 }, 0.4)
          .to(".pc-flap", { rotationX: 180, duration: 0.14 }, 0.44)
          .set(".pc-flap", { zIndex: 1 }, 0.51)
          .to(".pc-letter", { yPercent: -62, duration: 0.2 }, 0.54)
          .to(".pc-dawn", { opacity: 1, duration: 0.3 }, 0.62)
          .to({}, { duration: 0.12 });

        const st = (start: string, end: string) => ({ trigger: "#origin", start, end, scrub: 0.6 });
        gsap.from("#pc-s-photo", { x: -160, rotation: -14, opacity: 0, scrollTrigger: st("top 90%", "top 35%") });
        gsap.from("#pc-s-pol", { x: 180, y: 60, rotation: 24, opacity: 0, scrollTrigger: st("top 85%", "top 25%") });
        gsap.from("#pc-s-bouquet", { y: -140, rotation: 40, opacity: 0, scrollTrigger: st("top 85%", "top 30%") });
        gsap.from("#pc-s-player", { x: -120, y: 80, rotation: -18, opacity: 0, scrollTrigger: st("top 75%", "top 20%") });
        // cards slide in row by row on wider screens; phones get a swipeable row instead
        if (window.innerWidth > 700) {
          gsap.utils.toArray<HTMLElement>(".pc-card").forEach((el, i) => {
            const side = (i % 3) - 1;
            gsap.from(el, { x: side * 200, y: side === 0 ? 110 : 0, rotation: side * 10, scrollTrigger: { trigger: el, start: "top 100%", end: "top 62%", scrub: 0.6 } });
          });
        }
      });
      if (document.readyState === "complete") ScrollTrigger.refresh();
      else window.addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
    })());
    return () => {
      cancelled = true;
      stopWaiting();
      ctx?.revert();
    };
  }, []);

  return (
    <section id="top" ref={stage} aria-labelledby="hero-h" className="pc-stage" data-motion="off">
      <div className="pc-velvet" aria-hidden />

      <FairyLights className="pc-cut pc-lights l" />
      <FairyLights className="pc-cut pc-lights r" />
      {/* hidden on phones, so phones don't download them */}
      <picture>
        <source media="(max-width: 640px)" srcSet={NO_IMAGE} />
        <img className="pc-cut pc-float" id="pc-couple" src="/media/opt/couple-460.webp" alt="" aria-hidden />
      </picture>
      <picture>
        <source media="(max-width: 640px)" srcSet={NO_IMAGE} />
        <img className="pc-cut pc-float d2" id="pc-lotus" src="/media/opt/lotus-380.webp" srcSet="/media/opt/lotus-200.webp 200w, /media/opt/lotus-380.webp 380w" sizes="(max-width: 640px) 90px, 180px" alt="" aria-hidden />
      </picture>
      <img className="pc-cut pc-float d3" id="pc-camera" src="/media/opt/camera-360.webp" srcSet="/media/opt/camera-240.webp 240w, /media/opt/camera-360.webp 360w" sizes="(max-width: 640px) 82px, 180px" alt="" aria-hidden />
      <img className="pc-cut pc-float d4" id="pc-ringbox" src="/media/opt/ringbox-320.webp" srcSet="/media/opt/ringbox-210.webp 210w, /media/opt/ringbox-320.webp 320w" sizes="(max-width: 640px) 70px, 160px" alt="" aria-hidden />

      <div className="pc-copy">
        {reviews}
        <h1 id="hero-h" className="pc-eyebrow"><span className="sr-only">Wedding invitation websites in Kerala: </span>The future of wedding invitations</h1>
        <p className="sr-only">{HEADLINE}</p>
        <DotHeadline />
        <p className="pc-lede">One link that invites, informs and counts your guests. Designed for the two of you, sent on WhatsApp.</p>
        <div className="pc-cta">
          <Button asChild size="lg" variant="clay" className="h-auto min-h-10 rounded-full py-2.5 whitespace-normal">
            <a href={`${builder}/?from=site-hero`}>
              Get a free preview <ArrowRight />
            </a>
          </Button>
          <EnquireButton origin="hero" variant="link" className="pc-ghost h-auto p-0 whitespace-normal">
            Contact us to build your dream invite
          </EnquireButton>
        </div>
        <Ticks items={ticks} />
      </div>

      <div className="pc-env-wrap">
        <p className="pc-hint">Scroll to open</p>
        <div className="pc-env" aria-hidden>
          <div className="pc-env-back" />
          <div className="pc-letter">
            <span className="s">Tap. Open. Celebrate.</span>
          </div>
          <div className="pc-env-front" />
          <div className="pc-flap" />
          <div className="pc-seal"><img src="/media/opt/seal-300.webp" srcSet="/media/opt/seal-160.webp 160w, /media/opt/seal-300.webp 300w" sizes="(max-width: 640px) 80px, 110px" alt="" width={300} height={300} /></div>
        </div>
      </div>
      <div className="pc-dawn" aria-hidden />
    </section>
  );
}

/* ---------- where it started ---------- */

export function PaperOrigin({ studio, founder }: { studio: string; founder?: React.ReactNode }) {
  return (
    <section id="origin" aria-labelledby="origin-h" className="pc-section pc-origin">
      <div className="pc-wrap pc-story-grid">
        <div className="pc-collage">
          <div className="pc-cut pc-photo" id="pc-s-photo">
            <img src="/media/opt/sc-altar-800.webp" srcSet="/media/opt/sc-altar-440.webp 440w, /media/opt/sc-altar-800.webp 800w" sizes="(max-width: 640px) 62vw, 340px" loading="lazy" decoding="async" alt="Watercolour church aisle from a Kerala wedding invitation website" />
          </div>
          <img className="pc-cut" id="pc-s-bouquet" src="/media/opt/bouquet-330.webp" loading="lazy" decoding="async" alt="" aria-hidden />
          <figure className="pc-cut pc-polaroid" id="pc-s-pol">
            <span className="pc-tape" aria-hidden />
            <img src="/media/opt/ph-poster-560.webp" srcSet="/media/opt/ph-poster-360.webp 360w, /media/opt/ph-poster-560.webp 560w" sizes="(max-width: 640px) 44vw, 250px" loading="lazy" decoding="async" alt="Couple dancing at their Kerala wedding reception" style={{ objectPosition: "50% 70%" }} />
            <figcaption>the first dance</figcaption>
          </figure>
          <img className="pc-cut" id="pc-s-player" src="/media/opt/player-720.webp" srcSet="/media/opt/player-420.webp 420w, /media/opt/player-720.webp 720w" sizes="(max-width: 640px) 58vw, 320px" loading="lazy" decoding="async" alt="" aria-hidden />
        </div>
        <div className="pc-story">
          <p className="pc-eyebrow">Where it started</p>
          <h2 id="origin-h">
            We made the first one for <em>our sister&apos;s wedding.</em>
          </h2>
          <p>
            Four functions across two towns, a bride&apos;s side and a groom&apos;s side, and guests invited to different days. A printed card couldn&apos;t hold all of that, and a PDF on WhatsApp felt like a circular.
          </p>
          <p>
            So we built one invitation with their story, their song, every venue and a way to reply. Each family sent links that showed only the functions their guests were invited to. Guests kept opening it right up to the wedding day. That invitation became {studio}
          </p>
          <div className="pc-note">
            <dl>
              <dt>Functions</dt><dd>4</dd>
              <dt>Families</dt><dd>2</dd>
              <dt>Guest links</dt><dd>8</dd>
              <dt>RSVP list</dt><dd>1</dd>
            </dl>
          </div>
          {founder}
        </div>
      </div>
    </section>
  );
}

/* ---------- live samples ---------- */

const STAR = "M0 -10 L2.4 -2.4 L10 0 L2.4 2.4 L0 10 L-2.4 2.4 L-10 0 L-2.4 -2.4Z";



type MotifKind = "bell" | "bow" | "lantern" | "palace";
const MORE: { names: string; url: string; line: string; sub: string; motif: MotifKind; bg: string; bg2: string; ink: string }[] = [
  { names: "Tara & Advait", url: "/i/tara-advait", line: "Ring the bell to enter", sub: "Temple bells in the hills · Rishikesh", motif: "bell", bg: "#1B0B24", bg2: "#3A1A4A", ink: "#E3C47E" },
  { names: "Tara & Kabir", url: "/i/tara-kabir", line: "Untie the bow", sub: "Playful and understated · Goa", motif: "bow", bg: "#D6CDBA", bg2: "#ECE6D8", ink: "#7A1E2A" },
  { names: "Joel & Anna", url: "/i/joel-anna", line: "Light the lantern", sub: "Lantern by the sea · moonlit", motif: "lantern", bg: "#0E0C2E", bg2: "#24215A", ink: "#F2C46D" },
  { names: "Veer & Naina", url: "/i/veer-naina", line: "Take the drive", sub: "A palace at dusk · cinematic scroll", motif: "palace", bg: "#162252", bg2: "#2E4290", ink: "#E9C98A" },
];

/* Recent invitations, shown as a picture of their opening screen (public/media/opt/work-<key>-480/800.webp). */
const SHOTS: Record<"jc" | "dolly" | "amala" | "meera", { names: string; url: string; sub: string; alt: string }> = {
  jc: { names: "Jithin & Christina", url: "/i/jithin-christina", sub: "Bougainvillea arch · scratch to reveal the date", alt: "Jithin and Christina's wedding invitation website on a phone: their names under a bougainvillea arch" },
  dolly: { names: "Dolly & Kapil", url: "/i/dolly-kapil", sub: "A thread to forever · two days of celebrations", alt: "Dolly and Kapil's wedding invitation website: a gold D&K wax seal on wine red, tap the seal to open" },
  amala: { names: "Amala & Lino", url: "/i/amala-lino", sub: "Engagement · open the envelope", alt: "Amala and Lino's engagement invitation website: a powder-blue envelope sealed in gold" },
  meera: { names: "Meera & Aarav", url: "/i/meera-aarav", sub: "A lakeside forever · follow the swans", alt: "Meera and Aarav's wedding invitation website: two swans on a lake in Udaipur, painted in watercolour" },
};

function ShotCard({ id }: { id: keyof typeof SHOTS }) {
  const c = SHOTS[id];
  return (
    <a className="pc-card" href={c.url} target="_blank" rel="noopener">
      <div className="art">
        <img src={`/media/opt/work-${id}-800.webp`} srcSet={`/media/opt/work-${id}-480.webp 480w, /media/opt/work-${id}-800.webp 800w`} sizes="(max-width: 640px) 82vw, 400px" width={800} height={600} loading="lazy" decoding="async" alt={c.alt} />
      </div>
      <div className="meta">
        <div>
          <h3>{c.names}</h3>
          <p className="sub">{c.sub}</p>
        </div>
        <span className="go">Open invite</span>
      </div>
    </a>
  );
}

function Motif({ kind, ink }: { kind: MotifKind; ink: string }) {
  const line = { fill: "none", stroke: ink, strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (kind === "bell")
    return (
      <g>
        <path d="M200 120 V150" {...line} />
        <path d="M200 150 C228 150 240 174 240 204 C240 226 246 238 258 248 H142 C154 238 160 226 160 204 C160 174 172 150 200 150Z" {...line} fill={ink} fillOpacity=".12" />
        <circle cx="200" cy="260" r="7" fill={ink} />
        {[[110, 120], [300, 110], [90, 230], [318, 236]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2" fill={ink} opacity=".6" />)}
      </g>
    );
  if (kind === "bow")
    return (
      <g>
        <path d="M200 206 C172 172 128 172 134 202 C140 230 178 222 200 206Z" {...line} fill={ink} fillOpacity=".1" />
        <path d="M200 206 C228 172 272 172 266 202 C260 230 222 222 200 206Z" {...line} fill={ink} fillOpacity=".1" />
        <path d="M194 212 L172 266 M206 212 L228 266" {...line} />
        <circle cx="200" cy="207" r="8" fill={ink} />
      </g>
    );
  if (kind === "lantern")
    return (
      <g>
        <circle cx="200" cy="200" r="60" fill="url(#pc-lglow)" />
        <defs>
          <radialGradient id="pc-lglow"><stop offset="0" stopColor={ink} stopOpacity=".45" /><stop offset="1" stopColor={ink} stopOpacity="0" /></radialGradient>
        </defs>
        <path d="M184 150 Q200 128 216 150" {...line} />
        <rect x="176" y="156" width="48" height="10" rx="3" fill={ink} />
        <rect x="180" y="166" width="40" height="58" rx="10" {...line} fill={ink} fillOpacity=".18" />
        <path d="M200 182 C194 192 196 200 200 204 C204 200 206 192 200 182Z" fill={ink} />
        <rect x="176" y="224" width="48" height="8" rx="3" fill={ink} />
        <circle cx="322" cy="150" r="14" fill={ink} opacity=".85" />
        <path d="M60 270 Q90 262 120 270 T180 270 T240 270 T300 270 T360 270" {...line} strokeWidth="1.6" opacity=".6" />
      </g>
    );
  return (
    <g>
      <path d="M120 262 V226 H280 V262" {...line} fill={ink} fillOpacity=".12" />
      <path d="M170 226 Q170 176 200 164 Q230 176 230 226" {...line} fill={ink} fillOpacity=".16" />
      <path d="M200 164 V146" {...line} />
      <path d="M128 226 Q128 204 142 198 Q156 204 156 226 M244 226 Q244 204 258 198 Q272 204 272 226" {...line} />
      <path d="M108 262 V196 M292 262 V196" {...line} />
      <circle cx="108" cy="192" r="4" fill={ink} /><circle cx="292" cy="192" r="4" fill={ink} />
      <path d="M188 262 V240 Q200 230 212 240 V262" {...line} />
      {[[80, 110], [320, 100], [150, 90], [260, 80]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2" fill={ink} opacity=".6" />)}
    </g>
  );
}

export function PaperSamples() {
  return (
    <section id="samples" aria-labelledby="samples-h" className="pc-section pc-samples">
      <div className="pc-wrap">
        <div className="pc-head">
          <p className="pc-eyebrow">Our work</p>
          <h2 id="samples-h">
            No two invitations <em>look the same.</em>
          </h2>
          <p>Every invitation is designed around the couple: their story, their colours, their functions. These are live. Open them on your phone.</p>
        </div>
        <div className="pc-cards many" id="pc-cards">
          <a className="pc-card" id="pc-card1" href="/i/keerthy-rosheel" target="_blank" rel="noopener">
            <div className="art">
              <img src="/media/opt/sc-church-800.webp" srcSet="/media/opt/sc-church-480.webp 480w, /media/opt/sc-church-560.webp 560w, /media/opt/sc-church-800.webp 800w" sizes="(max-width: 640px) 70vw, 420px" loading="lazy" decoding="async" alt="Kerala Christian wedding invitation website with a watercolour church cover" style={{ objectPosition: "50% 40%" }} />
            </div>
            <div className="meta">
              <div>
                <h3>Keerthy &amp; Rosheel</h3>
                <p className="sub">The Signature · story in chapters</p>
              </div>
              <span className="go">Open invite</span>
            </div>
          </a>
          <ShotCard id="jc" />
          <ShotCard id="dolly" />
          <a className="pc-card" id="pc-card2" href="/i/nila-aaron" target="_blank" rel="noopener">
            <div className="art pc-night">
              <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden>
                <g fill="#F4E9C9">
                  {[[52, 44, 0.7], [330, 38, 0.9], [370, 120, 0.5], [24, 150, 0.5], [110, 112, 0.4]].map(([x, y, s], i) => (
                    <path key={i} d={STAR} transform={`translate(${x} ${y}) scale(${s})`} />
                  ))}
                </g>
                <circle cx="300" cy="205" r="44" fill="#F1DFA6" stroke="#2A365C" strokeWidth="3" />
                <path d="M0 300 L0 252 C80 236 150 240 200 250 C260 238 330 232 400 246 L400 300Z" fill="#1C2A52" />
                <g stroke="#0A1128" strokeWidth="4" strokeLinecap="round" fill="none">
                  <path d="M70 252 L120 160 M170 252 L120 160 M120 160 L120 132" />
                  <path d="M58 196 Q120 236 184 196" strokeWidth="2" />
                </g>
                <path d="M0 300 L0 270 C120 258 260 262 400 272 L400 300Z" fill="#26386A" />
              </svg>
              <div className="lbl">
                <b>Nila &amp; Aaron</b>
                <span>Stay up with us</span>
              </div>
            </div>
            <div className="meta">
              <div>
                <h3>Nila &amp; Aaron</h3>
                <p className="sub">The Signature · New Year&apos;s Eve</p>
              </div>
              <span className="go">Open invite</span>
            </div>
          </a>
          <a className="pc-card" id="pc-card3" href="/i/malavika-hari" target="_blank" rel="noopener">
            <div className="art pc-lotus-art">
              <img src="/media/opt/lotus-380.webp" srcSet="/media/opt/lotus-200.webp 200w, /media/opt/lotus-380.webp 380w" sizes="(max-width: 640px) 132px, 180px" loading="lazy" decoding="async" alt="" aria-hidden />
              <div className="lbl"><b>Malavika &amp; Hari</b><span>Some things open slowly</span></div>
            </div>
            <div className="meta">
              <div>
                <h3>Malavika &amp; Hari</h3>
                <p className="sub">The Signature · Thamara</p>
              </div>
              <span className="go">Open invite</span>
            </div>
          </a>
          <ShotCard id="amala" />
          <ShotCard id="meera" />
          <a className="pc-card" id="pc-card4" href="/i/ishani-rudra" target="_blank" rel="noopener">
            <div className="art pc-temple-art">
              <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden>
                <path d="M110 300 V170 Q110 92 200 70 Q290 92 290 170 V300" fill="none" stroke="#D9B26A" strokeWidth="3" />
                <path d="M128 300 V176 Q128 108 200 90 Q272 108 272 176 V300" fill="none" stroke="#D9B26A" strokeWidth="1.2" opacity=".6" />
                <path d="M200 52 l8 14 h-16z" fill="#D9B26A" />
                {[[70, 60], [330, 60], [60, 210], [340, 210]].map(([x, y], i) => (
                  <circle key={i} cx={x} cy={y} r="2.2" fill="#D9B26A" opacity=".7" />
                ))}
              </svg>
              <div className="lbl"><b>Ishani &amp; Rudra</b><span>You are invited</span></div>
            </div>
            <div className="meta">
              <div>
                <h3>Ishani &amp; Rudra</h3>
                <p className="sub">The Signature · temple in the mountains</p>
              </div>
              <span className="go">Open invite</span>
            </div>
          </a>
          <a className="pc-card" id="pc-card5" href="/i/ross-rachel" target="_blank" rel="noopener">
            <div className="art pc-bloom-art">
              <img src="/media/opt/tulips-322.webp" srcSet="/media/opt/tulips-200.webp 200w, /media/opt/tulips-322.webp 322w" sizes="(max-width: 640px) 106px, 186px" loading="lazy" decoding="async" alt="" aria-hidden />
              <div className="lbl"><b>Ross &amp; Rachel</b><span>You are invited</span></div>
            </div>
            <div className="meta">
              <div>
                <h3>Ross &amp; Rachel</h3>
                <p className="sub">The Studio · peonies and roses</p>
              </div>
              <span className="go">Open invite</span>
            </div>
          </a>
          {MORE.map((c) => (
            <a key={c.url} className="pc-card" href={c.url} target="_blank" rel="noopener">
              <div className="art pc-motif-art" style={{ background: `radial-gradient(ellipse at 50% 62%, ${c.bg2}, ${c.bg} 72%)`, color: c.ink }}>
                <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden>
                  <Motif kind={c.motif} ink={c.ink} />
                </svg>
                <div className="lbl"><b>{c.names}</b><span>{c.line}</span></div>
              </div>
              <div className="meta">
                <div>
                  <h3>{c.names}</h3>
                  <p className="sub">{c.sub}</p>
                </div>
                <span className="go">Open invite</span>
              </div>
            </a>
          ))}
        </div>
        <p className="pc-swipe" aria-hidden>Swipe to see all {5 + Object.keys(SHOTS).length + MORE.length} →</p>
      </div>
    </section>
  );
}
