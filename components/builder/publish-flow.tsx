"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Check, CircleAlert, Copy, ExternalLink, Loader2, Lock, MessageCircle, PartyPopper, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBase, useLocale } from "@/components/builder/base";
import { AddonPicker } from "@/components/builder/funnel";
import { ADDONS, totalFor, type AddonId, type Prices } from "@/lib/builder/addons";
import { cn } from "@/lib/utils";
import { applyCode, minorUnits, money, type CodeInfo, type Currency } from "@/lib/money";
import { track } from "@/lib/track";

type Props = {
  siteId: string;
  names: string;
  prices: Prices;
  addons: AddonId[];
  host: string; // theweddinginviteco.xyz/i/
  initialSlug: string;
  contact: { name: string; email: string; phone: string };
  paid: boolean;
  liveUrl: string;
  requested: boolean;
  whatsapp: string;
  previewSrc: string;
  razorpay: boolean;
  upi: { id: string; name: string; uri: string; qr: string; note: string } | null;
  claimRef: string;
  /** A code already checked on the server (saved on this device, or used at an earlier checkout) */
  coupon: CodeInfo | null;
};

type RzpResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RzpOptions = Record<string, unknown> & { handler: (r: RzpResponse) => void; modal?: { ondismiss?: () => void } };
declare global {
  interface Window {
    Razorpay?: new (o: RzpOptions) => { open: () => void; on: (evt: string, cb: (r: { error?: { description?: string } }) => void) => void };
  }
}

function loadCheckout() {
  return new Promise<void>((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Couldn't load the payment window. Please check your connection."));
    document.body.appendChild(s);
  });
}

/** Shows a new screen from its heading, and tells screen readers about it. */
/** Set just before the page reloads on a UPI payment we've already confirmed, so the reloaded page counts the sale. */
const justPaidKey = (siteId: string) => `twic_paid_${siteId}`;

function toTop() {
  window.scrollTo({ top: 0, behavior: "instant" });
  const h = document.querySelector<HTMLElement>("#publish h1");
  if (!h) return;
  h.tabIndex = -1;
  h.style.outline = "none";
  h.focus({ preventScroll: true });
}

