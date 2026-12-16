"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown } from "lucide-react";
import { useLocale, useT } from "@/components/builder/base";
import { CURRENCIES, CURRENCY_INFO, type Currency } from "@/lib/money";
import { LANGS, LANG_INFO, type Lang } from "@/lib/i18n/builder";

const YEAR = 60 * 60 * 24 * 365;
const setCookie = (name: string, value: string) => {
  document.cookie = `${name}=${value}; path=/; max-age=${YEAR}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
};

/** A button with a list under it. Closes on a pick, a click outside or Escape. */
function Menu({ label, button, children }: { label: string; button: React.ReactNode; children: (close: () => void) => React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="hover:bg-accent text-foreground/80 inline-flex h-9 items-center gap-1.5 px-2 text-[13px] font-medium tracking-wide transition-colors max-sm:px-1.5 max-sm:text-[12px]"
      >
        {button}
        <ChevronDown className="size-3.5 opacity-60 max-sm:hidden" aria-hidden />
      </button>
      {open ? (
        <div role="listbox" aria-label={label} className="bg-background absolute right-0 z-50 mt-1 max-h-[70vh] w-60 overflow-y-auto border py-1 shadow-lg">
          {children(() => setOpen(false))}
        </div>
      ) : null}
    </div>
  );
}

function Option({ on, onPick, children }: { on: boolean; onPick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" role="option" aria-selected={on} onClick={onPick} className={`hover:bg-accent flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm ${on ? "font-semibold" : ""}`}>
      {children}
      {on ? <Check className="ml-auto size-4" aria-hidden /> : null}
    </button>
  );
}

/** Currency and language pickers for the builder header. */
export function LocaleMenu() {
  const { lang, cur, root } = useLocale();
  const t = useT();
  const router = useRouter();

  const pickCurrency = (c: Currency) => {
    setCookie("twic_cur", c);
    router.refresh();
  };

  const pickLang = (l: Lang) => {
    setCookie("twic_lang", l);
    // Same page in the new language: swap the /de part of the address.
    const path = location.pathname;
    const inner = root && path.startsWith(root) ? path.slice(root.length) : path;
    const rest = inner.replace(new RegExp(`^/(${LANGS.filter((x) => x !== "en").join("|")})(?=/|$)`), "") || "/";
    const prefix = `${root}${l === "en" ? "" : `/${l}`}`;
    const next = rest === "/" ? prefix || "/" : prefix + rest;
    location.assign(next + location.search + location.hash);
  };

  return (
    <div className="flex items-center">
      <Menu label={t("currency")} button={<><span aria-hidden className="max-sm:hidden">{CURRENCY_INFO[cur].flag}</span>{cur}</>}>
        {(close) =>
          CURRENCIES.map((c) => (
            <Option key={c} on={c === cur} onPick={() => (close(), pickCurrency(c))}>
              <span aria-hidden>{CURRENCY_INFO[c].flag}</span>
              <span className="w-10 font-medium">{c}</span>
              <span className="text-muted-foreground truncate text-xs">{CURRENCY_INFO[c].name}</span>
            </Option>
          ))
        }
      </Menu>
      <Menu label={t("language")} button={<><span aria-hidden className="max-sm:hidden">{LANG_INFO[lang].flag}</span><span className="max-sm:hidden">{LANG_INFO[lang].name}</span><span className="sm:hidden">{lang.toUpperCase()}</span></>}>
        {(close) =>
          LANGS.map((l) => (
            <Option key={l} on={l === lang} onPick={() => (close(), pickLang(l))}>
              <span aria-hidden>{LANG_INFO[l].flag}</span>
              <span lang={l}>{LANG_INFO[l].name}</span>
            </Option>
          ))
        }
      </Menu>
    </div>
  );
}
