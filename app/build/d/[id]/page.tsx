import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarHeart, ExternalLink, Link2, MessageCircle, Pencil, Send } from "lucide-react";
import { BuilderFooter, BuilderHeader } from "@/components/builder/header";
import { OfferBar } from "@/components/builder/offer";
import { DesignOrder } from "@/components/builder/design-order";
import { HelpStrip } from "@/components/builder/help-strip";
import { LivePreview } from "@/components/builder/live-preview";
import { designThumb, findDesign } from "@/lib/builder/designs";
import { findTemplate } from "@/lib/builder/templates";
import { getBase, getRoot, prices, support } from "@/lib/builder/server";
import { getCurrency, getT } from "@/lib/builder/locale";
import { offerOn, savedOffer } from "@/lib/builder/offer";
import { razorpayReady } from "@/lib/builder/razorpay";
import { getSettings } from "@/lib/settings";
import { startDesign } from "@/app/build/actions";
import { builderUrl } from "@/lib/config";
import { LANGS, type Key } from "@/lib/i18n/builder";
import { OCCASIONS, isOccasion, money, type Occasion } from "@/lib/money";
import type { Prices } from "@/lib/builder/addons";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ p?: string; o?: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const d = findDesign(id) ?? findTemplate(id);
  if (!d) return { title: "Design" };
  const t = await getT();
  // Search results show about 155 characters: trim long blurbs at a word, and give short ones a reason to click.
  let description = d.blurb.length > 155 ? d.blurb.slice(0, 152).replace(/\s+\S*$/, "") + "…" : d.blurb;
  if (description.length < 70) description += " Design it yourself for free, pay only to publish.";
  const url = (l: string) => `${builderUrl()}${l === "en" ? "" : `/${l}`}/d/${d.id}`;
  return {
    title: `${d.name} wedding invitation`,
    description,
    alternates: { canonical: url(t.lang), languages: { ...Object.fromEntries(LANGS.map((l) => [l, url(l)])), "x-default": url("en") } },
  };
}

const INCLUDED: [React.ReactNode, Key][] = [
  [<MessageCircle key="a" />, "d_share"],
  [<Pencil key="b" />, "d_edit"],
  [<Send key="c" />, "d_rsvp"],
  [<CalendarHeart key="d" />, "d_maps"],
  [<Link2 key="e" />, "d_links"],
];

const ON_IT: [Key, boolean][] = [
  ["on_opening", false],
  ["on_names", false],
  ["on_events", false],
  ["on_rsvp", false],
  ["on_story", true],
  ["on_music", true],
];

/* One design, before starting: the real thing in a phone on the left; on the right what's on it, what it's for,
   the extras and one button that opens it for editing. */