export function PublishFlow(p: Props) {
  const base = useBase();
  const { lang } = useLocale();
  const cur = p.prices.cur;
  const rupee = (n: number) => money(n, cur, lang);
  const [slug, setSlug] = React.useState(p.initialSlug);
  const [slugState, setSlugState] = React.useState<{ ok: boolean; problem?: string; checking?: boolean }>({ ok: true });
  const [f, setF] = React.useState(p.contact);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [stage, setStage] = React.useState<"form" | "paying" | "manual" | "done">(p.paid ? "done" : p.requested ? "manual" : "form");
  const [error, setError] = React.useState("");
  const [url, setUrl] = React.useState(p.liveUrl);
  const [copied, setCopied] = React.useState(false);
  const [addons, setAddons] = React.useState<AddonId[]>(p.addons);
  const [upi, setUpi] = React.useState(p.upi);
  const [code, setCode] = React.useState(p.coupon?.code ?? "");
  const [coupon, setCoupon] = React.useState(p.coupon);
  const [codeState, setCodeState] = React.useState<"" | "checking" | "bad">("");
  const total = totalFor(p.prices, addons);
  const net = coupon ? applyCode(total, coupon, cur) : total;
  // By UPI or WhatsApp we look for the payment ourselves first, so don't promise "straight away".
  const instant = p.razorpay || net <= 0;

  // The form is long, so the next screen would open above what they're looking at. A form error stays where it is.
  const before = React.useRef(stage);
  React.useEffect(() => {
    const was = before.current;
    before.current = stage;
    if (was !== stage && stage !== "paying" && !(was === "paying" && stage === "form")) toTop();
  }, [stage]);

  // Tells Meta and Google about a sale once, when this page sees the invitation become paid,
  // so ads can be judged by the invitations they sell. A later visit to a paid page sends nothing.
  const sale = React.useRef<{ value: number; currency: string; id: string } | null>(null);
  const lastStage = React.useRef(stage);
  React.useEffect(() => {
    const was = lastStage.current;
    lastStage.current = stage;
    if (stage !== "done") return;
    let fresh = was !== "done";
    try {
      if (sessionStorage.getItem(justPaidKey(p.siteId))) {
        sessionStorage.removeItem(justPaidKey(p.siteId));
        fresh = true;
      }
      if (!fresh || localStorage.getItem(`twic_bought_${p.siteId}`)) return;
      localStorage.setItem(`twic_bought_${p.siteId}`, "1");
    } catch {
      if (!fresh) return;
    }
    const s = sale.current ?? { value: net, currency: cur, id: p.siteId };
    track("Purchase", { value: s.value, currency: s.currency, transaction_id: s.id, content_name: "builder", content_type: "product" });
  }, [stage]);

  // Check a typed code: first-timer, gift box or one from a business.
  const checked = React.useRef(p.coupon?.code ?? "");
  React.useEffect(() => {
    const c = code.trim().toUpperCase();
    if (c === checked.current) return;
    if (!c) {
      checked.current = "";
      setCoupon(null);
      setCodeState("");
      return;
    }
    setCodeState("checking");
    const id = setTimeout(async () => {
      checked.current = c;
      const r = await fetch(`/api/build/offer?code=${encodeURIComponent(c)}&site=${p.siteId}&cur=${cur}`).catch(() => null);
      const j = r ? await r.json().catch(() => null) : null;
      if (j?.ok) {
        setCoupon({ code: j.code, percent: j.percent, value: j.value, from: j.from });
        setCodeState("");
      } else {
        setCoupon(null);
        setCodeState("bad");
      }
    }, 400);
    return () => clearTimeout(id);
  }, [code, p.siteId, cur]);

  React.useEffect(() => {
    if (stage !== "form") return;
    setSlugState((s) => ({ ...s, checking: true }));
    const id = setTimeout(async () => {
      const r = await fetch(`/api/build/sites/${p.siteId}/slug?s=${encodeURIComponent(slug)}`).catch(() => null);
      const j = r ? await r.json().catch(() => null) : null;
      if (j) setSlugState({ ok: j.ok, problem: j.problem || undefined });
      else setSlugState({ ok: true });
    }, 350);
    return () => clearTimeout(id);
  }, [slug, p.siteId, stage]);

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setErrors({});
    setStage("paying");
    track("InitiateCheckout", { content_name: "builder", value: net, currency: cur });
    const r = await fetch(`/api/build/sites/${p.siteId}/checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, ...f, addons, currency: cur, coupon: coupon?.code ?? null }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : { error: "You seem to be offline. Check your connection and try again." };
    if (!r?.ok || !j.ok) {
      setStage("form");
      if (j.errors) setErrors(j.errors);
      setError(j.error || (j.errors ? "Please check the highlighted fields." : "Something went wrong. Please try again."));
      return;
    }
    if (j.paid) {
      sale.current = { value: 0, currency: cur, id: p.siteId };
      setUrl(j.url);
      setStage("done");
      return;
    }
    setUrl(j.url);
    if (j.mode === "manual") {
      if (j.upi) setUpi(j.upi);
      setStage("manual");
      return;
    }
    try {
      await loadCheckout();
    } catch (err) {
      setStage("form");
      setError((err as Error).message);
      return;
    }
    const rzp = new window.Razorpay!({
      key: j.key,
      amount: j.amount,
      currency: j.currency,
      name: j.name,
      description: j.description,
      order_id: j.orderId,
      prefill: j.prefill,
      theme: { color: "#6B1420" },
      handler: async (resp: RzpResponse) => {
        const v = await fetch(`/api/build/sites/${p.siteId}/verify`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(resp) });
        const vj = await v.json().catch(() => ({}));
        if (v.ok && vj.ok) {
          sale.current = { value: j.amount / minorUnits(j.currency as Currency), currency: j.currency, id: j.orderId || resp.razorpay_order_id };
          setUrl(vj.url || j.url);
          setStage("done");
        } else {
          setStage("form");
          setError(vj.error || "We couldn't confirm the payment. If money was taken, message us on WhatsApp and we'll publish it right away.");
        }
      },
      modal: { ondismiss: () => setStage((s) => (s === "paying" ? "form" : s)) },
    });
    rzp.on("payment.failed", (resp) => {
      setError(resp.error?.description || "The payment didn't go through. You can try again.");
    });
    rzp.open();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const share = `https://wa.me/?text=${encodeURIComponent(`You're invited! ${p.names}\n${url}`)}`;
  const askUs = `https://wa.me/${p.whatsapp}?text=${encodeURIComponent(`Hi! I've made my invitation in the builder and would like to publish it.\n${p.names}\n${url}\nRef: ${p.siteId}`)}`;

  return (
    <div id="publish" className="mx-auto grid max-w-5xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_340px] lg:py-12">
      <div className="grid content-start gap-6">
        <Link href={`${base}/edit/${p.siteId}`} className="text-muted-foreground inline-flex items-center gap-1.5 text-sm font-medium hover:underline">
          <ArrowLeft className="size-4" /> Back to editing
        </Link>

        {stage === "done" ? (
          <Card className="gap-5 p-7">
            <PartyPopper className="text-clay-ink size-9" aria-hidden />
            <div>
              <h1 className="heading text-4xl">Your invitation is live.</h1>
              <p className="text-muted-foreground mt-2">Send this link to your guests. Their replies come to you, and you can keep editing until the wedding.</p>
            </div>
            <div className="bg-muted flex items-center gap-2 rounded-lg border p-2 pl-3">
              <span className="min-w-0 flex-1 truncate font-medium">{url.replace(/^https?:\/\//, "")}</span>
              <Button size="sm" variant="outline" onClick={copy}>
                {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <a href={share} target="_blank" rel="noopener">
                  <MessageCircle /> Share on WhatsApp
                </a>
              </Button>
              <Button variant="outline" asChild>
                <Link href={`${base}/links/${p.siteId}`}>Guest links</Link>
              </Button>
              <Button variant="outline" asChild>
                <a href={url} target="_blank" rel="noopener">
                  <ExternalLink /> Open it
                </a>
              </Button>
              <Button variant="outline" asChild>
                <Link href={`${base}/rsvps/${p.siteId}`}>See replies</Link>
              </Button>
            </div>
            <p className="text-muted-foreground text-sm">We&apos;ve emailed you the link and a receipt.</p>
          </Card>
        ) : stage === "manual" ? (
          upi ? (
            <UpiPay siteId={p.siteId} price={net} url={url} upi={upi} email={f.email} claimRef={p.claimRef} askUs={askUs} onChangeLink={() => setStage("form")} onLive={(u) => { if (u) setUrl(u); setStage("done"); }} />
          ) : (
            <Card className="gap-5 p-7">
              <div>
                <h1 className="heading text-4xl">Almost there.</h1>
                <p className="text-muted-foreground mt-2">
                  Message us on WhatsApp and we&apos;ll send you the payment details for {rupee(net)}. We publish it as soon as the payment arrives, usually the same day, and email you when it&apos;s live.
                </p>
              </div>
              <div className="bg-muted rounded-lg border p-4 text-sm">
                <p className="font-medium">Your link will be</p>
                <p className="mt-1 break-all">{url.replace(/^https?:\/\//, "")}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild>
                  <a href={askUs} target="_blank" rel="noopener">
                    <MessageCircle /> Pay on WhatsApp
                  </a>
                </Button>
                <Button variant="outline" onClick={() => setStage("form")}>
                  Change the link
                </Button>
              </div>
            </Card>
          )
        ) : (
          <form onSubmit={pay} className="grid gap-6" noValidate>
            <div>
              <h1 className="heading text-[clamp(36px,5vw,52px)] leading-[1.02]">Publish your invitation</h1>
              <p className="text-muted-foreground mt-2">Choose your link, leave your details for the receipt, and pay once. {instant ? "It goes live straight away." : "It goes live once we've seen your payment, and we email you."}</p>
            </div>
            <Card className="gap-4 p-6">
              <h2 className="font-semibold">1. Your link</h2>
              <div className="grid gap-1.5">
                <Label htmlFor="slug">The address guests open</Label>
                <div className={cn("bg-card focus-within:ring-ring/50 flex items-center overflow-hidden rounded-md border focus-within:ring-[3px]", (errors.slug || !slugState.ok) && "border-destructive")}>
                  <span className="text-muted-foreground bg-muted flex h-11 items-center border-r px-3 text-sm whitespace-nowrap">{p.host}</span>
                  <input
                    id="slug"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-{2,}/g, "-").slice(0, 40))}
                    className="h-11 min-w-0 flex-1 bg-transparent px-3 text-base outline-none md:text-sm"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-describedby="slug-msg"
                  />
                </div>
                <p id="slug-msg" className={cn("flex items-center gap-1.5 text-xs", slugState.ok && !errors.slug ? "text-[#2F4A2E]" : "text-destructive")} role="status">
                  {slugState.checking ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : slugState.ok && !errors.slug ? (
                    <>
                      <Check className="size-3" /> Available
                    </>
                  ) : (
                    <>
                      <CircleAlert className="size-3" /> {errors.slug || slugState.problem}
                    </>
                  )}
                </p>
              </div>
            </Card>
            <Card className="gap-4 p-6">
              <h2 className="font-semibold">2. Your details</h2>
              {(
                [
                  ["name", "Your name", "text", "name"],
                  ["phone", "WhatsApp number", "tel", "tel"],
                  ["email", "Email, for the receipt and your link", "email", "email"],
                ] as const
              ).map(([k, label, type, ac]) => (
                <div key={k} className="grid gap-1.5">
                  <Label htmlFor={`p-${k}`}>{label}</Label>
                  <Input id={`p-${k}`} type={type} autoComplete={ac} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-invalid={!!errors[k]} />
                  {errors[k] ? <p className="text-destructive text-xs">{errors[k]}</p> : null}
                </div>
              ))}
            </Card>
            <Card className="gap-4 p-6">
              <div>
                <h2 className="font-semibold">3. Anything extra? (optional)</h2>
                <p className="text-muted-foreground mt-1 text-sm">Every plan already has 3 guest links that show different functions to different guests.</p>
              </div>
              <AddonPicker prices={p.prices} initial={p.addons} onChange={setAddons} mode="publish" coupon={coupon} />
            </Card>
            <Card className="gap-3 p-6">
              <Label htmlFor="p-code" className="font-semibold">Discount or gift card code (optional)</Label>
              <Input id="p-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="CODE-XXXXXX" autoCapitalize="characters" autoComplete="off" spellCheck={false} className="max-w-xs font-mono tracking-wider" aria-describedby="p-code-msg" />
              <p id="p-code-msg" role="status" className={cn("text-xs", coupon ? "text-[#2F4A2E]" : codeState === "bad" ? "text-destructive" : "text-muted-foreground")}>
                {coupon ? (
                  <><Check className="mr-1 inline size-3" />{coupon.from ? `A gift from ${coupon.from}. ${rupee(total - net)} is already paid.` : `${coupon.percent}% off applied`}</>
                ) : codeState === "checking" ? (
                  "Checking…"
                ) : codeState === "bad" ? (
                  "That code isn't valid, or it's been used already."
                ) : (
                  "A first-timer code, one from a gift box, or the code on a gift card someone sent you. One code per invitation."
                )}
              </p>
            </Card>
            <Card className="gap-4 p-6">
              <h2 className="font-semibold">4. Pay and publish</h2>
              {error ? (
                <p role="alert" className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm">
                  {error}
                </p>
              ) : null}
              <Button type="submit" size="lg" disabled={stage === "paying" || !slugState.ok}>
                {stage === "paying" ? <Loader2 className="animate-spin" /> : <Lock />} {net <= 0 ? "Publish, nothing to pay" : p.razorpay ? `Pay ${rupee(net)} and publish` : `Continue to pay ${rupee(net)}`}
              </Button>
              <p className="text-muted-foreground text-xs">
                {net <= 0
                  ? "Your invitation goes live straight away."
                  : p.razorpay
                  ? cur === "INR"
                    ? "UPI, cards and net banking through Razorpay."
                    : "Secure card payment through Razorpay."
                  : cur === "INR" && p.upi
                    ? "Pay by UPI from any app: Google Pay, PhonePe, Paytm or BHIM."
                    : "We send you the payment details on WhatsApp."}{" "}
                {net <= 0 ? null : "One-time payment, no subscription."}
              </p>
            </Card>
          </form>
        )}
      </div>

      <aside className="grid content-start gap-4">
        <div className="mx-auto h-[520px] w-[270px] overflow-hidden rounded-[36px] border-[9px] border-[#2a0a0e] bg-white shadow-[0_24px_50px_rgba(74,15,22,0.18)]">
          <iframe src={p.previewSrc} title={`Preview of ${p.names}`} className="pointer-events-none h-[740px] w-[384px] origin-top-left scale-[0.656] border-0" tabIndex={-1} />
        </div>
        <Card className="gap-3 p-5 text-sm">
          <p className="font-semibold">{p.names}</p>
          <ul className="grid gap-2">
            {[instant ? "Live straight after payment" : "Live once we've seen your payment", "Edit any time until the wedding", "RSVP list you can download", "Hidden from Google, open to anyone with the link"].map((t) => (
              <li key={t} className="flex gap-2">
                <Check className="text-sage mt-0.5 size-4 flex-none" strokeWidth={2.4} aria-hidden />
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-1 grid gap-1.5 border-t pt-3">
            <p className="flex items-baseline justify-between gap-3">
              <span>Invitation</span>
              <span className="lining-nums">
                {p.prices.was > p.prices.base ? <s className="text-muted-foreground mr-1.5">{rupee(p.prices.was)}</s> : null}
                {rupee(p.prices.base)}
              </span>
            </p>
            {addons.map((a) => (
              <p key={a} className="text-muted-foreground flex items-baseline justify-between gap-3">
                <span>{ADDONS.find((x) => x.id === a)?.title}</span>
                <span className="text-foreground lining-nums">{rupee(p.prices[a])}</span>
              </p>
            ))}
          </div>
          {coupon ? (
            <p className="text-primary flex items-baseline justify-between gap-3">
              <span>
                {coupon.code} · {coupon.from ? `gift from ${coupon.from}` : `${coupon.percent}% off`}
              </span>
              <span className="lining-nums">-{rupee(Math.round((total - net) * 100) / 100)}</span>
            </p>
          ) : null}
          <p className="flex items-baseline justify-between border-t pt-3">
            <span>Total</span>
            <span className="heading text-2xl font-semibold lining-nums">{rupee(net)}</span>
          </p>
        </Card>
      </aside>
    </div>
  );
}

const inr = (n: number) => money(n, "INR");

/* Paying by UPI to the studio's own account: on a computer a QR with the amount filled in; on a phone
   a button that opens the UPI app, with the ID and amount to copy if the app refuses the link. Then the transaction ID. */
function UpiPay({
  siteId,
  price,
  url,
  upi,
  email,
  claimRef,
  askUs,
  onChangeLink,
  onLive,
}: {
  siteId: string;
  price: number;
  url: string;
  upi: NonNullable<Props["upi"]>;
  email: string;
  claimRef: string;
  askUs: string;
  onChangeLink: () => void;
  onLive: (url: string) => void;
}) {
  const [ref, setRef] = React.useState("");
  const [claimed, setClaimed] = React.useState(claimRef);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  // Once we mark it paid, this page shows the live link by itself.
  const live = React.useRef(onLive);
  live.current = onLive;
  React.useEffect(() => {
    let off = false;
    const look = async () => {
      if (document.hidden) return;
      const r = await fetch(`/api/build/sites/${siteId}/claim`).catch(() => null);
      const j = r?.ok ? await r.json().catch(() => null) : null;
      if (!off && j?.paid) live.current(j.url);
    };
    const id = setInterval(look, 20_000);
    document.addEventListener("visibilitychange", look);
    return () => {
      off = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", look);
    };
  }, [siteId]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await fetch(`/api/build/sites/${siteId}/claim`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ref }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : { error: "You seem to be offline. Check your connection and try again." };
    setBusy(false);
    if (!r?.ok || !j.ok) return setError(j.error || "Something went wrong. Please try again.");
    if (j.paid) {
      try {
        sessionStorage.setItem(justPaidKey(siteId), "1");
      } catch {}
      return window.location.reload();
    }
    setClaimed(ref.trim());
  };
  const had = React.useRef(claimed);
  React.useEffect(() => {
    if (had.current !== claimed) toTop();
    had.current = claimed;
  }, [claimed]);
  if (claimed)
    return (
      <Card className="gap-5 p-7">
        <Check className="text-clay-ink size-9" aria-hidden />
        <div>
          <h1 className="heading text-4xl">Thank you!</h1>
          <p className="text-muted-foreground mt-2">
            We&apos;ve got your transaction ID ({claimed}). As soon as we see the payment, usually the same day, your invitation goes live at the link below and we email {email || "you"}. You can close this page, or keep it open and it changes when you&apos;re live.
          </p>
        </div>
        <div className="bg-muted rounded-lg border p-4 text-sm">
          <p className="font-medium">Your link</p>
          <p className="mt-1 break-all">{url.replace(/^https?:\/\//, "")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <a href={askUs} target="_blank" rel="noopener">
              <MessageCircle /> Send us the screenshot on WhatsApp
            </a>
          </Button>
          <Button variant="ghost" onClick={() => setClaimed("")}>
            Wrong transaction ID?
          </Button>
        </div>
      </Card>
    );
  const qr = <div className="mx-auto w-52 rounded-xl border bg-white p-2 shadow-sm sm:mx-0 [&_svg]:block [&_svg]:h-auto [&_svg]:w-full" role="img" aria-label={`UPI QR code to pay ${inr(price)} to ${upi.name || upi.id}`} dangerouslySetInnerHTML={{ __html: upi.qr }} />;
  const details = (
    <dl className="grid gap-3 text-sm">
      {upi.name ? (
        <div>
          <dt className="text-muted-foreground">Pay to</dt>
          <dd className="font-medium">{upi.name}</dd>
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-3 sm:justify-start">
        <div className="min-w-0">
          <dt className="text-muted-foreground">UPI ID</dt>
          <dd className="font-medium break-all">{upi.id}</dd>
        </div>
        <CopyButton text={upi.id} what="UPI ID" />
      </div>
      <div className="flex items-center justify-between gap-3 sm:justify-start">
        <div>
          <dt className="text-muted-foreground">Amount</dt>
          <dd className="heading text-2xl font-semibold lining-nums">{inr(price)}</dd>
        </div>
        <CopyButton text={String(price)} what="amount" />
      </div>
    </dl>
  );
  return (
    <Card className="gap-6 p-7">
      <div>
        <h1 className="heading text-4xl">Pay {inr(price)} by UPI</h1>
        <p className="text-muted-foreground mt-2 hidden sm:block">Scan the code with any UPI app. The amount is already filled in.</p>
        <p className="text-muted-foreground mt-2 sm:hidden">Pay from your UPI app, then come back here with the transaction ID.</p>
      </div>
      <div className="hidden items-center gap-6 sm:grid sm:grid-cols-[208px_1fr]">
        {qr}
        {details}
      </div>
      <div className="grid gap-5 sm:hidden">
        <Button asChild size="lg" className="w-full">
          <a href={upi.uri}>
            <Smartphone /> Pay {inr(price)} with a UPI app
          </a>
        </Button>
        <div className="grid gap-4 border-t pt-5">
          <p className="text-sm">If the app doesn&apos;t open, or it stops the payment, send the amount to this UPI ID yourself.</p>
          {details}
        </div>
        <details className="border-t pt-4 text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-4">Paying from another phone? Show the QR code</summary>
          <div className="mt-3 grid gap-3">
            {qr}
            <p className="text-muted-foreground">Scan it from this screen. A screenshot may not work, because UPI apps limit payments from saved pictures.</p>
          </div>
        </details>
      </div>
      <form onSubmit={submit} className="grid gap-3 border-t pt-5" noValidate>
        <div className="grid gap-1.5">
          <Label htmlFor="utr">After paying, enter the UPI transaction ID (UTR)</Label>
          <Input id="utr" value={ref} onChange={(e) => setRef(e.target.value)} inputMode="numeric" autoComplete="off" placeholder="12-digit number" aria-invalid={!!error} />
          {error ? <p className="text-destructive text-xs">{error}</p> : <p className="text-muted-foreground text-xs">You&apos;ll find it in the payment&apos;s details in Google Pay, PhonePe or Paytm.</p>}
        </div>
        <Button type="submit" disabled={busy || ref.trim().length < 6}>
          {busy ? <Loader2 className="animate-spin" /> : null} I&apos;ve paid
        </Button>
      </form>
      <p className="text-muted-foreground text-sm">
        Your link will be <span className="text-foreground font-medium break-all">{url.replace(/^https?:\/\//, "")}</span>.{" "}
        <button type="button" onClick={onChangeLink} className="underline underline-offset-4">
          Change it
        </button>
        {" · "}
        <a href={askUs} target="_blank" rel="noopener" className="underline underline-offset-4">
          Questions? WhatsApp us
        </a>
      </p>
    </Card>
  );
}

function CopyButton({ text, what }: { text: string; what: string }) {
  const [copied, setCopied] = React.useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };
  return (
    <Button type="button" size="sm" variant="outline" className="h-11 flex-none sm:h-8" onClick={copy} aria-label={copied ? "Copied" : `Copy the ${what}`}>
      {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
    </Button>
  );
}
