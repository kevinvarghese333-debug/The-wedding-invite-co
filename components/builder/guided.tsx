"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowDownUp, Check, Copy, ImagePlus, Loader2, MapPin, Palette, X } from "lucide-react";
import "@/components/builder/guided.css";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useBase } from "@/components/builder/base";
import { ContactDialog, type EditorSite } from "@/components/builder/editor";
import { Area, Text, photoUrl, uploadPhoto } from "@/components/builder/fields";
import { LIMITS, type InviteData } from "@/lib/builder/types";
import { TEMPLATES, findTemplate, paletteFor, type Template } from "@/lib/builder/templates";
import { dayMonth, renderDocument, renderParts, type RenderOpts } from "@/lib/builder/render";
import { withWatermark } from "@/lib/builder/watermark";
import { trackSrc, type Track } from "@/lib/builder/music";
import {
  LINES,
  STEPS,
  STEP_LABEL,
  answered,
  askingOrder,
  daysBetween,
  hasFunction,
  isStep,
  mainEvent,
  restyle,
  setDate,
  setEvent,
  shift,
  suggestions,
  toggleFunction,
  type Mark,
  type Step,
} from "@/lib/builder/guide";
import { track, trackStep } from "@/lib/track";
import { cn } from "@/lib/utils";

/* Six small questions, one at a time, each answer landing on the couple's own invitation while they watch.
   Then it opens the way their guests will see it, and only then do we ask for money.
   Everything here is also in the full editor ("All settings"), which works on the same draft. */

type Site = { id: string; template: string; contact: EditorSite["contact"]; familyUrl: string };
type Upd = (fn: (d: InviteData) => InviteData) => void;
type Look = { sel: string; pop?: boolean; ink?: number };
type Wic = { swap?: (m: { css: string; html: string; fonts: string }) => void };

/* Added to the preview only: prompts for what's missing, and how an answer arrives. */
const PREVIEW_CSS = `<style>
body{padding-bottom:var(--gd-pad,0px)}
.ghost{opacity:.42}
.photo-spot{display:grid;place-items:center;border-style:dashed;font-family:var(--f-head);font-style:italic;font-size:1.15rem}
@media (prefers-reduced-motion:no-preference){
.gd-pop{animation:gdPop .55s cubic-bezier(.2,.8,.2,1)}
img.gd-pop{animation:gdPop .6s cubic-bezier(.2,.8,.2,1),gdDevelop 1.5s ease-out}
.gd-ink{animation:gdInk .45s ease-out}
}
@keyframes gdPop{from{opacity:0;translate:0 -.6em}}
@keyframes gdDevelop{from{filter:brightness(1.8) saturate(.1) blur(5px)}}
@keyframes gdInk{from{opacity:0}}
</style></head>`;

