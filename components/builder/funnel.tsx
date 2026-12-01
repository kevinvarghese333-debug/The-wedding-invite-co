"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocale, useT } from "@/components/builder/base";
import { OFFERED, isOffered, totalFor, type AddonId, type Prices } from "@/lib/builder/addons";
import { afterCoupon, money } from "@/lib/money";
import type { Key } from "@/lib/i18n/builder";

/* The add-ons as checkable rows, with the total. Hidden inputs carry the choice in a form.
   With a first-timer code, the total shows what's left after it. */
export function AddonPicker({
  prices,
  initial = [],
  onChange,
  mode,
  coupon,
}: {
  prices: Prices;
  initial?: AddonId[];
  onChange?: (a: AddonId[]) => void;
  mode: "design" | "publish";
  coupon?: { code: string; percent: number } | null;
}) {
  const t = useT();
  const { lang } = useLocale();
  const m = (n: number) => money(n, prices.cur, lang);
  const [picked, setPicked] = React.useState<AddonId[]>(initial.filter(isOffered));
  const toggle = (id: AddonId) => {
    const next = picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id];
    setPicked(next);
    onChange?.(next);
  };
  const total = totalFor(prices, picked);
  const net = coupon ? afterCoupon(total, coupon.percent, prices.cur) : total;
  return (
    <div className="grid gap-2">
      {OFFERED.map((a) => {
        const on = picked.includes(a.id);
        return (
          <label
            key={a.id}
            className={cn("flex cursor-pointer items-start gap-3.5 border bg-white/70 px-4 py-3.5 transition-colors", on ? "border-foreground/70 bg-white" : "border-[#e6dccf] hover:border-[#cbb9a4]")}
          >
            <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(a.id)} />
            <span className={cn("mt-0.5 grid size-5 flex-none place-items-center border transition-colors", on ? "border-foreground bg-foreground text-background" : "border-[#bfae99]")} aria-hidden>
              {on ? <Check className="size-3.5" strokeWidth={3} /> : null}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium">{t(`a_${a.id}` as Key)}</span>
              <span className="text-muted-foreground mt-0.5 block text-[13px] leading-snug">{t(`a_${a.id}_d` as Key)}</span>
              {a.team ? <span className="text-clay-ink mt-1.5 inline-block text-[10.5px] font-semibold tracking-[0.14em] uppercase">{t("by_team")}</span> : null}
            </span>
            <span className={cn("text-[15px] font-medium lining-nums", a.from ? "max-w-[5rem] text-right leading-snug" : "whitespace-nowrap")}>{a.from ? t("onwards", { price: m(prices[a.id]) }) : `+${m(prices[a.id])}`}</span>
          </label>
        );
      })}
      {picked.map((id) => (
        <input key={id} type="hidden" name="addons" value={id} />
      ))}
      <div className="mt-3 grid gap-1.5 border-t border-[#e6dccf] pt-4">
        {mode === "design" ? (
          <>
            <p className="flex items-baseline justify-between gap-4">
              <span className="text-muted-foreground text-[11.5px] font-medium tracking-[0.16em] uppercase">{t("due_today")}</span>
              <span className="heading text-3xl font-medium">{t("free")}</span>
            </p>
            <p className="text-muted-foreground flex items-baseline justify-between gap-4 text-sm">
              <span>{t("when_publish")}</span>
              <span className={cn("font-medium lining-nums", coupon ? "line-through" : "text-foreground")}>{m(total)}</span>
            </p>
            {coupon ? (
              <p className="text-primary flex items-baseline justify-between gap-4 text-sm">
                <span>{t("with_code", { code: coupon.code })}</span>
                <span className="font-semibold lining-nums">{m(net)}</span>
              </p>
            ) : null}
          </>
        ) : (
          <>
            {coupon ? (
              <p className="text-primary flex items-baseline justify-between gap-4 text-sm">
                <span>{t("with_code", { code: coupon.code })}</span>
                <span className="font-semibold lining-nums">-{m(Math.round((total - net) * 100) / 100)}</span>
              </p>
            ) : null}
            <p className="flex items-baseline justify-between gap-4">
              <span className="text-muted-foreground">Total</span>
              <span className="heading text-4xl font-medium lining-nums">{m(net)}</span>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
