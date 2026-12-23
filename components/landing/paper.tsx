"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { Ticks } from "@/components/landing/occasions";
import { PreviewButton } from "@/components/landing/enquiry";
import { WhatsAppButton } from "@/components/landing/cta";
import { afterLoadOrScroll } from "@/components/landing/motion-gate";

/** a 1×1 transparent image: what phones get instead of decorations they don't show */
const NO_IMAGE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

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

/* ---------- hero: the headline is pressed into the stage, and the wax seal lands as its full stop ---------- */

const WORD = [..."unforgettable"];
// the gold flecks that fly out from under the seal: angle, distance and size (both in the word's own em), and a small delay
const FLECKS = Array.from({ length: 22 }, (_, i) => ({
  a: Math.round(i * (360 / 22) + ((i * 37) % 13) - 6),
  d: (0.8 + ((i * 53) % 100) / 85).toFixed(2),
  s: (0.036 + ((i * 29) % 10) / 190).toFixed(3),
  t: ((i * 17) % 8) * 12,
}));

function Seal() {
  const [again, setAgain] = useState(0);
  return (
    // a tap stamps it again
    <span key={again} className={`pc-stop${again ? " again" : ""}`} aria-hidden onClick={() => setAgain((n) => n + 1)}>
      <span className="pc-ring" />
      <span className="pc-ring b" />
      {FLECKS.map((f, i) => (
        <i key={i} style={{ "--a": `${f.a}deg`, "--d": `${f.d}em`, "--s": `${f.s}em`, "--t": `${f.t}ms` } as React.CSSProperties} />
      ))}
      <img src="/media/opt/seal-300.webp" srcSet="/media/opt/seal-160.webp 160w, /media/opt/seal-300.webp 300w" sizes="(max-width: 640px) 48px, 100px" alt="" width={300} height={300} fetchPriority="high" />
    </span>
  );
}

export function PaperHero({ chat, ticks, reviews }: { chat: string; ticks: string[]; reviews?: React.ReactNode }) {
  const stage = useRef<HTMLElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let ctx: { revert: () => void } | undefined;
    let cancelled = false;
    let stopPointer = () => {};
    // the scroll animations load after the page has (or on the first scroll), so they don't delay the first paint
    const stopWaiting = afterLoadOrScroll(() => void (async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      if (cancelled || !stage.current) return;
      gsap.registerPlugin(ScrollTrigger);
      ctx = gsap.context(() => {
        const phone = window.innerWidth <= 640;
        // Scrolling away: the nearer a thing is, the faster it leaves. The words are furthest back, so they lag behind.
        const leave = (sel: string, vars: gsap.TweenVars) =>
          gsap.to(sel, { ...vars, ease: "none", scrollTrigger: { trigger: stage.current, start: "top 64px", end: "bottom top", scrub: 0.5 } });
        if (!phone) leave(".pc-copy", { y: 120, opacity: 0.55 });
        leave(".pc-lights.l", { y: -40, rotation: -6 });
        leave(".pc-lights.r", { y: -40, rotation: 6 });
        leave("#pc-couple", { y: phone ? -30 : -110, rotation: phone ? 0 : -5 });
        leave("#pc-lotus", { y: -210, rotation: 16 });
        leave("#pc-camera", { y: phone ? -55 : -170, rotation: -14 });
        leave("#pc-ringbox", { y: phone ? -80 : -250, rotation: 12 });
        // With a mouse, the cut-outs shift a little against each other as it moves.
        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          const el = stage.current!;
          const depth: [string, number][] = [["#pc-couple", 16], ["#pc-lotus", -30], ["#pc-camera", 26], ["#pc-ringbox", -40], [".pc-lights.l", 6], [".pc-lights.r", -6]];
          const to = depth.map(([sel, k]) => [gsap.quickTo(sel, "x", { duration: 0.9, ease: "power3.out" }), k] as const);
          const move = (e: PointerEvent) => {
            const nx = e.clientX / window.innerWidth - 0.5;
            for (const [fn, k] of to) fn(nx * k * 2);
          };
          el.addEventListener("pointermove", move, { passive: true });
          stopPointer = () => el.removeEventListener("pointermove", move);
        }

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
      stopPointer();
      ctx?.revert();
    };
  }, []);

  return (
    <section id="top" ref={stage} aria-labelledby="hero-h" className="pc-stage" data-motion="off">
      <div className="pc-velvet" aria-hidden />
      <div className="pc-flash" aria-hidden />

      <FairyLights className="pc-cut pc-lights l" />
      <FairyLights className="pc-cut pc-lights r" />
      <img className="pc-cut pc-float" id="pc-couple" src="/media/opt/couple-460.webp" alt="" aria-hidden />
      {/* hidden on phones, so phones don't download it */}
      <picture>
        <source media="(max-width: 640px)" srcSet={NO_IMAGE} />
        <img className="pc-cut pc-float d2" id="pc-lotus" src="/media/opt/lotus-380.webp" srcSet="/media/opt/lotus-200.webp 200w, /media/opt/lotus-380.webp 380w" sizes="200px" alt="" aria-hidden />
      </picture>
      <img className="pc-cut pc-float d3" id="pc-camera" src="/media/opt/camera-cut-360.webp" srcSet="/media/opt/camera-cut-240.webp 240w, /media/opt/camera-cut-360.webp 360w" sizes="(max-width: 640px) 90px, 190px" alt="" aria-hidden />
      <img className="pc-cut pc-float d4" id="pc-ringbox" src="/media/opt/ringbox-320.webp" srcSet="/media/opt/ringbox-210.webp 210w, /media/opt/ringbox-320.webp 320w" sizes="(max-width: 640px) 76px, 170px" alt="" aria-hidden />

      <div className="pc-copy">
        {reviews}
        <h1 id="hero-h" className="pc-h1">
          <span className="sr-only">Wedding invitation websites in Kerala: </span>
          Make your first <span className="pc-h1-i">impression </span>
          <span className="pc-word">
            <span className="sr-only">unforgettable.</span>
            <span className="pc-press" aria-hidden>
              {WORD.map((c, i) => (
                <span key={i} style={{ "--i": i } as React.CSSProperties}>{c}</span>
              ))}
            </span>
            <Seal />
          </span>
        </h1>
        <p className="pc-lede">
          <span className="sm:block">A wedding invitation website, designed for the two of you. </span>
          <span className="sm:block">One link invites, informs and counts your guests, sent on WhatsApp.</span>
        </p>
        <div className="pc-cta">
          <PreviewButton origin="site-hero" size="lg" variant="clay" className="min-h-11 rounded-full" />
          <WhatsAppButton href={chat} origin="hero" variant="link" className="pc-ghost min-h-11 p-0" />
        </div>
        <Ticks items={ticks} />
      </div>
    </section>
  );
}

/* ---------- where it started ---------- */

export function PaperOrigin({ studio, founder, team }: { studio: string; founder?: React.ReactNode; team?: React.ReactNode }) {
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
      {team ? <div className="pc-wrap">{team}</div> : null}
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
