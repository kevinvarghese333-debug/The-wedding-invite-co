"use client";
/* eslint-disable @next/next/no-img-element */
import { CleanFrame } from "@/components/clean-frame";
import * as React from "react";
import { ArrowUpRight, Heart, Maximize2, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { track } from "@/lib/track";
import type { WorkCard } from "@/lib/works";

/* The wall of invitations on /work. Each card is a still that fades through a few moments of the invitation while it's on
   screen. Tapping it plays the real one: in place on a computer, full screen on a phone (a page inside a page traps the
   finger there). Only one plays at a time, so there's never more than one song. Liking one, or spending a little time with
   it, asks if they'd like to try building it for free, and "yes" opens the same design in the builder. */

const ASK_AFTER = 20_000; // playing for this long counts as liking it
const isPhone = () => window.matchMedia("(max-width: 899px), (pointer: coarse)").matches;

const TEXT_LINK = "inline-flex min-h-11 items-center gap-1 text-[15px] font-medium text-[#6b1420] underline decoration-[#6b1420]/35 underline-offset-4 hover:decoration-[#6b1420]";

type Ask = { w: WorkCard; liked: boolean };

export function Gallery({ works, chat }: { works: WorkCard[]; chat: string }) {
  const [live, setLive] = React.useState<string | null>(null); // playing in its card
  const [full, setFull] = React.useState<WorkCard | null>(null); // playing full screen
  const [ask, setAsk] = React.useState<Ask | null>(null);
  const [liked, setLiked] = React.useState<string[]>([]);
  const asked = React.useRef(new Set<string>());
  const noes = React.useRef(0);

  React.useEffect(() => {
    try {
      setLiked(JSON.parse(localStorage.getItem("twic_liked") || "[]"));
    } catch {}
    // /work#tara-kabir opens that one.
    const w = works.find((x) => x.slug === decodeURIComponent(location.hash.slice(1)));
    if (w && isPhone()) setFull(w);
    else if (w) setLive(w.slug);
  }, [works]);

  // Back closes the full-screen one instead of leaving the page.
  React.useEffect(() => {
    if (!full) return;
    history.pushState({ work: full.slug }, "", `#${full.slug}`);
    const onPop = () => setFull(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && history.back();
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = overflow;
    };
  }, [full]);

  // Asks by itself once per invitation, and stops after two "not now"s.
  const maybeAsk = React.useCallback((w: WorkCard) => {
    if (asked.current.has(w.slug) || noes.current >= 2) return;
    asked.current.add(w.slug);
    setAsk({ w, liked: false });
  }, []);

  const playing = full ?? works.find((w) => w.slug === live) ?? null;
  React.useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => maybeAsk(playing), ASK_AFTER);
    return () => clearTimeout(t);
  }, [playing, maybeAsk]);

  const open = (w: WorkCard) => {
    track("ViewContent", { content_name: w.names });
    if (isPhone()) return setFull(w);
    setLive(w.slug);
    history.replaceState(null, "", `#${w.slug}`);
  };
  const close = () => {
    const w = full;
    history.back();
    if (w) setTimeout(() => maybeAsk(w), 350);
  };
  const like = (w: WorkCard) => {
    const on = liked.includes(w.slug);
    const next = on ? liked.filter((s) => s !== w.slug) : [...liked, w.slug];
    setLiked(next);
    try {
      localStorage.setItem("twic_liked", JSON.stringify(next));
    } catch {}
    if (on) return;
    asked.current.add(w.slug);
    setAsk({ w, liked: true });
  };

  return (
    <>
      <ul className="grid grid-flow-row-dense gap-x-[min(9.5vw,96px)] gap-y-12 sm:grid-cols-2 sm:gap-y-16">
        {works.map((w, i) => (
          <li key={w.slug} id={w.slug} className={cn("scroll-mt-8", w.wide && "sm:col-span-2")}>
            <div className={cn("relative overflow-hidden rounded-[6px] bg-[#f4f2ef]", w.wide ? "aspect-[390/760] sm:aspect-[16/10]" : "aspect-[390/760]")}>
              {live === w.slug ? (
                <>
                  <CleanFrame src={w.src} title={`${w.names}: their wedding invitation`} className="size-full border-0" allow="autoplay; fullscreen" />
                  <button type="button" onClick={() => { setLive(null); setFull(w); }} className="absolute right-3 bottom-3 grid size-10 cursor-pointer place-items-center rounded-full bg-white text-[#201a17] shadow-[0_4px_14px_rgba(0,0,0,0.22)] hover:bg-[#f4f2ef]" aria-label={`Open ${w.names} full screen`} title="Full screen">
                    <Maximize2 className="size-[17px]" />
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => open(w)} className="group block size-full cursor-pointer text-left" aria-label={`Open ${w.names}'s invitation`}>
                  <Stills w={w} eager={i < 3} />
                  <span className="pointer-events-none absolute inset-0 grid place-items-center bg-[#201a17]/0 transition-colors duration-300 group-hover:bg-[#201a17]/20 group-focus-visible:bg-[#201a17]/20" aria-hidden>
                    <span className="scale-95 rounded-full bg-white px-6 py-3 text-[15px] font-medium text-[#201a17] opacity-0 shadow-[0_4px_14px_rgba(0,0,0,0.2)] transition duration-300 ease-out group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100">Open it</span>
                  </span>
                </button>
              )}
            </div>
            <div className="mt-4 flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-[17px] leading-snug font-semibold">{w.names}</h2>
                {w.note ? <p className="mt-0.5 text-[15px] leading-snug text-[#6f6763]">{w.note}</p> : null}
                <div className="mt-1 flex flex-wrap gap-x-5">
                  <button type="button" onClick={() => open(w)} className={cn(TEXT_LINK, "cursor-pointer")} aria-label={`Open ${w.names}'s invitation`}>
                    Open it
                  </button>
                  <TryLink w={w} chat={chat} className={TEXT_LINK}>
                    {w.tryUrl ? "Try building it for free" : "Ask for one like this"}
                  </TryLink>
                </div>
              </div>
              <LikeButton on={liked.includes(w.slug)} onClick={() => like(w)} name={w.names} />
            </div>
          </li>
        ))}
      </ul>

      {full ? (
        <div role="dialog" aria-modal="true" aria-label={`${full.names}'s invitation`} className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-white">
          <CleanFrame src={full.src} title={`${full.names}: their wedding invitation`} className="w-full flex-1 border-0" allow="autoplay; fullscreen" />
          <div className="flex items-center gap-2 border-t border-[#e9e5e1] bg-white px-3 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] sm:px-5">
            <button type="button" autoFocus onClick={close} className="grid size-11 flex-none cursor-pointer place-items-center rounded-full hover:bg-[#f4f2ef]" aria-label="Back to all invitations">
              <X className="size-5" />
            </button>
            <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">{full.names}</p>
            <LikeButton on={liked.includes(full.slug)} onClick={() => like(full)} name={full.names} />
            <TryLink w={full} chat={chat} className="inline-flex h-11 flex-none items-center rounded-full bg-[#6b1420] px-4 text-[14px] font-medium whitespace-nowrap text-white hover:bg-[#55101a] sm:px-6 sm:text-[15px]">
              {full.tryUrl ? "Try it for free" : "Ask for one"}
            </TryLink>
          </div>
        </div>
      ) : null}

      <Dialog open={!!ask} onOpenChange={(o) => { if (!o) { noes.current++; setAsk(null); } }}>
        {ask ? (
          <DialogContent className="gap-0 overflow-hidden border-0 bg-white p-0 text-[#201a17] max-sm:top-auto max-sm:bottom-3 max-sm:translate-y-0 sm:max-w-[560px]">
            <div className="grid grid-cols-[112px_1fr] sm:grid-cols-[190px_1fr]">
              <img src={ask.w.poster} alt="" className="h-full min-h-[236px] w-full object-cover object-top sm:min-h-[330px]" />
              <div className="flex flex-col justify-center px-5 py-6 sm:px-8">
                <DialogTitle className="pr-7 text-[22px] leading-[1.15] font-semibold tracking-[-0.015em] text-balance sm:text-[27px]">
                  {ask.liked ? `You like ${ask.w.names}.` : `Enjoying ${ask.w.names}?`}
                </DialogTitle>
                <DialogDescription className="mt-2.5 text-[15px] leading-relaxed text-[#6f6763]">
                  {ask.w.tryUrl ? "Want to try building it for free, with your own names, photos and dates? You only pay if you decide to send it." : "This one was drawn from scratch. Tell us about your wedding and we'll make one for you."}
                </DialogDescription>
                <div className="mt-5 grid gap-2">
                  <TryLink w={ask.w} chat={chat} className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#6b1420] px-5 text-center text-[15px] font-medium text-white hover:bg-[#55101a]">
                    {ask.w.tryUrl ? "Yes, try it for free" : "Message us on WhatsApp"}
                  </TryLink>
                  <button type="button" onClick={() => { noes.current++; setAsk(null); }} className="min-h-11 cursor-pointer rounded-full text-[15px] text-[#6f6763] hover:text-[#201a17]">
                    Keep looking
                  </button>
                </div>
              </div>
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </>
  );
}

