"use client";

import * as React from "react";
import { ArrowRight, Lock } from "lucide-react";
import { useLocale, useT } from "@/components/builder/base";
import { AddonPicker } from "@/components/builder/funnel";
import { PriceTag } from "@/components/builder/price-tag";
import { OCCASIONS, money, type Occasion } from "@/lib/money";
import type { Prices } from "@/lib/builder/addons";
import { cn } from "@/lib/utils";

/* The right-hand side of a design's page, inside its "Create" form: the price for the chosen occasion,
   what it's for, what's included (passed in as children), the extras and the big button. */
export function DesignOrder({
  pricesBy,
  initial,
  coupon,
  payLine,
  children,
}: {
  pricesBy: Record<Occasion, Prices>;
  initial: Occasion;
  coupon: { code: string; percent: number } | null;
  payLine: string;
  children: React.ReactNode;
}) {
  const t = useT();
  const { lang } = useLocale();
  const [occ, setOcc] = React.useState<Occasion>(initial);
  const pr = pricesBy[occ];
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 border-y border-[#e2d6c8] py-5">
        <div>
          <p className="at-label">{t("when_publish")}</p>
          <PriceTag base={pr.base} was={pr.was} cur={pr.cur} lang={lang} size="lg" className="mt-2" />
        </div>
        <p className="text-muted-foreground max-w-[18rem] text-sm">{t("create_note")}</p>
      </div>

      <fieldset>
        <legend className="at-label">{t("d_for")}</legend>
        <input type="hidden" name="occasion" value={occ} />
        <div role="radiogroup" aria-label={t("d_for")} className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {OCCASIONS.map((o) => (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={occ === o}
              onClick={() => setOcc(o)}
              className={cn(
                "border px-3 py-2.5 text-left transition-colors",
                occ === o ? "border-foreground bg-white" : "border-[#e2d6c8] bg-white/50 hover:border-[#bfa98f]",
              )}
            >
              <span className="block text-[13px] font-semibold tracking-[0.08em] uppercase">{t.tag(o)}</span>
              <span className="text-muted-foreground block text-[13px] lining-nums">{money(pricesBy[o].base, pricesBy[o].cur, lang)}</span>
            </button>
          ))}
        </div>
      </fieldset>

      {children}

      <div>
        <p className="at-label mb-3">{t("extras_label")}</p>
        <AddonPicker prices={pr} mode="design" coupon={coupon} />
      </div>

      <div className="grid gap-3">
        <button type="submit" className="at-btn min-h-[3.75rem] w-full text-[13px]">
          {t("create")} <ArrowRight aria-hidden />
        </button>
        <p className="text-muted-foreground flex items-center justify-center gap-2 text-center text-[13px]">
          <Lock className="size-3.5 flex-none" aria-hidden /> {payLine}
        </p>
      </div>
    </>
  );
}
