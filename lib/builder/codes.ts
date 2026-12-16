/* Every code a couple can type at publishing, told apart by how it starts:
   TWIC-… first-timers (offer.ts), GIFT-… from a gift box (gifts.ts), anything else from a business (business.ts).
   One code per order. Server only. */
import { getCoupon, markCouponUsed, usableCoupon, cleanCode } from "@/lib/builder/offer";
import { holdGift, markGift, usableGift } from "@/lib/builder/gifts";
import { getBusinessCode, markBusinessCode, usableBusinessCode } from "@/lib/builder/business";
import type { CodeInfo, PriceRow } from "@/lib/money";

/** A code that can still be used (for this invitation), as the pages need it. `base` is the design's own price and `row`
    the price list in the same currency: a business code is worth the price of the kind of design it was bought for. */
export function usableCode(typed: unknown, siteId: string | undefined, base: number, row: PriceRow): CodeInfo | undefined {
  const code = cleanCode(typed);
  const c = usableCoupon(code, siteId) ?? usableGift(code, siteId);
  if (c) return { code: c.code, percent: c.percent };
  const b = usableBusinessCode(code, siteId);
  return b ? { code: b.code, percent: 0, value: Math.min(base, b.tier === "studio" ? row.story : row.simple), from: b.giver } : undefined;
}

/** Marks a code used by this invitation. False when it's been used for another one in the meantime. */
export function useUpCode(code: string, siteId: string) {
  if (code.startsWith("TWIC-")) return markCouponUsed(code, siteId);
  if (code.startsWith("GIFT-")) return markGift(code, siteId);
  return markBusinessCode(code, siteId);
}

export function holdCode(code: string, siteId: string) {
  if (code.startsWith("GIFT-")) holdGift(code, siteId);
}

/** In words, for our own alerts and Admin. */
export function describeCode(code: string) {
  const c = getCoupon(code);
  if (c) return `First-timer code ${code} (${c.percent}% off)`;
  if (code.startsWith("GIFT-")) return `Gift box code ${code}`;
  const b = getBusinessCode(code);
  return b ? `Gift code ${code}, paid for by ${b.giver}` : `Code ${code}`;
}
