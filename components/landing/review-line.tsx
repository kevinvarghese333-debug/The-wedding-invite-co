import { coupleRating } from "@/lib/couples";
import { getSettings } from "@/lib/settings";
import { translator, type Lang } from "@/lib/i18n/builder";

/* The line above both headlines: stars, how much we've made, and a link down to the couples' words.
   The number comes from Admin → Settings → Numbers ("Pages created"; "Events created" until that's filled in).
   Once three couples have given stars on /kind-words, the stars show their average. With nothing published, no line. */

const STAR = "M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z";

export function Stars({ value = 5, className = "" }: { value?: number; className?: string }) {
  return (
    <span className={`rv-stars ${className}`} aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 20 20">
          <path d={STAR} opacity=".28" />
          <path d={STAR} style={{ clipPath: `inset(0 ${100 - Math.max(0, Math.min(1, value - i)) * 100}% 0 0)` }} />
        </svg>
      ))}
    </span>
  );
}

export function ReviewLine({ lang = "en", href = "#couples", className = "" }: { lang?: Lang; href?: string; className?: string }) {
  let r: ReturnType<typeof coupleRating>;
  try {
    r = coupleRating();
  } catch {
    return null;
  }
  if (!r.published) return null;
  const s = getSettings();
  const t = translator(lang);
  const made = s.stats_pages ? t("rv_pages", { n: s.stats_pages }) : s.stats_invites ? t("rv_events", { n: s.stats_invites }) : "";
  return (
    <p className={`rv-line ${className}`}>
      <Stars value={r.rated >= 3 ? r.average : 5} />
      {made ? <span className="rv-made">{made}</span> : null}
      <a href={href}>{t("rv_see")}</a>
    </p>
  );
}