/** Opens the same design in the builder, or WhatsApp for the few that aren't in it. */
function TryLink({ w, chat, className, children }: { w: WorkCard; chat: string; className: string; children: React.ReactNode }) {
  if (w.tryUrl)
    return (
      <a href={`${w.tryUrl}?ref=work`} onClick={() => track("ViewContent", { content_name: `Try ${w.designName}`, source: "work" })} className={className}>
        {children}
      </a>
    );
  return (
    <a href={`${chat}${encodeURIComponent(`Hi! I saw ${w.names}'s invitation on your website and I'd love one like it.`)}`} target="_blank" rel="noopener" className={className}>
      {children} <ArrowUpRight className="ml-1 size-4" aria-hidden />
    </a>
  );
}

function LikeButton({ on, onClick, name }: { on: boolean; onClick: () => void; name: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} aria-label={on ? `You like ${name}. Tap to undo` : `I like ${name}`} title={on ? "You like this one" : "I like this one"} className="grid size-11 flex-none cursor-pointer place-items-center rounded-full hover:bg-[#f4f2ef]">
      <Heart className={cn("size-[22px] transition-transform duration-300 ease-out", on ? "scale-110 fill-[#c2273d] text-[#c2273d]" : "text-[#201a17]")} aria-hidden />
    </button>
  );
}