const today = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10); // India time
const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const at = (iso: string) => new Date(`${iso}T00:00:00Z`);
const shortDay = (iso: string) => `${DAY[at(iso).getUTCDay()].slice(0, 3)}, ${at(iso).getUTCDate()} ${MON[at(iso).getUTCMonth()]}`;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** "the haldi", but "Holy Mass" and names they typed keep their capitals. */
const spoken = (name: string) => (/^the /i.test(name) ? name.toLowerCase() : /\s/.test(name.trim()) ? `the ${name}` : `the ${name.toLowerCase()}`);
const quoted = (s: string) => s.replace(/["\\]/g, "\\$&");

export function Guided({ site, resume, initial, library, price, siteUrl, builderUrl }: { site: Site; resume: Step; initial: InviteData; library: Track[]; price: string; siteUrl: string; builderUrl: string }) {
  const base = useBase();
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get("step");
  const step: Step = isStep(q) ? q : resume;
  const [data, setData] = React.useState(initial);
  const [templateId, setTemplateId] = React.useState(site.template);
  const [contact, setContact] = React.useState(site.contact);
  const [asking, setAsking] = React.useState<"" | "save" | "family">("");
  const [family, setFamily] = React.useState(false);
  const [looks, setLooks] = React.useState(false);
  const [showing, setShowing] = React.useState(false);
  const [note, setNote] = React.useState("");
  const t = findTemplate(templateId) ?? TEMPLATES[0];
  const has = answered(data);
  const order = askingOrder(data);
  const n = Math.min(Math.max(0, Number(params.get("n")) || 0), Math.max(0, order.length - 1));
  const opts = React.useMemo<RenderOpts>(() => ({ mode: "editor", musicSrc: trackSrc(data.music.track, library), siteUrl, builderUrl, prompts: true }), [data.music.track, library, siteUrl, builderUrl]);

  /* ---------- saving ---------- */
  const latest = React.useRef({ t, data, opts });
  latest.current = { t, data, opts };
  const [save, setSave] = React.useState<"saved" | "dirty" | "saving" | "error">("saved");
  const dirty = React.useRef(false);
  const queue = React.useRef<Promise<void>>(Promise.resolve());
  const flush = React.useCallback(() => {
    // One save after another, so a slow earlier one can't land on top of a later one.
    queue.current = queue.current.then(async () => {
      if (!dirty.current) return;
      dirty.current = false;
      const { t, data } = latest.current;
      const body = JSON.stringify({ template: t.id, data });
      setSave("saving");
      try {
        const r = await fetch(`/api/build/sites/${site.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body, keepalive: body.length < 20_000 }); // browsers refuse to keep bigger ones going after the page closes
        if (!r.ok) throw new Error();
        setSave(dirty.current ? "dirty" : "saved");
      } catch {
        dirty.current = true;
        setSave("error");
      }
    });
    return queue.current;
  }, [site.id]);
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    dirty.current = true;
    setSave("dirty");
    const id = setTimeout(flush, 700);
    return () => clearTimeout(id);
  }, [data, templateId, flush]);
  React.useEffect(() => {
    const leave = () => void flush();
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    const back = () => void flush();
    window.addEventListener("pagehide", leave);
    window.addEventListener("beforeunload", warn);
    window.addEventListener("online", back);
    return () => {
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("online", back);
    };
  }, [flush]);
  const update = React.useCallback<Upd>((fn) => setData((d) => fn(d)), []);

  /** Tells our own counter how far they are. Never holds the couple up. */
  const tell = React.useCallback(
    (body: { at?: Step; mark?: Mark; answered?: boolean }) => void fetch(`/api/build/sites/${site.id}/step`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true }).catch(() => {}),
    [site.id]
  );
  React.useEffect(() => {
    if (!isStep(new URLSearchParams(location.search).get("step"))) window.history.replaceState(null, "", `?step=${resume}`);
    if (resume === "names" && !initial.one && !initial.two) trackStep("BuilderStarted", { design: site.template });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- the invitation beside the question ---------- */
  const root = React.useRef<HTMLDivElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const frame = React.useRef<HTMLIFrameElement>(null);
  const [srcDoc] = React.useState(() => withWatermark(renderDocument(t, data, opts)).replace("</head>", PREVIEW_CSS));
  const look = React.useRef<Look>({ sel: ".names" });
  const view = () => {
    const w = frame.current?.contentWindow as (Window & { __wic?: Wic }) | null | undefined;
    return w?.__wic?.swap && w.document.body ? w : null;
  };
  /** Brings what they're answering to the middle of the part of the phone they can see. */
  const glide = React.useCallback((smooth: boolean) => {
    const w = view();
    const el = w?.document.querySelector(look.current.sel);
    if (!w || !el || !frame.current || !panel.current) return;
    const f = frame.current.getBoundingClientRect();
    const p = panel.current.getBoundingClientRect();
    const covered = p.left < f.right && p.right > f.left ? Math.max(0, f.bottom - p.top) : 0;
    const cut = Math.max(0, (root.current?.querySelector(".gd-stage")?.getBoundingClientRect().top ?? f.top) - f.top);
    w.document.documentElement.style.setProperty("--gd-pad", `${Math.round(covered)}px`);
    const seen = w.innerHeight - covered - cut;
    const r = el.getBoundingClientRect();
    const top = w.scrollY + r.top - cut - (r.height > seen - 20 ? 12 : (seen - r.height) / 2);
    w.scrollTo({ top: Math.max(0, top), behavior: smooth && !calm() ? "smooth" : "instant" });
  }, []);
  const paint = React.useCallback(
    (smooth = true) => {
      const w = view();
      if (!w) return;
      const { t, data, opts } = latest.current;
      const y = w.scrollY;
      w.__wic!.swap!(renderParts(t, data, opts));
      w.scrollTo({ top: y, behavior: "instant" });
      const { sel, pop, ink } = look.current;
      const el = w.document.querySelector(sel);
      if (el && pop) el.classList.add("gd-pop");
      if (el && ink != null) {
        // The letters just typed settle in like ink. Scripts that join letters (Malayalam, Hindi) are left whole.
        const s = el.textContent ?? "";
        if (s.length > ink && /^[\u0020-\u024f]*$/.test(s)) {
          const fresh = w.document.createElement("span");
          fresh.className = "gd-ink";
          fresh.style.display = "inline";
          fresh.textContent = s.slice(ink);
          el.replaceChildren(s.slice(0, ink), fresh);
        }
      }
      look.current = { sel: ink != null ? ".names" : sel };
      glide(smooth);
    },
    [glide]
  );
  const drawn = React.useRef(false);
  React.useEffect(() => {
    if (drawn.current) paint();
    drawn.current = true;
  }, [data, templateId, paint]);

  const event = order[n];
  const spot = step === "names" ? ".names" : step === "date" ? ".date-line" : step === "functions" ? "#sec-events .h2" : step === "places" ? `[data-e="${quoted(event?.id ?? "")}"]` : step === "photo" ? ".hero-photo" : step === "words" ? ".invite-text" : ".names";
  const shown = React.useRef("");
  const arrive = React.useCallback(() => {
    look.current = { sel: spot };
    const w = view();
    if (!w) return;
    if (step === "ready") {
      w.scrollTo({ top: 0, behavior: "instant" });
      w.postMessage({ type: "wic:replay" }, "*");
    } else if (shown.current === "ready") paint(false);
    shown.current = step;
    glide(true);
  }, [step, spot, glide, paint]);
  React.useEffect(() => {
    const id = requestAnimationFrame(arrive);
    return () => cancelAnimationFrame(id);
  }, [arrive]);

  /* ---------- fit the screen, and the part above the keyboard ---------- */
  React.useEffect(() => {
    const vv = window.visualViewport;
    let tall = 0;
    let wide = 0;
    const fit = () => {
      const el = root.current;
      if (!el) return;
      const h = Math.round(vv?.height ?? window.innerHeight);
      if (window.innerWidth !== wide) {
        wide = window.innerWidth;
        tall = 0;
      }
      tall = Math.max(tall, h);
      const on = document.activeElement;
      const typing = !!on && /^(INPUT|TEXTAREA)$/.test(on.tagName) && h < tall - 120;
      el.style.setProperty("--gd-h", `${h}px`);
      el.style.setProperty("--gd-top", `${Math.round(vv?.offsetTop ?? 0)}px`);
      // The invitation keeps its height while the keyboard is up, so it doesn't lay itself out again.
      el.style.setProperty("--gd-stage", `${tall - 54}px`);
      el.toggleAttribute("data-typing", typing);
      requestAnimationFrame(() => glide(false));
    };
    fit();
    vv?.addEventListener("resize", fit);
    vv?.addEventListener("scroll", fit);
    window.addEventListener("resize", fit);
    return () => {
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
      window.removeEventListener("resize", fit);
    };
  }, [glide]);

  /* ---------- moving between questions ---------- */
  const [back, setBack] = React.useState(false);
  const moved = React.useRef(false);
  const go = (to: Step, i = 0, isBack = false) => {
    setBack(isBack);
    moved.current = true;
    window.history.pushState(null, "", `?step=${to}${i ? `&n=${i}` : ""}`);
    tell({ at: to });
  };
  const jump = (to: Step) => to !== step && go(to, 0, STEPS.indexOf(to) < STEPS.indexOf(step));
  const say = React.useCallback((s: string) => setNote(s), []);
  React.useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(""), 2800);
    return () => clearTimeout(id);
  }, [note]);
  const heading = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => {
    if (!moved.current) return;
    // With a mouse, straight into the box; on a phone, don't throw the keyboard up unasked.
    const box = window.matchMedia("(hover: hover)").matches ? panel.current?.querySelector<HTMLInputElement>("[data-first]") : null;
    (box ?? heading.current)?.focus({ preventScroll: true });
  }, [step, n]);

  const more = step === "places" && n < order.length - 1;
  const here = step === "places" ? !!(event?.venue || event?.address || event?.time) : has[step];
  const next = (skipped = false) => {
    if (more) return go("places", n + 1);
    if (step === "ready") return;
    const done = !skipped && has[step];
    tell({ mark: step as Mark, answered: done });
    trackStep("StepDone", { step: STEP_LABEL[step], answered: done ? "yes" : "no" });
    if (done) {
      if (step === "names") say(`${data.one.trim()} & ${data.two.trim()}. It suits you.`);
      if (step === "functions") say(`${data.events.length} functions, one link.`);
      if (step === "places") say("Your guests get directions in one tap.");
      if (step === "photo") say("There you both are.");
    }
    go(STEPS[STEPS.indexOf(step) + 1]);
  };
  const prev = () => (step === "places" && n > 0 ? go("places", n - 1, true) : go(STEPS[STEPS.indexOf(step) - 1], 0, true));

  const leaveTo = async (href: string) => {
    await flush();
    router.push(href);
  };
  const settings = async () => {
    tell({ mark: "settings" });
    await flush();
    location.href = `${base}/edit/${site.id}?all=1`;
  };

  /* ---------- the questions ---------- */
  const set = (patch: Partial<InviteData>) => update((d) => ({ ...d, ...patch }));
  const i = STEPS.indexOf(step);
  let title = "";
  let sub = "";
  let body: React.ReactNode = null;

  if (step === "names") {
    title = "Who’s getting married?";
    sub = "Type, and watch your invitation. Six small questions, and you can skip or change any of them.";
    const name = (k: "one" | "two") => (v: string) => {
      let same = 0;
      while (same < v.length && v[same] === data[k][same]) same++;
      look.current = { sel: `[data-n="${k}"]`, ink: same };
      set({ [k]: v });
    };
    body = (
      <div className="gd-names relative grid gap-3">
        <Text label="Your name" value={data.one} onChange={name("one")} maxLength={40} autoComplete="given-name" autoCapitalize="words" enterKeyHint="next" className="[&_input]:heading [&_input]:h-14 [&_input]:bg-white [&_input]:text-2xl!" data-first="" />
        <Text label="Your partner’s name" value={data.two} onChange={name("two")} maxLength={40} autoComplete="off" autoCapitalize="words" enterKeyHint="done" className="[&_input]:heading [&_input]:h-14 [&_input]:bg-white [&_input]:text-2xl!" data-last="" />
        {data.one || data.two ? (
          <button
            type="button"
            className="gd-swap text-primary inline-flex min-h-11 cursor-pointer items-center gap-2 justify-self-start text-[15px] font-medium underline underline-offset-4"
            onClick={() => {
              look.current = { sel: ".names", pop: true };
              set({ one: data.two, two: data.one });
            }}
          >
            <ArrowDownUp className="size-4" aria-hidden /> Swap the order
          </button>
        ) : null}
      </div>
    );
  } else if (step === "date") {
    title = data.one.trim() ? `When’s the day, ${data.one.trim()}?` : "When’s the day?";
    body = (
      <>
        <Calendar
          value={data.date}
          onPick={(d) => {
            look.current = { sel: ".date-line", pop: true };
            update((x) => setDate(x, d));
            const left = daysBetween(today(), d);
            say(left === 0 ? "That’s today!" : `${DAY[at(d).getUTCDay()]}. ${left} ${left === 1 ? "day" : "days"} to go.`);
          }}
        />
        <button
          type="button"
          className="text-primary min-h-11 cursor-pointer justify-self-start text-base underline underline-offset-4"
          onClick={() => {
            if (data.date) update((x) => setDate(x, ""));
            next(true);
          }}
        >
          We haven’t fixed it yet
        </button>
      </>
    );
  } else if (step === "functions") {
    title = "What are you celebrating?";
    sub = "Tap the ones you’re having. One link covers them all.";
    body = <Functions t={t} data={data} update={update} onLook={(l) => (look.current = l)} say={say} />;
  } else if (step === "places" && event) {
    const main = event === mainEvent(data);
    title = main ? `Where should they come for ${spoken(event.name)}?` : `And ${spoken(event.name)}?`;
    sub = `${order.length > 1 ? `${n + 1} of ${order.length}. ` : ""}Leave anything blank and add it later.`;
    body = <Place key={event.id} data={data} event={event} main={main} before={order.slice(0, n).reverse().find((e) => e.venue)} update={update} />;
  } else if (step === "photo") {
    title = "Add a photo you love";
    sub = "One of the two of you. You can add more later.";
    body = <Photo siteId={site.id} value={data.cover} onChange={(cover) => ((look.current = { sel: ".hero-photo", pop: !!cover }), set({ cover }))} />;
  } else if (step === "words") {
    title = "Say something to your guests";
    sub = "Pick a line, or write your own.";
    const lines = [t.sample.invite, ...LINES];
    const own = lines.includes(data.invite) ? "" : data.invite;
    const line = (invite: string, pop = true) => ((look.current = { sel: ".invite-text", pop }), set({ invite }));
    body = (
      <>
        <div className="gd-lines grid gap-2" role="group" aria-label="Lines to choose from">
          {lines.map((l) => (
            <button key={l} type="button" className="gd-line" aria-pressed={data.invite === l} onClick={() => line(l)}>
              {l}
            </button>
          ))}
        </div>
        <Area label="Your own words" rows={2} maxLength={600} value={own} onChange={(v) => line(v || lines[0], false)} className="[&_textarea]:bg-white [&_textarea]:text-base" />
        <details className="group" open={!!(data.families.one || data.families.two) || undefined}>
          <summary className="text-primary min-h-11 cursor-pointer py-2 text-base underline underline-offset-4">Add your parents’ names</summary>
          <div className="grid gap-3 pt-2">
            {(["one", "two"] as const).map((k) => (
              <Text
                key={k}
                label={`Under ${data[k].trim() || (k === "one" ? "your name" : "your partner’s name")}`}
                value={data.families[k]}
                maxLength={200}
                placeholder={k === "one" ? "Daughter of Mary & Thomas Kurian, Kottayam" : "Son of Latha & Suresh Nair, Kochi"}
                onChange={(v) => ((look.current = { sel: v || data.families[k === "one" ? "two" : "one"] ? ".families" : ".invite-text" }), set({ families: { ...data.families, [k]: v } }))}
                className="[&_input]:h-12 [&_input]:bg-white [&_input]:text-base"
              />
            ))}
          </div>
        </details>
      </>
    );
  } else {
    const miss: [Step, string][] = [];
    if (!has.names) miss.push(["names", "your names"]);
    if (!has.date) miss.push(["date", "the date"]);
    if (!has.places) miss.push(["places", data.events.length > 1 ? "a place or two" : "the place"]);
    if (!has.photo) miss.push(["photo", "a photo"]);
    title = has.names ? `${data.one.trim()}, ${data.two.trim()}, it’s ready` : "It’s nearly ready";
    sub = `Open it the way your guests will${data.music.track ? ", music and all" : ""}.`;
    body = (
      <>
        <Button size="lg" className="h-14 text-lg" onClick={() => setShowing(true)}>
          Open our invitation
        </Button>
        {miss.length ? (
          <p className="text-muted-foreground text-[15px] leading-relaxed">
            You can still add{" "}
            {miss.map(([s, l], k) => (
              <React.Fragment key={s}>
                {k ? (k === miss.length - 1 ? " and " : ", ") : ""}
                <button type="button" className="text-primary cursor-pointer py-1 underline underline-offset-4" onClick={() => go(s, s === "places" ? Math.max(0, order.findIndex((e) => !e.venue)) : 0, true)}>
                  {l}
                </button>
              </React.Fragment>
            ))}
            .
          </p>
        ) : null}
        <p className="text-muted-foreground text-[15px] leading-relaxed">
          Want your love story, more photos or a different song?{" "}
          <button type="button" className="text-primary cursor-pointer py-1 underline underline-offset-4" onClick={settings}>
            Open all settings
          </button>
        </p>
      </>
    );
  }

  const pal = paletteFor(t, data.style);
  return (
    <div className="gd" ref={root} style={{ "--gd-bg": pal.soft } as React.CSSProperties}>
      <header className="gd-top flex h-[54px] flex-none items-center gap-3 border-b px-3 sm:gap-5 sm:px-5">
        <a href={`${base}/`} aria-label="The Wedding Invite Co., all designs" className="flex-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/seal.webp" alt="" width={34} height={34} />
        </a>
        <ol className="gd-prog" aria-label={`Question ${Math.min(i + 1, 6)} of 6`}>
          {STEPS.slice(0, 6).map((s, k) => (
            <li key={s}>
              <button type="button" onClick={() => jump(s)} aria-current={k === i ? "step" : undefined} aria-label={`${STEP_LABEL[s]}${has[s] ? ", answered" : ""}`}>
                <span>{STEP_LABEL[s]}</span>
                <i style={{ "--p": k < i ? 1 : k === i ? Math.max(0.12, s === "places" ? n / order.length : 0) : 0 } as React.CSSProperties} />
              </button>
            </li>
          ))}
        </ol>
        {save === "error" ? (
          <button type="button" className="text-destructive min-h-11 flex-none cursor-pointer text-sm font-semibold underline underline-offset-4" onClick={() => void flush()}>
            Not saved. Retry
          </button>
        ) : contact.email ? (
          <span className="text-muted-foreground flex-none text-sm">{save === "saved" ? "Saved" : "Saving"}</span>
        ) : (
          <button type="button" className="text-primary min-h-11 flex-none cursor-pointer px-1 text-sm font-semibold" onClick={() => setAsking("save")}>
            Save
          </button>
        )}
      </header>

      <div className="gd-body">
        <section className="gd-stage" aria-label="Your invitation">
          <div className="gd-phone">
            <iframe ref={frame} srcDoc={srcDoc} onLoad={() => (paint(false), arrive())} title="Your invitation as you make it" tabIndex={-1} />
            {step === "ready" ? <button type="button" className="gd-open" aria-label="Open our invitation" onClick={() => setShowing(true)} /> : null}
          </div>
          <div className="gd-tools absolute top-3 right-3 z-[3] lg:top-5 lg:right-5">
            <Button variant="outline" className="h-11 rounded-full" onClick={() => setLooks(true)}>
              <Palette /> Change design
            </Button>
          </div>
          <div role="status" className="contents">
            {note ? (
              <p key={note} className="gd-say">
                {note}
              </p>
            ) : null}
          </div>
        </section>

        <div className="gd-panel" ref={panel}>
          <form
            className="contents"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              // Enter in the first name goes to the second; anywhere else it moves on.
              const on = document.activeElement as HTMLElement | null;
              const last = step === "names" && on?.hasAttribute("data-first") ? panel.current?.querySelector<HTMLInputElement>("[data-last]") : null;
              if (last) last.focus();
              else next();
            }}
          >
            <div key={`${step}${n}`} data-back={back ? "" : undefined} className={cn("gd-q", moved.current && "gd-in")}>
              <div className="grid gap-2">
                <h1 ref={heading} tabIndex={-1} className="heading">
                  {title}
                </h1>
                {sub ? <p className="gd-sub text-muted-foreground text-base">{sub}</p> : null}
              </div>
              {body}
            </div>
            <div className="gd-nav">
              {i > 0 ? (
                <Button type="button" variant="outline" size="lg" onClick={prev}>
                  Back
                </Button>
              ) : (
                <span />
              )}
              <span className="gd-free text-muted-foreground flex-1 text-center text-[13px]">Free until you publish. {price} once.</span>
              {step === "ready" ? null : (
                <Button type="submit" size="lg" variant={here ? "default" : "outline"}>
                  {here ? (more ? `Next: ${order[n + 1].name}` : step === "words" ? "I’m done" : "Next") : step === "functions" ? "Just the one" : "Skip for now"}
                </Button>
              )}
            </div>
          </form>
        </div>
      </div>

      <Looks
        open={looks}
        onOpenChange={setLooks}
        t={t}
        data={data}
        onDesign={(to) => {
          update((d) => restyle(d, t, to));
          setTemplateId(to.id);
        }}
        onPalette={(palette) => update((d) => ({ ...d, style: { ...d.style, palette, colors: null } }))}
      />
      {showing ? (
        <Reveal
          t={t}
          data={data}
          opts={opts}
          price={price}
          named={has.names}
          family={family}
          familyUrl={site.familyUrl}
          onMark={(mark) => {
            tell({ mark });
            trackStep(mark === "opened" ? "RevealOpened" : "RevealFinished", { design: t.id });
          }}
          onClose={() => (setShowing(false), setFamily(false))}
          onNames={() => (setShowing(false), go("names", 0, true))}
          onPublish={() => leaveTo(`${base}/publish/${site.id}`)}
          onFamily={async () => {
            await flush();
            tell({ mark: "family" });
            if (contact.email) setFamily(true);
            else setAsking("family");
          }}
        />
      ) : null}
      <ContactDialog
        open={!!asking}
        onOpenChange={(o) => {
          if (!o) setAsking("");
        }}
        siteId={site.id}
        initial={contact}
        onSaved={(c) => {
          setContact(c);
          track("Lead", { content_name: asking === "family" ? "Family link" : "Saved design" });
          if (asking === "family") {
            setAsking("");
            setFamily(true);
          }
        }}
      />
    </div>
  );
}

/* ---------- Date ---------- */
function Calendar({ value, onPick }: { value: string; onPick: (d: string) => void }) {
  const now = today();
  const start = `${now.slice(0, 7)}-01`;
  const months = React.useMemo(
    () =>
      Array.from({ length: 24 }, (_, k) => {
        const d = at(start);
        d.setUTCMonth(d.getUTCMonth() + k);
        return d.toISOString().slice(0, 7);
      }),
    [start]
  );
  // Opens on the month three weeks from now, so a month that's nearly over isn't what they see first.
  const [month, setMonth] = React.useState(value && value.slice(0, 7) >= months[0] ? value.slice(0, 7) : shift(now, 21).slice(0, 7));
  const list = months.includes(month) ? months : [...months, month];
  const strip = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const on = strip.current?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (on && strip.current) strip.current.scrollLeft = on.offsetLeft - strip.current.offsetLeft - 60;
  }, []);
  const [y, m] = month.split("-").map(Number);
  const lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return (
    <div>
      <div ref={strip} className="gd-row" role="group" aria-label="Month">
        {list.map((x, k) => (
          <button key={x} type="button" className="gd-mon" aria-pressed={x === month} onClick={() => setMonth(x)}>
            {MON[Number(x.slice(5)) - 1]}
            {k === 0 || x.endsWith("-01") ? ` ${x.slice(0, 4)}` : ""}
          </button>
        ))}
      </div>
      <div className="gd-cal mt-1">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, k) => (
          <span key={k} aria-hidden>
            {d}
          </span>
        ))}
        {Array.from({ length: count }, (_, k) => {
          const d = `${month}-${String(k + 1).padStart(2, "0")}`;
          return (
            <button key={d} type="button" style={k ? undefined : { gridColumnStart: lead + 1 }} disabled={d < now} aria-pressed={d === value} aria-label={`${DAY[at(d).getUTCDay()]}, ${dayMonth(d)}`} onClick={() => onPick(d)}>
              {k + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Functions ---------- */
function Functions({ t, data, update, onLook, say }: { t: Template; data: InviteData; update: Upd; onLook: (l: Look) => void; say: (s: string) => void }) {
  const [other, setOther] = React.useState("");
  const offered = suggestions(t);
  const list = [...offered, ...data.events.map((e) => e.name).filter((x) => x && !offered.some((o) => o.toLowerCase() === x.toLowerCase()))];
  const flip = (name: string) => {
    const on = hasFunction(data, name);
    if (on && data.events.length === 1) return say("Keep at least one.");
    if (!on && data.events.length >= LIMITS.events) return say(`Up to ${LIMITS.events} functions.`);
    const next = toggleFunction(data, name);
    const added = on ? undefined : next.events.find((e) => !data.events.some((x) => x.id === e.id));
    onLook(added ? { sel: `[data-e="${quoted(added.id)}"]`, pop: true } : { sel: "#sec-events .h2" });
    update(() => next);
  };
  const add = () => {
    const name = other.trim();
    if (!name) return;
    if (!hasFunction(data, name)) flip(name[0].toUpperCase() + name.slice(1));
    setOther("");
  };
  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Functions">
        {list.map((x) => {
          const on = hasFunction(data, x);
          return (
            <button key={x} type="button" className="gd-chip" aria-pressed={on} onClick={() => flip(x)}>
              {on ? <Check className="size-4" aria-hidden /> : null}
              {x.replace(/^The /, "")}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
        <Text
          label="Something else?"
          value={other}
          onChange={setOther}
          maxLength={40}
          placeholder="For example, Cocktail"
          autoComplete="off"
          className="[&_input]:h-12 [&_input]:bg-white [&_input]:text-base"
          onKeyDown={(e) => {
            if (e.key === "Enter" && other.trim()) {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button type="button" variant="outline" size="lg" onClick={add} disabled={!other.trim()}>
          Add
        </Button>
      </div>
    </>
  );
}

/* ---------- Places ---------- */
const OFFSETS: [number, string][] = [
  [-3, "3 days before"],
  [-2, "2 days before"],
  [-1, "The day before"],
  [0, "Same day"],
  [1, "The day after"],
];
function Place({ data, event, main, before, update }: { data: InviteData; event: InviteData["events"][number]; main: boolean; before?: InviteData["events"][number]; update: Upd }) {
  const change = (patch: Partial<InviteData["events"][number]>) => update((d) => setEvent(d, event.id, patch));
  const near = data.date && event.date ? OFFSETS.some(([o]) => shift(data.date, o) === event.date) : false;
  const [other, setOther] = React.useState(!!event.date && !near);
  const where = [event.venue, event.address].map((x) => x.trim()).filter(Boolean).join(", ");
  const box = "[&_input]:h-12 [&_input]:bg-white [&_input]:text-base";
  return (
    <>
      {main ? null : (
        <div className="grid gap-2">
          {data.date ? (
            <div className="gd-row" role="group" aria-label="Day">
              {OFFSETS.map(([o, l]) => {
                const d = shift(data.date, o);
                return (
                  <button key={o} type="button" className="gd-day" aria-pressed={!other && event.date === d} onClick={() => (setOther(false), change({ date: d }))}>
                    {l}
                    <small>{shortDay(d)}</small>
                  </button>
                );
              })}
              <button type="button" className="gd-day" aria-pressed={other} onClick={() => setOther(true)}>
                Another day
                <small>{other && event.date ? shortDay(event.date) : "Pick a date"}</small>
              </button>
            </div>
          ) : null}
          {other || !data.date ? <Text label="Day" type="date" value={event.date} onChange={(date) => change({ date })} className={cn(box, "max-w-56")} /> : null}
        </div>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,136px)] gap-3">
        <Text label="Place" value={event.venue} onChange={(venue) => change({ venue })} maxLength={120} placeholder={main ? "Church, temple or hall" : "Hall or home"} autoComplete="off" enterKeyHint="next" className={cn(box, "col-span-2")} data-first="" />
        <Text label="Town or area" value={event.address} onChange={(address) => change({ address })} maxLength={300} placeholder="Kottayam" autoComplete="off" className={box} />
        <Text label="Time" type="time" value={event.time} onChange={(time) => change({ time })} className={box} />
      </div>
      {before && !event.venue ? (
        <Button type="button" variant="outline" size="lg" className="justify-self-start rounded-full" onClick={() => change({ venue: before.venue, address: before.address, map: before.map })}>
          <MapPin /> Same place as {spoken(before.name)}
        </Button>
      ) : event.venue ? (
        <a className="text-primary inline-flex min-h-11 items-center gap-2 justify-self-start text-[15px] underline underline-offset-4" target="_blank" rel="noopener" href={event.map || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`}>
          <MapPin className="size-4" aria-hidden /> See where the map takes them
        </a>
      ) : null}
    </>
  );
}

/* ---------- Photo ---------- */
function Photo({ siteId, value, onChange }: { siteId: string; value: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState("");
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    setErr("");
    try {
      onChange(await uploadPhoto(siteId, f));
    } catch (e) {
      setErr(navigator.onLine === false ? "You seem to be offline. Please try again when you’re back." : (e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid gap-2">
      <label className="focus-within:ring-ring/60 relative flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-[#cdb5a6] bg-white p-4 focus-within:ring-[3px]">
        <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => (void pick(e.target.files?.[0]), (e.target.value = ""))} />
        <span className="bg-secondary text-primary grid h-24 w-20 flex-none place-items-center overflow-hidden rounded-md">
          {busy ? (
            <Loader2 className="size-6 animate-spin" aria-hidden />
          ) : value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl(value)} alt="" className="size-full object-cover" />
          ) : (
            <ImagePlus className="size-7" aria-hidden />
          )}
        </span>
        <span>
          <span className="block text-lg font-semibold">{busy ? "Adding your photo" : value ? "Choose a different photo" : "Choose a photo"}</span>
          <span className="text-muted-foreground text-[15px]">JPG or PNG, up to 12 MB.</span>
        </span>
      </label>
      <p role="alert" className="text-destructive text-[15px] empty:hidden">
        {err}
      </p>
      {value && !busy ? (
        <button type="button" className="text-primary min-h-11 cursor-pointer justify-self-start text-[15px] underline underline-offset-4" onClick={() => onChange("")}>
          Take it out
        </button>
      ) : null}
    </div>
  );
}

/* ---------- Another design, or other colours ---------- */
function Looks({ open, onOpenChange, t, data, onDesign, onPalette }: { open: boolean; onOpenChange: (o: boolean) => void; t: Template; data: InviteData; onDesign: (t: Template) => void; onPalette: (id: string) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[820px]">
        <DialogHeader className="text-left">
          <DialogTitle className="heading text-3xl font-medium">Try it in another design</DialogTitle>
          <DialogDescription>Everything you’ve filled in comes with you.</DialogDescription>
        </DialogHeader>
        <div className="flex min-w-0 gap-3 overflow-x-auto px-1 py-1 pb-3" role="group" aria-label="Designs">
          {TEMPLATES.map((x) => (
            <button key={x.id} type="button" aria-pressed={x.id === t.id} onClick={() => x.id !== t.id && onDesign(x)} className="group grid flex-none cursor-pointer gap-2 text-left">
              <Mini t={x} data={x.id === t.id ? data : restyle(data, t, x)} on={x.id === t.id} />
              <span className="heading text-xl">{x.name}</span>
            </button>
          ))}
        </div>
        <div className="grid gap-2">
          <p className="font-semibold">Colours for {t.name}</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Colours">
            {t.palettes.map((p) => (
              <button key={p.id} type="button" className="gd-chip" aria-pressed={!data.style.colors && data.style.palette === p.id} onClick={() => onPalette(p.id)}>
                <span className="size-5 flex-none rounded-full border border-black/20" style={{ background: `linear-gradient(120deg, ${p.bg} 50%, ${p.accent} 50%)` }} aria-hidden />
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <Button size="lg" onClick={() => onOpenChange(false)}>
          Keep {t.name}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
function Mini({ t, data, on }: { t: Template; data: InviteData; on: boolean }) {
  const [doc] = React.useState(() => renderDocument(t, data, { mode: "thumb", musicSrc: "", prompts: true }).replace("</head>", PREVIEW_CSS));
  return (
    <span className={cn("relative block h-[274px] w-[140px] overflow-hidden rounded-lg border bg-white", on && "ring-primary ring-[3px]")}>
      <iframe srcDoc={doc} title="" aria-hidden tabIndex={-1} className="pointer-events-none absolute top-0 left-0 h-[764px] w-[390px] origin-top-left scale-[.359] border-0" />
    </span>
  );
}

/* ---------- The big moment: opened the way guests open it ---------- */
function Reveal({
  t,
  data,
  opts,
  price,
  named,
  family,
  familyUrl,
  onMark,
  onClose,
  onNames,
  onPublish,
  onFamily,
}: {
  t: Template;
  data: InviteData;
  opts: RenderOpts;
  price: string;
  named: boolean;
  family: boolean;
  familyUrl: string;
  onMark: (m: "opened" | "watched") => void;
  onClose: () => void;
  onNames: () => void;
  onPublish: () => Promise<void>;
  onFamily: () => Promise<void>;
}) {
  const [stage, setStage] = React.useState<"sealed" | "open" | "end">("sealed");
  const [round, setRound] = React.useState(0);
  const [busy, setBusy] = React.useState("");
  const [copied, setCopied] = React.useState(false);
  const [doc] = React.useState(() =>
    withWatermark(renderDocument(t, data, { ...opts, mode: "preview", prompts: false })).replace(" has-ribbon", "").replace("</head>", "<style>.ribbon{display:none}</style></head>")
  );
  const frame = React.useRef<HTMLIFrameElement>(null);
  const end = React.useRef<HTMLHeadingElement>(null);
  const stop = React.useRef<() => void>(() => {});
  const mark = React.useRef(onMark);
  mark.current = onMark;
  const close = React.useRef(onClose);
  close.current = onClose;
  React.useEffect(() => () => stop.current(), []);
  React.useEffect(() => {
    if (stage === "end") {
      stop.current();
      end.current?.focus({ preventScroll: true });
    }
  }, [stage, family]);

  const loaded = () => {
    const w = frame.current?.contentWindow;
    const d = w?.document;
    if (!w || !d) return;
    stop.current();
    // Keys pressed inside the invitation don't reach this page, so Escape is listened for there as well.
    d.addEventListener("keydown", (e) => e.key === "Escape" && close.current());
    let raf = 0;
    let held = false;
    let seen = false;
    const timers: number[] = [];
    const later = (f: () => void, ms: number) => timers.push(window.setTimeout(f, ms));
    const far = () => d.documentElement.scrollHeight - w.innerHeight;
    const hold = () => {
      held = true;
      cancelAnimationFrame(raf);
    };
    const finish = () => {
      if (seen) return;
      seen = true;
      mark.current("watched");
      setStage("end");
    };
    const walk = () => {
      // Down the page by itself, slowly enough to read, until a finger or the wheel takes over.
      const speed = Math.max(110, far() / 24);
      let y = w.scrollY;
      let last = performance.now();
      const tick = (now: number) => {
        if (held) return;
        y += (Math.min(50, now - last) / 1000) * speed;
        last = now;
        w.scrollTo({ top: y, behavior: "instant" });
        if (y < far()) raf = requestAnimationFrame(tick);
        else later(finish, 1200);
      };
      raf = requestAnimationFrame(tick);
    };
    const opened = () => {
      mark.current("opened");
      setStage("open");
      for (const e of ["wheel", "touchstart", "pointerdown", "keydown"]) later(() => d.addEventListener(e, hold, { passive: true }), 300);
      if (!calm()) later(() => held || walk(), 4600);
    };
    d.addEventListener("scroll", () => held && w.scrollY > 40 && w.scrollY >= far() - 24 && later(finish, 900), { passive: true });
    stop.current = () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      d.querySelectorAll("audio").forEach((a) => a.pause());
    };
    const cover = d.getElementById("cover");
    if (!cover) return opened();
    const go = (e: Event) => {
      if (e.type === "keydown" && !["Enter", " "].includes((e as KeyboardEvent).key)) return;
      cover.removeEventListener("click", go);
      cover.removeEventListener("keydown", go);
      opened();
    };
    cover.addEventListener("click", go);
    cover.addEventListener("keydown", go);
  };

  const many = data.events.length;
  const names = `${data.one.trim()} & ${data.two.trim()}`;
  const share = `https://wa.me/?text=${encodeURIComponent(`A first look at our wedding invitation. Tell us what you think before we send it out: ${familyUrl}`)}`;
  return (
    <DialogPrimitive.Root open onOpenChange={(o) => !o && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content className="gd-show" aria-describedby={undefined} onInteractOutside={(e) => e.preventDefault()}>
          <DialogPrimitive.Title className="sr-only">Your invitation, the way your guests see it</DialogPrimitive.Title>
          <div className="gd-show-phone">
            <iframe key={round} ref={frame} srcDoc={doc} onLoad={loaded} title="Your invitation, the way your guests see it" allow="autoplay" />
          </div>
          <div className="gd-show-top">
            <span>This is what your guests see</span>
            <span className="flex gap-2 bg-transparent! p-0!">
              {stage === "open" ? (
                <Button variant="secondary" className="h-11 rounded-full" onClick={() => setStage("end")}>
                  Continue
                </Button>
              ) : null}
              <Button variant="secondary" size="icon" className="size-11 rounded-full" aria-label="Back to editing" onClick={onClose}>
                <X />
              </Button>
            </span>
          </div>
          {stage === "end" ? (
            <div className="gd-end">
              {family ? (
                <>
                  <h2 ref={end} tabIndex={-1} className="heading text-4xl leading-tight outline-none">
                    Show it to your families
                  </h2>
                  <p className="text-muted-foreground">They can look, but not change anything. The preview mark comes off when you publish.</p>
                  <Button size="lg" asChild>
                    <a href={share} target="_blank" rel="noopener">
                      Send it on WhatsApp
                    </a>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() =>
                      navigator.clipboard?.writeText(familyUrl).then(
                        () => setCopied(true),
                        () => window.prompt("Copy this link", familyUrl)
                      )
                    }
                  >
                    {copied ? <Check /> : <Copy />} {copied ? "Link copied" : "Copy the link"}
                  </Button>
                  <Button variant="ghost" size="lg" onClick={() => void onPublish()}>
                    Publish it now
                  </Button>
                </>
              ) : (
                <>
                  <h2 ref={end} tabIndex={-1} className="heading text-4xl leading-tight outline-none">
                    Nobody else has seen this yet.
                  </h2>
                  {named ? (
                    <>
                      <p className="text-muted-foreground">
                        Publish it, and {names} opens on every guest’s phone. {price} once, for {many > 1 ? `all ${many} functions` : "everything"}.
                      </p>
                      <Button size="lg" disabled={!!busy} onClick={() => (setBusy("publish"), void onPublish())}>
                        {busy === "publish" ? <Loader2 className="animate-spin" /> : null} Publish our invitation
                      </Button>
                      <Button size="lg" variant="outline" disabled={!!busy} onClick={() => void onFamily()}>
                        Show our families first
                      </Button>
                    </>
                  ) : (
                    <>
                      <p className="text-muted-foreground">It only needs your names before you can publish it.</p>
                      <Button size="lg" onClick={onNames}>
                        Add your names
                      </Button>
                    </>
                  )}
                  <button
                    type="button"
                    className="text-primary min-h-11 cursor-pointer text-[15px] underline underline-offset-4"
                    onClick={() => {
                      setStage("sealed");
                      setRound((r) => r + 1);
                    }}
                  >
                    Watch it again
                  </button>
                </>
              )}
            </div>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
