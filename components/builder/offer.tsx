"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Copy, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useBase, useLocale, useT } from "@/components/builder/base";
import { cn } from "@/lib/utils";
import { FIRST_OFFER_PERCENT, type CodeInfo } from "@/lib/money";

type Saved = CodeInfo | null;

/* The first-timer offer: a strip above the header. "Get my code" opens three short screens:
   names, WhatsApp and email → wedding date (optional) → the code. */
export function OfferBar({ on, saved }: { on: boolean; saved: Saved }) {
  const t = useT();
  const [open, setOpen] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  if (!on && !saved) return null;
  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };
  return (
    <div className="bg-primary text-primary-foreground relative z-40">
      <div className="mx-auto flex min-h-10 max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-[13px] tracking-wide">
        {saved ? (
          <>
            <span>{saved.from ? t("biz_saved", { from: saved.from, code: saved.code }) : t("offer_saved", { code: saved.code, p: saved.percent })}</span>
            <button type="button" onClick={() => copy(saved.code)} className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-[0.16em] uppercase underline-offset-4 hover:underline">
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied ? t("copied") : t("copy")}
            </button>
          </>
        ) : (
          <>
            <span>{t("offer_bar", { p: FIRST_OFFER_PERCENT })}</span>
            <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-[0.18em] uppercase underline underline-offset-4 decoration-white/40 hover:decoration-white">
              {t("offer_cta")} <ArrowRight className="size-3.5" />
            </button>
          </>
        )}
      </div>
      <OfferDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

const field = "h-12 w-full border border-[#dccfc0] bg-white px-3.5 text-base outline-none transition-colors focus:border-foreground/70 aria-[invalid=true]:border-destructive";
const label = "text-muted-foreground mb-1.5 block text-[11px] font-medium tracking-[0.16em] uppercase";
const primary = "bg-foreground text-background hover:bg-foreground/90 inline-flex h-12 w-full items-center justify-center gap-2 text-[13px] font-semibold tracking-[0.16em] uppercase transition-colors disabled:opacity-60";