/** The invitation's opening, fading through two more moments of it while the card is on screen. */
export function Stills({ w, eager }: { w: WorkCard; eager: boolean }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = React.useState(false);
  const [n, setN] = React.useState(0);
  const count = 1 + w.stills.length;
  React.useEffect(() => {
    if (count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        clearInterval(t);
        if (!e.isIntersecting) return;
        setSeen(true);
        t = setInterval(() => setN((x) => (x + 1) % count), 3200);
      },
      { threshold: 0.35 }
    );
    io.observe(ref.current!);
    return () => {
      clearInterval(t);
      io.disconnect();
    };
  }, [count]);
  const fit = "absolute inset-0 size-full object-cover object-top transition-opacity duration-[900ms] ease-in-out";
  return (
    <span ref={ref} className="absolute inset-0 block">
      <picture>
        {w.widePoster ? <source media="(min-width: 640px)" srcSet={w.widePoster} /> : null}
        <img src={w.poster} srcSet={w.posterSet} sizes="(min-width: 1080px) 452px, (min-width: 640px) 42vw, 92vw" alt="" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} className={fit} />
      </picture>
      {seen
        ? w.stills.map((s, i) => (
            <picture key={s}>
              {w.widePoster ? <source media="(min-width: 640px)" srcSet={s.replace(/-(\d)\.webp$/, "-wide-$1.webp")} /> : null}
              <img src={s} alt="" className={fit} style={{ opacity: n === i + 1 ? 1 : 0 }} />
            </picture>
          ))
        : null}
    </span>
  );
}
