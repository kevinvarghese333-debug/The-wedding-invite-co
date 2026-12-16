"use client";

import * as React from "react";
import { ArrowRight, Lock } from "lucide-react";
import { useLocale, useT } from "@/components/builder/base";
import { AddonPicker } from "@/components/builder/funnel";
import { PriceTag } from "@/components/builder/price-tag";
import type { Prices } from "@/lib/builder/addons";
import type { CodeInfo } from "@/lib/money";

/* The right-hand side of a design's page, inside its "Create" form: one price that covers every function,
   what's included (passed in as children), the extras and the big button. */
export function DesignOrder({
  prices: pr,
  coupon,
  payLine,
  children,
}: {
  prices: Prices;
  coupon: CodeInfo | null;
  payLine: string;
  children: React.ReactNode;
}) {
  const t = useT();
  const { lang } = useLocale();
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-y border-[#e2d6c8] py-5">
        <div>
          <p className="at-label">{t("when_publish")}</p>
          <PriceTag base={pr.base} was={pr.was} cur={pr.cur} lang={lang} size="lg" className="mt-2" />
        </div>
        <button
          type="submit"
          className="group inline-flex items-center gap-2 pb-1 text-left text-[12px] font-semibold tracking-[0.16em] uppercase underline decoration-[#bfa98f] underline-offset-[6px] transition-colors hover:decoration-current"
        >
          {t("create_note")} <ArrowRight className="size-4 flex-none transition-transform group-hover:translate-x-0.5" aria-hidden />
        </button>
      </div>

      {children}

      <div>
        <p className="at-label mb-3">{t("extras_label")}</p>
        <AddonPicker prices={pr} mode="design" coupon={coupon} />
      </div>

      <div className="grid gap-3">
        <p className="text-center text-[15px] text-balance">{t("not_today")}</p>
        <button type="submit" data-main-cta className="at-btn min-h-[3.75rem] w-full text-[13px]">
          {t("create")} <ArrowRight aria-hidden />
        </button>
        <p className="text-muted-foreground flex items-center justify-center gap-2 text-center text-[13px]">
          <Lock className="size-3.5 flex-none" aria-hidden /> {payLine}
        </p>
      </div>
    </>
  );
}
