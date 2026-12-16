"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useBase, useLocale, useT } from "@/components/builder/base";
import { GoogleButton, inAppBrowser, post } from "@/components/builder/google";
import type { Key } from "@/lib/i18n/builder";

const ERR: Record<string, Key> = { email: "err_email", code: "err_code", code_old: "err_code_old", wait: "err_wait", send: "err_send", google: "err_google" };
const field = "h-12 w-full rounded-[4px] border border-[#cfc4b8] bg-white px-3.5 text-base outline-none transition-shadow focus:border-[#4A0F16] focus:ring-[3px] focus:ring-[#4A0F16]/12 aria-invalid:border-destructive";
const main = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-[4px] bg-[#4A0F16] text-[15px] font-semibold text-[#FBF8F3] transition-colors hover:bg-[#6b1420] disabled:opacity-60";
const link = "text-foreground font-semibold underline underline-offset-4";

export function LoginCard({ signup, clientId, next }: { signup?: boolean; clientId: string; next: string }) {
  const t = useT();
  const base = useBase();
  const { lang } = useLocale();
  const [step, setStep] = React.useState<"start" | "code">("start");
  const [email, setEmail] = React.useState("");
  const [code, setCode] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [again, setAgain] = React.useState(false);
  const [google, setGoogle] = React.useState(!!clientId);
  React.useEffect(() => {
    if (inAppBrowser()) setGoogle(false);
  }, []);

  const run = async (path: string, body: object, then: () => void) => {
    setBusy(true);
    setError("");
    const r = await post(path, { ...body, lang });
    if (r.ok) return then();
    setBusy(false);
    setError(t(ERR[r.error || ""] ?? "err_generic"));
  };
  const enter = () => location.assign(next);
  const sendCode = () =>
    run("code", { email }, () => {
      setBusy(false);
      setAgain(step === "code");
      setCode("");
      setStep("code");
    });
  const other = (path: string) => `${base}/${path}${next === `${base}/mine` ? "" : `?next=${encodeURIComponent(next)}`}`;
  const message = error ? (
    <p role="alert" className="text-destructive text-sm">
      {error}
    </p>
  ) : null;

  if (step === "code")
    return (
      <form
        className="grid gap-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void run("verify", { email, code }, enter);
        }}
      >
        <p className="text-muted-foreground text-center text-[15px] text-pretty [overflow-wrap:anywhere]" role="status">
          {t("code_sent", { email })}
        </p>
        <label htmlFor="l-code" className="sr-only">
          {t("code_label")}
        </label>
        <input id="l-code" autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, ""))} aria-invalid={!!error} placeholder="000000" className={`${field} h-14 pl-[calc(0.875rem+0.35em)] text-center text-2xl tracking-[0.35em] tabular-nums lining-nums placeholder:text-[#d9cfc4]`} />
        {message}
        <button type="submit" disabled={busy} className={main}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null} {t(signup ? "sign_up" : "nav_login")}
        </button>
        <p className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-4 text-sm">
          <button type="button" disabled={busy} onClick={() => void sendCode()} className="min-h-11 underline underline-offset-4">
            {t(again ? "code_resent" : "code_resend")}
          </button>
          <button
            type="button"
            onClick={() => {
              setStep("start");
              setError("");
            }}
            className="min-h-11 underline underline-offset-4"
          >
            {t("code_other")}
          </button>
        </p>
      </form>
    );

  return (
    <div className="grid gap-5">
      {google ? (
        <>
          <GoogleButton clientId={clientId} signup={signup} onFail={() => setGoogle(false)} onCredential={(credential) => void run("google", { credential }, enter)} />
          <div className="text-muted-foreground flex items-center gap-4 text-[13px] uppercase" aria-hidden>
            <span className="h-px flex-1 bg-[#e3d9cd]" />
            {t("or")}
            <span className="h-px flex-1 bg-[#e3d9cd]" />
          </div>
        </>
      ) : null}
      <form
        className="grid gap-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void sendCode();
        }}
      >
        <div className="grid gap-1.5 text-left">
          <label htmlFor="l-email" className="text-sm font-medium">
            {t("login_email")}
            <span aria-hidden>*</span>
          </label>
          <input id="l-email" type="email" required inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} className={field} />
        </div>
        {message}
        <button type="submit" disabled={busy} className={main}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null} {t("next")}
        </button>
      </form>
      <p className="text-muted-foreground text-center text-[15px]">
        {t(signup ? "have_account" : "no_account")}{" "}
        <Link href={other(signup ? "login" : "signup")} className={link}>
          {t(signup ? "nav_login" : "sign_up")}
        </Link>
      </p>
    </div>
  );
}
