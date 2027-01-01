"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Copy, Loader2, MessageCircle, Minus, Plus, Smartphone } from "lucide-react";
import { GiftBox } from "@/components/builder/gift-box";
import { money, roundAmount, type Currency } from "@/lib/money";

export type Tiers = { simple: number; studio: number };
type Tier = keyof Tiers;
const EXAMPLE = "YOURSHOP-7K4M9Q";

/* ---------- how it works: four steps, and a phone beside them that shows each one ---------- */
export function BusinessSteps({ steps, unit, price, zero, off }: { steps: [string, string][]; unit: string; price: string; zero: string; off: number }) {
  const [on, setOn] = React.useState(0);
  const list = React.useRef<HTMLOListElement>(null);
  React.useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      (e.target as HTMLElement).dataset.seen = "";
      setOn(Number((e.target as HTMLElement).dataset.n));
    }), { rootMargin: "-48% 0px -48% 0px" });
    list.current?.querySelectorAll("li").forEach((li) => io.observe(li));
    return () => io.disconnect();
  }, []);
  const screens = [
    <div key="a" className="bz-s">
      <p className="bz-s-label">Gift card</p>
      <p className="heading bz-s-h">Your order</p>
      <p className="bz-s-row"><span>Studio design</span><b>1</b></p>
      <p className="bz-s-row"><span>{off ? `${off}% off` : "Total"}</span><b>{price}</b></p>
      <p className="bz-s-row"><span>Your name</span><b>Your Shop</b></p>
      <span className="bz-s-btn">Place my order</span>
    </div>,
    <div key="b" className="bz-s">
      <p className="bz-s-label">Paid</p>
      <p className="heading bz-s-h">Your gift card is ready</p>
      <p className="bz-s-code">{EXAMPLE} <Copy aria-hidden /></p>
      <p className="bz-s-msg">Congratulations from all of us at Your Shop! Your wedding invitation is our gift to you. Open it here:<br /><u>build.theweddinginviteco.xyz/gift/{EXAMPLE}</u></p>
      <span className="bz-s-btn bz-s-wa"><MessageCircle aria-hidden /> Send on WhatsApp</span>
    </div>,
    <div key="c" className="bz-s bz-s-wine">
      <p className="bz-s-label">A gift from</p>
      <p className="heading bz-s-h">Your Shop</p>
      <GiftBox box={{ shape: "wide", paper: "jasmine", ribbon: "wine" }} className="bz-s-box" />
      <p>Your wedding invitation is paid for.</p>
      <span className="bz-s-btn bz-s-gold">Choose our design</span>
    </div>,
    <div key="d" className="bz-s">
      <p className="bz-s-label">Publish</p>
      <p className="heading bz-s-h">Ready to send</p>
      <p className="bz-s-row"><span>Studio design</span><b>{unit}</b></p>
      <p className="bz-s-row"><span>Gift from Your Shop</span><b>-{unit}</b></p>
      <p className="bz-s-row bz-s-total"><span>You pay</span><b className="heading">{zero}</b></p>
      <span className="bz-s-btn">Publish, nothing to pay</span>
    </div>,
  ];
  return (
    <div className="bz-how">
      <ol ref={list}>
        {steps.map(([k, v], i) => (
          <li key={k} data-n={i} data-on={on === i || undefined}>
            <div>
              <span className="heading bz-n" aria-hidden>{i + 1}</span>
              <h3 className="heading">{k}</h3>
              <p>{v}</p>
            </div>
            <div className="bz-phone bz-inline" aria-hidden><div>{screens[i]}</div></div>
          </li>
        ))}
      </ol>
      <div className="bz-stick" aria-hidden>
        <div className="bz-phone">
          <div>
            {screens.map((s, i) => (
              <div key={i} className="bz-screen" data-on={on === i || undefined} data-past={i < on || undefined}>{s}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- the opening: the couple's box, which unties itself once ---------- */
export function BusinessBox() {
  const [stage, setStage] = React.useState<"closed" | "opening" | "open">("closed");
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setStage("open");
    const a = setTimeout(() => setStage("opening"), 1500);
    const b = setTimeout(() => setStage("open"), 2750);
    return () => (clearTimeout(a), clearTimeout(b));
  }, []);
  return (
    <div className="gc-big bz-big" data-stage={stage} aria-hidden>
      <GiftBox box={{ shape: "wide", paper: "dots", ribbon: "wine", letter: true }} eager>
        <span className="gc-card">
          <span className="gc-card-day">A gift from</span>
          <span className="heading bz-giver">Your Shop</span>
          <span className="bz-for">Your wedding invitation is on us.</span>
          <span className="gc-card-code">{EXAMPLE}</span>
        </span>
      </GiftBox>
      <span className="gc-sparks">
        {Array.from({ length: 14 }, (_, k) => (
          <i key={k} style={{ ["--a" as string]: `${k * 25.7}deg`, ["--d" as string]: `${(k % 4) * 60}ms` }} />
        ))}
      </span>
    </div>
  );
}

/* ---------- prices and the order form ---------- */
const NAMES: Record<Tier, string> = { simple: "Simple design", studio: "Studio design" };

/** Counts down to the offer's real end. `left` comes from the server, so a phone with the wrong time still shows it right. */
export function OfferClock({ left, until, className = "" }: { left: number; until: string; className?: string }) {
  const [ms, setMs] = React.useState(left);
  const router = useRouter();
  React.useEffect(() => {
    const from = Date.now();
    const id = setInterval(() => {
      const now = left - (Date.now() - from);
      setMs(Math.max(0, now));
      if (now < -1500) {
        clearInterval(id);
        router.refresh(); // back to the usual price, keeping what they typed in the form
      }
    }, 1000);
    return () => clearInterval(id);
  }, [left, router]);
  const s = Math.floor(ms / 1000);
  return (
    <div className={`bz-clock ${className}`}>
      <p className="bz-clock-t" aria-hidden>
        {[[Math.floor(s / 3600), "hours"], [Math.floor(s / 60) % 60, "min"], [s % 60, "sec"]].map(([n, l]) => (
          <span key={l}><b className="heading" suppressHydrationWarning>{String(n).padStart(2, "0")}</b>{l}</span>
        ))}
      </p>
      <p className="bz-clock-n">Limited offer. It ends {until}.</p>
    </div>
  );
}

export function BusinessOrder({ unit, cur, off, clock, counts, max, whatsapp }: { unit: Tiers; cur: Currency; off: number; clock: { left: number; until: string } | null; counts: Tiers; max: number; whatsapp: string }) {
  const [tier, setTier] = React.useState<Tier>("studio");
  const [qty, setQty] = React.useState("1");
  const [f, setF] = React.useState({ giver: "", contact: "", couple: "", phone: "", email: "", website: "" });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [ended, setEnded] = React.useState(false);
  const percent = ended ? 0 : off;
  const n = Math.min(max, Math.max(1, Math.floor(Number(qty)) || 1));
  const each = (t: Tier) => roundAmount(unit[t] * (1 - percent / 100), cur);
  const total = roundAmount(each(tier) * n, cur);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setError("");
    const r = await fetch("/api/business", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, tier, qty: n, currency: cur, total }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (j.ok) return void (window.location.href = j.url);
    setBusy(false);
    if (j.ended) setEnded(true);
    setErrors(j.errors || {});
    setError(j.error || (j.errors ? "Please check the highlighted fields." : "Something went wrong. Please try again."));
  };
  const field = (k: "giver" | "contact" | "couple" | "phone" | "email", label: string, more: React.ComponentProps<"input"> = {}) => (
    <div>
      <label htmlFor={`bz-${k}`}>{label}</label>
      <input id={`bz-${k}`} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `bz-${k}-e` : undefined} {...more} />
      {errors[k] ? <p id={`bz-${k}-e`} className="bz-e">{errors[k]}</p> : null}
    </div>
  );
  return (
    <div className="bz-order">
      <div className="bz-prices">
        {clock && percent ? <OfferClock {...clock} /> : null}
        <table>
          <thead>
            <tr><th scope="col">One gift card</th><th scope="col">Price</th></tr>
          </thead>
          <tbody>
            {(["simple", "studio"] as const).map((t) => (
              <tr key={t} data-on={tier === t || undefined}>
                <th scope="row">{NAMES[t]}<span>{t === "simple" ? `Any of our ${counts.simple} simpler designs` : `Any of all ${counts.simple + counts.studio} designs`}</span></th>
                <td>
                  {percent ? <s><span className="sr-only">Usual price </span>{money(unit[t], cur)}</s> : null}
                  {percent ? <span className="sr-only"> Now </span> : null}
                  {money(each(t), cur)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>{percent ? "The same price for every card, whether you buy one or fifty. When the offer ends, the usual price comes back." : "One card covers one invitation, for one couple."}</p>
      </div>
      <form onSubmit={submit} noValidate>
        <fieldset className="bz-tiers">
          <legend>What would you like to give?</legend>
          {(["simple", "studio"] as const).map((t) => (
            <label key={t} data-on={tier === t || undefined}>
              <input type="radio" name="tier" checked={tier === t} onChange={() => setTier(t)} />
              <b className="heading">{NAMES[t]}</b>
              <span>{t === "simple" ? `Any of our ${counts.simple} simpler designs` : `Any of all ${counts.simple + counts.studio} designs`}</span>
            </label>
          ))}
        </fieldset>
        <div className="bz-qty">
          <label htmlFor="bz-qty">How many couples?</label>
          <div>
            <button type="button" aria-label="One less" onClick={() => setQty(String(Math.max(1, n - 1)))}><Minus aria-hidden /></button>
            <input id="bz-qty" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, "").slice(0, 3))} onBlur={() => setQty(String(n))} />
            <button type="button" aria-label="One more" onClick={() => setQty(String(Math.min(max, n + 1)))}><Plus aria-hidden /></button>
          </div>
          {errors.qty ? <p className="bz-e">{errors.qty}</p> : null}
        </div>
        {field("giver", "The name the couple sees", { placeholder: "Your shop, studio or family", maxLength: 60, autoComplete: "organization" })}
        {field("contact", "Your name", { maxLength: 60, autoComplete: "name" })}
        {field("phone", "WhatsApp number", { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: cur === "INR" ? "+91 98765 43210" : "+44 7700 900123" })}
        {field("email", "Email", { type: "email", inputMode: "email", autoComplete: "email", placeholder: "you@example.com" })}
        {n === 1 ? field("couple", "The couple's names (optional)", { placeholder: "Anna & Arjun", maxLength: 80, autoComplete: "off" }) : null}
        <input className="sr-only" tabIndex={-1} autoComplete="off" aria-hidden name="website" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
        <p className="bz-total">
          <span>{n} × {NAMES[tier].toLowerCase()}{percent ? `, ${percent}% off` : ""}</span>
          <b className="heading">{percent ? <s>{money(roundAmount(unit[tier] * n, cur), cur)}</s> : null}{money(total, cur)}</b>
        </p>
        {error ? <p role="alert" className="bz-e">{error}</p> : null}
        <button type="submit" className="bz-go" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" aria-hidden /> : null} Place my order <ArrowRight aria-hidden />
        </button>
        <p className="bz-fine">You pay on the next page. Rather talk first? <a href={whatsapp} target="_blank" rel="noopener">Message us on WhatsApp</a>.</p>
      </form>
    </div>
  );
}

/* ---------- the order's own page ---------- */
export function CopyText({ text, label = "Copy", className = "" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = React.useState(false);
  return (
    <button
      type="button"
      className={`bz-copy ${className}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {}
      }}
    >
      {done ? <Check aria-hidden /> : <Copy aria-hidden />} {done ? "Copied" : label}
    </button>
  );
}

export function PayOrder({ mail, id, token, amount, upi, claimed, whatsapp }: { mail: boolean; id: string; token: string; amount: string; upi: { id: string; name: string; uri: string; qr: string } | null; claimed: string; whatsapp: string }) {
  const [ref, setRef] = React.useState("");
  const [sent, setSent] = React.useState(claimed);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await fetch(`/api/business/${id}/claim`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t: token, ref }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (!j.ok) return setError(j.error || "Something went wrong. Please try again.");
    if (j.paid) return window.location.reload();
    setSent(ref.trim());
  };
  const then = `your gift cards appear on this page${mail ? " and we email them to you" : ", so keep its link"}.`;
  if (sent)
    return (
      <div className="bz-pay">
        <h2 className="heading">Thank you. We&apos;re checking the payment.</h2>
        <p>Your transaction ID is {sent}. As soon as we see the money, {then}</p>
        <button type="button" className="bz-link" onClick={() => setSent("")}>Wrong transaction ID?</button>
      </div>
    );
  if (!upi)
    return (
      <div className="bz-pay">
        <h2 className="heading">Pay {amount}</h2>
        <p>Message us and we send you the payment details. Once the payment has reached us, {then}</p>
        <a className="bz-go" href={whatsapp} target="_blank" rel="noopener"><MessageCircle aria-hidden /> Get the payment details</a>
      </div>
    );
  return (
    <div className="bz-pay">
      <h2 className="heading">Pay {amount} by UPI</h2>
      <div className="bz-upi">
        <div className="bz-qr" dangerouslySetInnerHTML={{ __html: upi.qr }} role="img" aria-label={`UPI QR code for ${amount}`} />
        <div>
          <p>Scan this with Google Pay, PhonePe, Paytm or BHIM. The amount is filled in.</p>
          <a className="bz-go bz-go-app" href={upi.uri}><Smartphone aria-hidden /> Pay with a UPI app</a>
          <p className="bz-upi-id">{upi.name ? <span>{upi.name}</span> : null}<b>{upi.id}</b> <CopyText text={upi.id} /></p>
        </div>
      </div>
      <form onSubmit={submit}>
        <label htmlFor="bz-ref">Paid? Type the UPI transaction ID from your app.</label>
        <div>
          <input id="bz-ref" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="12 digits" autoComplete="off" />
          <button type="submit" className="bz-go" disabled={busy}>{busy ? <Loader2 className="animate-spin" aria-hidden /> : null} I&apos;ve paid</button>
        </div>
        {error ? <p role="alert" className="bz-e">{error}</p> : null}
      </form>
    </div>
  );
}

/* ---------- the couple's side: the box they open ---------- */
export function GiftReveal({ giver, couple, children }: { giver: string; couple: string | null; children: React.ReactNode }) {
  const [stage, setStage] = React.useState<"closed" | "opening" | "open">("closed");
  const open = () => {
    if (stage !== "closed") return;
    setStage("opening");
    setTimeout(() => setStage("open"), window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1250);
  };
  return (
    <>
      <button type="button" className="gc-big" data-stage={stage} onClick={open} disabled={stage !== "closed"} aria-label="Open your gift">
        <GiftBox box={{ shape: "wide", paper: "jasmine", ribbon: "wine", letter: true }} eager>
          <span className="gc-card">
            <span className="gc-card-day">A gift from</span>
            <span className="heading bz-giver">{giver}</span>
            <span className="bz-for">Your wedding invitation{couple ? `, ${couple}` : ""}</span>
          </span>
        </GiftBox>
        <span className="gc-sparks" aria-hidden>
          {Array.from({ length: 14 }, (_, k) => (
            <i key={k} style={{ ["--a" as string]: `${k * 25.7}deg`, ["--d" as string]: `${(k % 4) * 60}ms` }} />
          ))}
        </span>
      </button>
      <div className="gc-under">{stage === "open" ? children : <button type="button" onClick={open} disabled={stage !== "closed"} className="gc-btn">{stage === "opening" ? "Opening" : "Open your gift"}</button>}</div>
    </>
  );
}