export function OfferDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useT();
  const base = useBase();
  const { cur } = useLocale();
  const router = useRouter();
  const [step, setStep] = React.useState<"details" | "date" | "code">("details");
  const [f, setF] = React.useState({ names: "", phone: "", email: "" });
  const [date, setDate] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [code, setCode] = React.useState<{ code: string; percent: number } | null>(null);
  const [copied, setCopied] = React.useState(false);

  const send = async (body: unknown) => {
    const r = await fetch("/api/build/offer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    return { r, j: r ? await r.json().catch(() => ({})) : {} };
  };

  const details = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (f.names.trim().length < 3) errs.names = t("err_names");
    if (f.phone.replace(/\D/g, "").length < 10) errs.phone = t("err_phone");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) errs.email = t("err_email");
    setErrors(errs);
    setError("");
    if (Object.keys(errs).length) return;
    setBusy(true);
    const { r, j } = await send(f);
    setBusy(false);
    if (!r?.ok || !j.ok) {
      if (j.errors) setErrors(Object.fromEntries(Object.keys(j.errors).map((k) => [k, t(`err_${k}` as "err_names")])));
      else setError(t("err_generic"));
      return;
    }
    setCode({ code: j.code, percent: j.percent });
    setStep("date");
  };

  const reveal = async (withDate: boolean) => {
    if (withDate && date && code) {
      setBusy(true);
      await send({ code: code.code, date });
      setBusy(false);
    }
    setStep("code");
    router.refresh(); // the page picks up the saved code (prices "with your code")
  };

  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const today = new Date().toISOString().slice(0, 10);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="atelier-dialog max-w-[440px] gap-0 rounded-none border-[#e6dccf] bg-[#fbf8f3] p-0 sm:max-w-[440px]">
        <div className="flex gap-1.5 px-7 pt-7" aria-hidden>
          {["details", "date", "code"].map((s, i) => (
            <span key={s} className={cn("h-0.5 flex-1 transition-colors", ["details", "date", "code"].indexOf(step) >= i ? "bg-foreground/70" : "bg-[#e2d6c8]")} />
          ))}
        </div>
        {step === "details" ? (
          <form onSubmit={details} className="grid gap-5 p-7 pt-6" noValidate>
            <div>
              <DialogTitle className="heading text-[32px] leading-[1.05] font-light">{t("offer_title", { p: FIRST_OFFER_PERCENT })}</DialogTitle>
              <DialogDescription className="text-muted-foreground mt-2 text-[15px]">{t("offer_text")}</DialogDescription>
            </div>
            <div>
              <label htmlFor="o-names" className={label}>
                {t("f_names")}
              </label>
              <input id="o-names" className={field} value={f.names} onChange={(e) => setF({ ...f, names: e.target.value })} placeholder={t("f_names_ph")} autoComplete="off" aria-invalid={!!errors.names} />
              {errors.names ? <p className="text-destructive mt-1 text-xs">{errors.names}</p> : null}
            </div>
            <div>
              <label htmlFor="o-phone" className={label}>
                {t("f_phone")}
              </label>
              <input id="o-phone" className={field} type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder={cur === "INR" ? "+91 98765 43210" : "+44 7700 900123"} aria-invalid={!!errors.phone} />
              {errors.phone ? <p className="text-destructive mt-1 text-xs">{errors.phone}</p> : null}
            </div>
            <div>
              <label htmlFor="o-email" className={label}>
                {t("f_email")}
              </label>
              <input id="o-email" className={field} type="email" inputMode="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="you@example.com" aria-invalid={!!errors.email} />
              {errors.email ? <p className="text-destructive mt-1 text-xs">{errors.email}</p> : null}
            </div>
            {error ? (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            ) : null}
            <button type="submit" className={primary} disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : null} {t("next")}
            </button>
            <p className="text-muted-foreground -mt-1 text-center text-xs">{t("offer_fine")}</p>
          </form>
        ) : step === "date" ? (
          <div className="grid gap-5 p-7 pt-6">
            <div>
              <DialogTitle className="heading text-[32px] leading-[1.05] font-light">{t("date_title")}</DialogTitle>
              <DialogDescription className="text-muted-foreground mt-2 text-[15px]">{t("date_text")}</DialogDescription>
            </div>
            <div>
              <label htmlFor="o-date" className={label}>
                {t("date_label")}
              </label>
              <input id="o-date" type="date" min={today} className={field} value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <button type="button" className={primary} disabled={busy} onClick={() => reveal(true)}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : null} {t("show_code")}
            </button>
            <button type="button" onClick={() => reveal(false)} className="text-muted-foreground -mt-1 text-center text-[12px] font-medium tracking-[0.16em] uppercase hover:underline">
              {t("skip")}
            </button>
          </div>
        ) : (
          <div className="grid gap-5 p-7 pt-6 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/opt/seal-96.webp" alt="" aria-hidden width={56} height={56} className="offer-seal mx-auto size-14 drop-shadow-[0_3px_5px_rgba(74,15,22,0.3)]" />
            <div>
              <DialogTitle className="heading text-[32px] leading-[1.05] font-light">{t("code_title")}</DialogTitle>
              <DialogDescription className="text-muted-foreground mx-auto mt-2 max-w-[34ch] text-[15px]">{t("code_text", { p: code?.percent ?? FIRST_OFFER_PERCENT })}</DialogDescription>
            </div>
            <div className="offer-code mx-auto flex items-center gap-3 border border-dashed border-[#bfa98f] bg-white px-5 py-3.5">
              <span className="font-mono text-2xl font-semibold tracking-[0.12em]">{code?.code}</span>
              <button type="button" onClick={copy} aria-label={t("copy")} className="text-muted-foreground hover:text-foreground">
                {copied ? <Check className="size-5" /> : <Copy className="size-5" />}
              </button>
            </div>
            <a href={`${base}/#designs`} onClick={() => onOpenChange(false)} className={primary}>
              {t("browse")} <ArrowRight className="size-4" />
            </a>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
