"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/builder/base";

/* Google's own "Continue with Google" button and its one-tap box (top right on a computer, bottom of the screen on a phone).
   Google's script loads only on pages that use one of them. What Google hands back is checked on our server. */

type Credential = { credential: string };
type GoogleId = {
  initialize: (o: Record<string, unknown>) => void;
  renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
  prompt: () => void;
  cancel: () => void;
};
declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleId } };
  }
}

let script: Promise<GoogleId> | null = null;
let receive: (c: Credential) => void = () => {};

function load(clientId: string, lang: string) {
  script ??= new Promise<GoogleId>((ok, fail) => {
    const s = document.createElement("script");
    s.src = `https://accounts.google.com/gsi/client?hl=${lang}`;
    s.async = true;
    s.onload = () => {
      const id = window.google?.accounts?.id;
      if (!id) return fail(new Error("Google didn't load"));
      id.initialize({ client_id: clientId, callback: (c: Credential) => receive(c), auto_select: false, cancel_on_tap_outside: false, itp_support: true, use_fedcm_for_prompt: true });
      ok(id);
    };
    s.onerror = () => {
      script = null;
      fail(new Error("Google didn't load"));
    };
    document.head.append(s);
  });
  return script;
}

/** Google refuses to log people in inside the small browsers of Instagram, Facebook and the like. There we offer the email code. */
export const inAppBrowser = () => /Instagram|FBAN|FBAV|FB_IAB|Line\/|Snapchat|Pinterest|LinkedInApp|; wv\)/i.test(navigator.userAgent);

export const post = async (path: string, body: object) => {
  const r = await fetch(`/api/build/account/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const j = await r?.json().catch(() => null);
  return (j ?? { ok: false, error: "generic" }) as { ok: boolean; error?: string };
};

export function GoogleButton({ clientId, signup, onCredential, onFail }: { clientId: string; signup?: boolean; onCredential: (c: string) => void; onFail: () => void }) {
  const box = React.useRef<HTMLDivElement>(null);
  const { lang } = useLocale();
  const done = React.useRef(onCredential);
  const failed = React.useRef(onFail);
  done.current = onCredential;
  failed.current = onFail;
  React.useEffect(() => {
    let gone = false;
    load(clientId, lang)
      .then((id) => {
        if (gone || !box.current) return;
        receive = (c) => done.current(c.credential);
        box.current.replaceChildren();
        id.renderButton(box.current, { type: "standard", theme: "outline", size: "large", shape: "rectangular", text: signup ? "signup_with" : "continue_with", logo_alignment: "left", width: Math.min(400, Math.floor(box.current.offsetWidth)) });
        id.prompt();
      })
      .catch(() => !gone && failed.current());
    return () => {
      gone = true;
      window.google?.accounts?.id?.cancel();
    };
  }, [clientId, lang, signup]);
  // Keeps its place while Google draws the button, so nothing under it jumps.
  return <div ref={box} className="flex min-h-[44px] w-full justify-center [color-scheme:light]" />;
}

/** The one-tap box on the builder's own pages. On phones it would cover the page, so there it only shows where they came to log in. */
export function OneTap({ clientId, anyScreen }: { clientId: string; anyScreen?: boolean }) {
  const { lang } = useLocale();
  const router = useRouter();
  React.useEffect(() => {
    if (inAppBrowser() || (!anyScreen && window.innerWidth < 900)) return;
    let gone = false;
    const t = setTimeout(() => {
      load(clientId, lang)
        .then((id) => {
          if (gone) return;
          receive = async (c) => {
            if ((await post("google", { credential: c.credential })).ok) router.refresh();
          };
          id.prompt();
        })
        .catch(() => {});
    }, 1500);
    return () => {
      gone = true;
      clearTimeout(t);
      window.google?.accounts?.id?.cancel();
    };
  }, [clientId, lang, anyScreen, router]);
  return null;
}
