"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useBase, useMoney, useRoot, useT } from "@/components/builder/base";
import { cn } from "@/lib/utils";

export type CollectionItem = {
  id: string;
  name: string;
  tags: string[];
  kind: "studio" | "simple";
  thumb?: string;
  photos: boolean;
  palettes?: { id: string; label: string; bg: string; accent: string; ink: string }[];
};

type PriceBy = { story: number; simple: number };

// Phones show the designs in one long column, so they start with 12 and add 12 more at a time. A short last batch
// joins the one before it. Every design stays in the page, for search engines and for wider screens, which show them all.
const STEP = 12;
const MORE_KEY = "twic_designs_shown";

/* The gallery: style filters with counts, and tall phones that play the real opening when you hover.
   Filters combine: "Christian" + "Floral" shows designs with both. One price covers every function. */
export function Collection({ items, priceBy, was }: { items: CollectionItem[]; priceBy: PriceBy; was: number }) {
  const t = useT();
  const m = useMoney();
  const [picked, setPicked] = React.useState<string[]>([]);

  const shown = items.filter((d) => picked.every((p) => d.tags.includes(p)));
  // Styles used by at least two designs, most common first. Counts show what you'd get by adding that style.
  const styles = React.useMemo(() => {
    const n = new Map<string, number>();
    for (const d of items) for (const x of d.tags) n.set(x, (n.get(x) ?? 0) + 1);
    return [...n.entries()].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([x]) => x);
  }, [items]);
  const countWith = (x: string) => (picked.includes(x) ? shown.length : shown.filter((d) => d.tags.includes(x)).length);
  const [limit, setLimit] = React.useState(STEP);
  const grid = React.useRef<HTMLDivElement>(null);
  // Coming back from a design: show as many as before, so the visitor lands where they left.
  React.useLayoutEffect(() => {
    try {
      const n = Number(sessionStorage.getItem(MORE_KEY));
      if (n > STEP) setLimit(n);
    } catch {}
  }, []);
  const upTo = (n: number) => (shown.length - n < 6 ? shown.length : n);
  const visible = upTo(limit);
  const more = () => {
    const next = upTo(limit + STEP);
    const first = visible;
    setLimit(next);
    try {
      sessionStorage.setItem(MORE_KEY, String(next));
    } catch {}
    requestAnimationFrame(() => grid.current?.children[first]?.querySelector("a")?.focus({ preventScroll: true }));
  };
  const reset = () => {
    setLimit(STEP);
    try {
      sessionStorage.removeItem(MORE_KEY);
    } catch {}
  };
  const toggle = (x: string) => (reset(), setPicked((p) => (p.includes(x) ? p.filter((y) => y !== x) : [...p, x])));

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-7">
        <div>
          <p className="at-label">{t("style")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Chip on={picked.length === 0} onClick={() => (reset(), setPicked([]))}>
              {t("all")} <span className="opacity-60">({items.length})</span>
            </Chip>
            {styles.map((x) => {
              const n = countWith(x);
              return (
                <Chip key={x} on={picked.includes(x)} onClick={() => toggle(x)} disabled={n === 0 && !picked.includes(x)}>
                  {t.tag(x)} <span className="opacity-60">({n})</span>
                </Chip>
              );
            })}
          </div>
        </div>
      </div>

      <p className="text-muted-foreground mt-8 text-sm" aria-live="polite">
        {shown.length === 1 ? t("one_design") : t("wedding_designs", { n: shown.length })}
      </p>
      {shown.length === 0 ? (
        <p className="border-[#e9dfd3] mt-6 border border-dashed px-6 py-10 text-center">{t("none_match")}</p>
      ) : (
        <>
          <div ref={grid} className="mt-5 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((d, i) => (
              <Card key={d.id} d={d} price={d.kind === "studio" ? priceBy.story : priceBy.simple} was={was} className={i >= visible ? "max-sm:hidden" : undefined} />
            ))}
          </div>
          {shown.length > visible ? (
            <div className="mt-12 sm:hidden">
              <button type="button" onClick={more} className="at-btn-line w-full">
                {t("more_designs", { n: shown.length - visible })}
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function Chip({ on, onClick, disabled, children }: { on: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 border px-3.5 text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        on ? "border-foreground bg-foreground text-[#fbf8f3]" : "border-[#dccfc0] bg-white/60 hover:border-[#bfa98f]",
      )}
    >
      {children}
    </button>
  );
}

