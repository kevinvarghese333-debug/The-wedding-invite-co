"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Copy, Loader2 } from "lucide-react";
import { GiftBox, WRAPPING } from "@/components/builder/gift-box";

export type Day = { day: string; num: string; label: string; state: "ended" | "opened" | "today" | "future"; percent?: number; code?: string };
type Gift = { code: string; percent: number; kept?: { code: string; percent: number; from?: string } | null };

const two = (n: number) => String(n).padStart(2, "0");

/* The gift boxes: today's, large, which opens where it stands, and the calendar with all of them. Which box may open
   is decided on our server; when the Indian day turns over, the page asks it for the new one. */
export function GiftCalendar({ days, today, closes, designs, children }: { days: Day[]; today: string; closes: number; designs: string; children?: React.ReactNode }) {
  const router = useRouter();
  const i = days.findIndex((d) => d.day === today);
  const now = days[i];
  const [stage, setStage] = React.useState<"closed" | "opening" | "open">(now.state === "opened" ? "open" : "closed");
  const [gift, setGift] = React.useState<Gift | null>(now.code ? { code: now.code, percent: now.percent! } : null);
  const [error, setError] = React.useState("");
  const [copied, setCopied] = React.useState(false);
  const [left, setLeft] = React.useState<number | null>(null);
  const hero = React.useRef<HTMLDivElement>(null);

  // A new day: a new box.
  React.useEffect(() => {
    setStage(now.state === "opened" ? "open" : "closed");
    setGift(now.code ? { code: now.code, percent: now.percent! } : null);
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today]);

  React.useEffect(() => {
    let asked = false;
    const tick = () => {
      const ms = Math.max(0, closes - Date.now());
      setLeft(ms);
      if (ms === 0 && !asked) {
        asked = true;
        setTimeout(() => router.refresh(), 1500);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [closes, router]);

  const open = async () => {
    if (stage !== "closed") return;
    setError("");
    setStage("opening");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [r] = await Promise.all([
      fetch("/api/build/gifts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ day: today }) }).catch(() => null),
      new Promise((ok) => setTimeout(ok, still ? 0 : 1250)), // the ribbon comes off while we ask
    ]);
    const j = r ? await r.json().catch(() => null) : null;
    if (j?.ok) {
      setGift({ code: j.code, percent: j.percent, kept: j.kept });
      setStage("open");
      return;
    }
    setStage("closed");
    if (j?.error === "day") router.refresh();
    setError(j?.error === "day" ? "That box has just closed. Here is today's." : j?.error === "busy" ? "Too many boxes were opened from your network. Please try again in an hour." : "The box didn't open. Please check your connection and try again.");
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(gift!.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };
  const up = () => {
    hero.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (stage === "closed") setTimeout(open, 650);
  };

  const s = left === null ? null : Math.floor(left / 1000);
  const label = now.label;
  return (
    <>
      <section className="gc-hero" aria-labelledby="gifts-h">
        <span className="gc-stars" aria-hidden />
        <span className="gc-stars gc-stars2" aria-hidden />
        <div className="gc-wrap">
          <div className="gc-copy">{children}</div>
          <div className="gc-today" ref={hero}>
            <button type="button" className="gc-big" data-stage={stage} onClick={open} disabled={stage !== "closed"} aria-label={stage === "open" ? `${label}: ${gift?.percent}% off` : `Open the box for ${label}`}>
              <GiftBox box={WRAPPING[i]} eager>
                <span className="gc-card">
                  <span className="gc-card-day">{label}</span>
                  <span className="heading gc-card-off">{gift ? `${gift.percent}% off` : ""}</span>
                  <span className="gc-card-code">{gift?.code}</span>
                </span>
              </GiftBox>
              <span className="gc-sparks" aria-hidden>
                {Array.from({ length: 14 }, (_, k) => (
                  <i key={k} style={{ ["--a" as string]: `${k * 25.7}deg`, ["--d" as string]: `${(k % 4) * 60}ms` }} />
                ))}
              </span>
            </button>
            <div className="gc-under" aria-live="polite">
              {stage === "open" && gift ? (
                <>
                  <p className="gc-said">
                    {gift.kept
                      ? gift.kept.from
                        ? `You already have a gift from ${gift.kept.from} saved, so we kept that one for you.`
                        : `You already have ${gift.kept.code} (${gift.kept.percent}% off) saved, so we kept that one for you.`
                      : "It's saved on this device and comes off when you publish."}
                  </p>
                  <div className="gc-acts">
                    <Link href={designs} className="gc-btn">
                      Choose a design <ArrowRight aria-hidden />
                    </Link>
                    <button type="button" onClick={copy} className="gc-btn gc-btn-line">
                      {copied ? <Check aria-hidden /> : <Copy aria-hidden />} {copied ? "Copied" : "Copy the code"}
                    </button>
                  </div>
                </>
              ) : (
                <button type="button" onClick={open} disabled={stage !== "closed"} className="gc-btn">
                  {stage === "opening" ? <Loader2 className="animate-spin" aria-hidden /> : null} {stage === "opening" ? "Opening" : "Open today's box"}
                </button>
              )}
              {error ? <p role="alert" className="gc-err">{error}</p> : null}
              <p className="gc-clock">
                {stage === "open" ? (i < days.length - 1 ? "The next box opens in " : "The codes end in ") : "This box closes in "}
                <b>{s === null ? "--:--:--" : `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`}</b>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="gc-cal" aria-labelledby="cal-h">
        <h2 id="cal-h" className="heading">All seventeen boxes</h2>
        <ol className="gc-grid">
          {days.map((d, k) => {
            const state = d.day === today && stage === "open" ? "opened" : d.state;
            const percent = d.day === today ? gift?.percent ?? d.percent : d.percent;
            const foot =
              state === "ended" ? (
                <span>Ended</span>
              ) : state === "opened" ? (
                <>
                  <em>{percent}% off</em>
                  <span>Opened</span>
                </>
              ) : state === "today" ? (
                <button type="button" onClick={up}>Open today&apos;s box</button>
              ) : (
                <span>Opens on {d.label}</span>
              );
            return (
              <li key={d.day} data-motion="off" data-state={state} style={{ ["--i" as string]: k % 4 }} className={k === days.length - 1 ? "gc-last" : ""}>
                <span className="gc-num">{d.num}</span>
                <span className="gc-hold">
                  <GiftBox box={WRAPPING[k]} />
                </span>
                <span className="gc-foot">{foot}</span>
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
