import { cn } from "@/lib/utils";
import { money, type Currency } from "@/lib/money";

/** ₹1,999 or $29, with the original price struck through and the saving, when there is one. */
export function PriceTag({ base, was, cur = "INR", lang = "en", className, size = "md" }: { base: number; was: number; cur?: Currency; lang?: string; className?: string; size?: "sm" | "md" | "lg" }) {
  const off = was > base ? Math.round((1 - base / was) * 100) : 0;
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 gap-y-1", className)}>
      <span className={cn("heading font-medium lining-nums", size === "lg" ? "text-[48px] leading-none" : size === "md" ? "text-2xl" : "text-lg")}>{money(base, cur, lang)}</span>
      {off ? (
        <>
          <s className={cn("text-muted-foreground lining-nums", size === "lg" ? "text-lg" : "text-sm")}>{money(was, cur, lang)}</s>
          <span className="bg-primary/10 text-primary px-2 py-0.5 text-xs font-semibold">-{off}%</span>
        </>
      ) : null}
    </span>
  );
}
