"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const PAGES = {
  en: { names: "Anna & Joel", line: "Together with their families", ask: "request the pleasure of your company", date: "Saturday, 9 January 2027", place: "St. Mary's Church, Kottayam" },
  ml: { names: "അന്നയും ജോയലും", line: "കുടുംബാംഗങ്ങളോടൊപ്പം", ask: "നിങ്ങളുടെ സാന്നിധ്യം സ്നേഹപൂർവം ക്ഷണിക്കുന്നു", date: "2027 ജനുവരി 9, ശനിയാഴ്ച", place: "സെന്റ് മേരീസ് പള്ളി, കോട്ടയം" },
} as const;
type L = keyof typeof PAGES;

/* A small invitation that switches between English and Malayalam, the way guests see it with the
   second-language extra. It flips by itself until someone taps the switch. */
export function LangDemo({ en, ml }: { en: string; ml: string }) {
  const [lang, setLang] = React.useState<L>("en");
  const [out, setOut] = React.useState(false);
  const [auto, setAuto] = React.useState(true);
  const now = React.useRef<L>("en");
  const go = React.useCallback((l: L) => {
    setOut(true);
    now.current = l;
    setTimeout(() => {
      setLang(l);
      setOut(false);
    }, 380);
  }, []);
  React.useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => go(now.current === "en" ? "ml" : "en"), 3400);
    return () => clearInterval(id);
  }, [auto, go]);
  const p = PAGES[lang];
  return (
    <div className="relative mx-auto w-full max-w-[360px] border border-[#e2d6c8] bg-[#fffdf9] px-7 pt-6 pb-9 text-center shadow-[0_24px_60px_rgba(58,13,18,0.10)]">
      <div role="radiogroup" aria-label="Language" className="mx-auto inline-flex border border-[#dccfc0] text-[11px] font-semibold tracking-[0.14em] uppercase">
        {(["en", "ml"] as const).map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={lang === l}
            onClick={() => (setAuto(false), go(l))}
            className={cn("px-3.5 py-1.5 transition-colors", lang === l ? "bg-foreground text-[#fbf8f3]" : "hover:bg-[#f3ece3]")}
          >
            {l === "en" ? en : ml}
          </button>
        ))}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/media/opt/seal-96.webp" alt="" aria-hidden width={44} height={44} className="mx-auto mt-6 size-11 drop-shadow-[0_3px_5px_rgba(74,15,22,0.3)]" />
      <div className="lang-swap" data-out={out} lang={lang}>
        <p className="text-muted-foreground mt-5 text-[13px] tracking-[0.12em] uppercase">{p.line}</p>
        <p className={cn("heading mt-3 leading-[1.05]", lang === "ml" ? "text-[34px]" : "text-[44px]")}>{p.names}</p>
        <p className="text-muted-foreground mt-3 text-[15px] italic">{p.ask}</p>
        <div className="mx-auto my-5 h-px w-16 bg-[#d9c6ae]" aria-hidden />
        <p className="text-[15px] font-medium">{p.date}</p>
        <p className="text-muted-foreground mt-1 text-sm">{p.place}</p>
      </div>
    </div>
  );
}