export default async function DesignPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { p: palette, o } = await searchParams;
  const design = findDesign(id);
  const template = design ? undefined : findTemplate(id);
  const d = design ?? template;
  if (!d) notFound();
  const [base, root, t, cur, saved] = await Promise.all([getBase(), getRoot(), getT(), getCurrency(), savedOffer()]);
  const occasion: Occasion = isOccasion(o) ? o : "wedding";
  const pricesBy = Object.fromEntries(OCCASIONS.map((x) => [x, prices(d.id, cur, x)])) as Record<Occasion, Prices>;
  const sup = support();
  const payLine = razorpayReady() ? t("pay_rzp") : cur === "INR" && getSettings().upi_id ? t("pay_upi") : t("pay_manual");
  const preview = `${root}/thumb/${d.id}?full=1${palette ? `&p=${encodeURIComponent(palette)}` : ""}`;
  const share = `https://wa.me/?text=${encodeURIComponent(`${d.name}\n${builderUrl()}/d/${d.id}`)}`;
  return (
    <div className="atelier min-h-dvh">
      <OfferBar on={offerOn()} saved={saved} />
      <BuilderHeader base={base} active="designs" />
      <main className="mx-auto grid max-w-6xl gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[420px_1fr] lg:gap-16 lg:py-14">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="mx-auto flex justify-center bg-[#f1e9df] px-6 pt-8 pb-8 sm:px-10">
            <div className="h-[540px] max-h-[calc(100dvh-180px)] w-full max-w-[300px] sm:h-[700px] sm:max-w-[350px] overflow-hidden rounded-[40px] border-[9px] border-[#24090c] bg-white shadow-[0_30px_60px_rgba(58,13,18,0.2)]">
              <LivePreview src={preview} poster={design ? designThumb(design.id) : undefined} title={`${d.name}: sample invitation`} label={t("preview")} />
            </div>
          </div>
          <div className="mt-3 flex justify-center gap-6">
            <a href={preview} target="_blank" rel="noopener" className="text-muted-foreground inline-flex items-center gap-1.5 text-[11.5px] font-semibold tracking-[0.14em] uppercase hover:text-foreground">
              {t("open_tab")} <ExternalLink className="size-3.5" aria-hidden />
            </a>
            <a href={share} target="_blank" rel="noopener" className="text-muted-foreground inline-flex items-center gap-1.5 text-[11.5px] font-semibold tracking-[0.14em] uppercase hover:text-foreground">
              <MessageCircle className="size-3.5" aria-hidden /> {t("share_family")}
            </a>
          </div>
        </div>

        <div className="grid content-start gap-14">
          <form action={startDesign} className="grid gap-8">
            <input type="hidden" name="template" value={d.id} />
            {palette ? <input type="hidden" name="palette" value={palette} /> : null}
            <div>
              <nav aria-label="Breadcrumb" className="text-muted-foreground text-[11px] font-medium tracking-[0.16em] uppercase">
                <Link href={`${base}/#designs`} className="hover:text-foreground">
                  {t("nav_designs")}
                </Link>{" "}
                / <span className="text-foreground">{d.name}</span>
              </nav>
              <h1 className="heading mt-4 text-[clamp(44px,5.6vw,68px)] leading-[0.98]">{d.name}</h1>
              <p className="text-clay-ink mt-3 text-[11px] font-semibold tracking-[0.18em] uppercase">{d.tags.map((x) => t.tag(x)).join(" · ")}</p>
              <p className="text-muted-foreground mt-4 text-[17px]" lang="en">
                {d.blurb}
              </p>
              {t("blurb_note") ? <p className="text-muted-foreground mt-1 text-xs italic">{t("blurb_note")}</p> : null}
            </div>

            <DesignOrder pricesBy={pricesBy} initial={occasion} coupon={saved} payLine={payLine}>
              <div className="grid gap-8 sm:grid-cols-2">
                <div>
                  <p className="at-label">{t("d_included")}</p>
                  <ul className="mt-4 grid gap-3">
                    {INCLUDED.map(([icon, k]) => (
                      <li key={k} className="flex items-start gap-3 text-[15px]">
                        <span className="text-primary mt-0.5 [&_svg]:size-[18px] [&_svg]:stroke-[1.5]" aria-hidden>
                          {icon}
                        </span>
                        {t(k)}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="at-label">{t("d_on")}</p>
                  <ul className="mt-4 grid gap-3 text-[15px]">
                    {ON_IT.map(([k, optional]) => (
                      <li key={k} className="flex items-baseline gap-3">
                        <span className="bg-clay-ink mt-2 size-1.5 flex-none rounded-full" aria-hidden />
                        <span>
                          {t(k)}
                          {optional ? <span className="text-muted-foreground ml-2 text-[11px] tracking-[0.12em] uppercase">{t("optional")}</span> : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </DesignOrder>
          </form>

          <section aria-labelledby="next-h" className="border-t border-[#e2d6c8] pt-12">
            <h2 id="next-h" className="heading text-[clamp(32px,4vw,46px)] leading-[1.05]">
              {t("next_h")}
            </h2>
            <ol className="mt-8 grid gap-8 sm:grid-cols-3">
              {(
                [
                  ["n1", "n1d"],
                  ["n2", "n2d"],
                  ["n3", "n3d"],
                ] as const
              ).map(([k, kd], i) => (
                <li key={k}>
                  <span className="heading text-primary text-[40px] leading-none lining-nums">0{i + 1}</span>
                  <span className="mt-3 block text-[17px] font-medium">{t(k)}</span>
                  <span className="text-muted-foreground mt-1 block text-[15px]">{t(kd, { price: money(pricesBy[occasion].base, cur, t.lang) })}</span>
                </li>
              ))}
            </ol>
          </section>

          <HelpStrip {...sup} />

          <p className="text-right">
            <Link href={`${base}/#designs`} className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-[0.16em] uppercase hover:underline hover:underline-offset-4">
              {t("see_all")} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </p>
        </div>
      </main>
      <BuilderFooter />
    </div>
  );
}
