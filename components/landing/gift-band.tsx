import { ArrowRight } from "lucide-react";
import { GiftBox, WRAPPING } from "@/components/builder/gift-box";
import { GIFT_DAYS, giftPercent, giftSeason } from "@/lib/builder/gifts";
import { translator, type Lang } from "@/lib/i18n/builder";

/* The gift boxes on the two home pages, only while they last: today's box in front, two of the coming ones behind. */
export function GiftBand({ href, lang = "en" }: { href: string; lang?: Lang }) {
  const season = giftSeason();
  if (!season) return null;
  const t = translator(lang);
  const i = Math.max(0, GIFT_DAYS.indexOf(season.today));
  const pick = (k: number) => WRAPPING[(i + k) % WRAPPING.length];
  const most = Math.max(...GIFT_DAYS.filter((d) => d >= season.today).map(giftPercent));
  return (
    <section className="gf" aria-labelledby="gf-h" data-motion="off">
      <span className="gc-stars" aria-hidden />
      <div className="gf-in">
        <div>
          <p className="gc-label">{t("gift_label")}</p>
          <h2 id="gf-h" className="heading">{t("gift_h")}</h2>
          <p className="gf-text">{t("gift_text", { n: most })}</p>
          <a href={href} className="gc-btn">
            {t("gift_cta")} <ArrowRight aria-hidden />
          </a>
        </div>
        <a href={href} className="gf-boxes" tabIndex={-1} aria-hidden>
          <span><GiftBox box={pick(2)} /></span>
          <span><GiftBox box={pick(1)} /></span>
          <span><GiftBox box={pick(0)} /></span>
        </a>
      </div>
    </section>
  );
}