// The phone's screen is 228×470; the invitation renders at 390 wide and is scaled down to fit.
const SCALE = 228 / 390;

function Card({ d, price, was, className }: { d: CollectionItem; price: number; was: number; className?: string }) {
  const t = useT();
  const m = useMoney();
  const base = useBase();
  const root = useRoot();
  const [palette, setPalette] = React.useState(d.palettes?.[0]?.id);
  const [hover, setHover] = React.useState(false);
  const [loaded, setLoaded] = React.useState(false);
  const q = new URLSearchParams();
  if (palette) q.set("p", palette);
  const href = `${base}/d/${d.id}${q.size ? `?${q}` : ""}`;
  const live = `${root}/thumb/${d.id}${palette ? `?p=${palette}` : ""}`;
  // Studio designs show a still and play on hover (mouse only). Simpler designs have no still, so they always run.
  const playing = d.kind === "simple" || hover;
  const badges = [d.photos ? t("badge_photos") : null, d.kind === "simple" ? t("badge_colours") : null, d.tags.includes("Story") ? t("badge_story") : null].filter(Boolean);

  return (
    <article className={cn("group flex flex-col", className)}>
      <Link
        href={href}
        aria-label={d.name}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
        onPointerLeave={() => (setHover(false), setLoaded(false))}
        className="relative flex justify-center overflow-hidden bg-[#f1e9df] px-6 pt-8 pb-0"
      >
        <span className="relative block h-[478px] w-[244px] overflow-hidden rounded-t-[36px] border-[8px] border-b-0 border-[#24090c] bg-[#24090c] shadow-[0_24px_50px_rgba(58,13,18,0.18)] transition-transform duration-700 group-hover:-translate-y-1.5">
          {d.thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={d.thumb} alt="" loading="lazy" className="absolute inset-0 size-full rounded-t-[28px] object-cover object-top" />
          ) : null}
          {playing ? (
            <iframe
              src={live}
              title={`${d.name}: sample invitation`}
              loading="lazy"
              tabIndex={-1}
              onLoad={() => setLoaded(true)}
              data-on={d.kind === "simple" || loaded}
              className="phone-live pointer-events-none absolute top-0 left-0 origin-top-left rounded-t-[28px] border-0 bg-white"
              style={{ width: 390, height: 470 / SCALE, transform: `scale(${SCALE})` }}
            />
          ) : null}
        </span>
        {badges.length ? (
          <span className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
            {badges.map((b) => (
              <span key={b} className="bg-[#fbf8f3]/95 px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.14em] uppercase shadow-sm">
                {b}
              </span>
            ))}
          </span>
        ) : null}
      </Link>
      <div className="mt-4 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <h3 className="heading text-[28px] leading-tight">
            <Link href={href} className="hover:underline hover:decoration-1 hover:underline-offset-4">
              {d.name}
            </Link>
          </h3>
          {d.palettes ? (
            <div role="radiogroup" aria-label={`${d.name}: colours`} className="mt-2 flex flex-none gap-1">
              {d.palettes.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={palette === p.id}
                  aria-label={p.label}
                  title={p.label}
                  onClick={() => setPalette(p.id)}
                  className={cn("grid size-6 place-items-center rounded-full border transition", palette === p.id ? "border-foreground" : "border-transparent hover:border-[#bfa98f]")}
                >
                  <span className="block size-4 overflow-hidden rounded-full" style={{ background: `linear-gradient(135deg, ${p.bg} 0 50%, ${p.accent} 50% 75%, ${p.ink} 75%)` }} />
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <p className="text-muted-foreground mt-1 text-[11px] font-medium tracking-[0.16em] uppercase">{d.tags.map((x) => t.tag(x)).join(" · ")}</p>
        <div className="border-[#e9dfd3] mt-4 flex items-center justify-between border-t pt-3">
          <p className="lining-nums">
            <span className="text-[16px] font-medium">{t("from", { price: m(price) })}</span>
            {was > price ? <span className="text-muted-foreground ml-2 text-sm line-through">{m(was)}</span> : null}
          </p>
          <Link href={href} className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold tracking-[0.16em] uppercase hover:underline hover:underline-offset-4">
            {t("preview")} <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  );
}
