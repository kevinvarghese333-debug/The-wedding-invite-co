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
import { getBase, getRoot, prices, savedCode, support } from "@/lib/builder/server";
import { getCurrency, getT } from "@/lib/builder/locale";
import { offerOn } from "@/lib/builder/offer";
import { razorpayReady } from "@/lib/builder/razorpay";
import { getSettings } from "@/lib/settings";
import { startDesign } from "@/app/build/actions";
import { builderUrl } from "@/lib/config";
import { JsonLd, abs, breadcrumbNode, graph, orgRef } from "@/lib/schema";
import { STUDIO } from "@/lib/config";
import { LANGS, type Key } from "@/lib/i18n/builder";
import { applyCode, money } from "@/lib/money";
import { MotionGate } from "@/components/landing/motion-gate";
import { TeamFaces } from "@/components/landing/team";
import { PriceBar } from "@/components/builder/price-bar";
import { OneTap } from "@/components/builder/google";
import { currentAccount, googleClientId } from "@/lib/accounts";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ p?: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const d = findDesign(id) ?? findTemplate(id);
  if (!d) return { title: "Design" };
  const t = await getT();
  // Search results show about 155 characters: trim long blurbs at a word, and give short ones a reason to click.
  let description = d.blurb.length > 155 ? d.blurb.slice(0, 152).replace(/\s+\S*$/, "") + "…" : d.blurb;
  if (description.length < 70) description += " Design it yourself for free, pay only to publish.";
  const url = (l: string) => `${builderUrl()}${l === "en" ? "" : `/${l}`}/d/${d.id}`;
  // Its own link preview (the design's picture and words), so a shared design doesn't show the main site's preview.
  const image = `${builderUrl()}${findDesign(id) ? designThumb(d.id).replace(".jpg", "-og.jpg") : `/builder/og/${d.id}.jpg`}`;
  const title = `${d.name} wedding invitation · The Wedding Invite Co.`;
  return {
    title: `${d.name} wedding invitation`,
    description,
    openGraph: { title, description, url: url(t.lang), siteName: "The Wedding Invite Co.", type: "website", images: [{ url: image, width: 1200, height: 630, alt: `${d.name} wedding invitation website` }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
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

const FACTS: [Key, Key][] = [
  ["fact1", "fact1d"],
  ["fact2", "fact2d"],
  ["fact3", "fact3d"],
];

/* One design, before starting: the real thing in a phone on the left; on the right what's on it, what it's for,
   the extras and one button that opens it for editing. */
export default async function DesignPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { p: palette } = await searchParams;
  const design = findDesign(id);
  const template = design ? undefined : findTemplate(id);
  const d = design ?? template;
  if (!d) notFound();
  const [base, root, t, cur, saved, account] = await Promise.all([getBase(), getRoot(), getT(), getCurrency(), getCurrency().then((c) => savedCode(c, id)), currentAccount()]);
  const google = account ? "" : googleClientId();
  const pr = prices(d.id, cur);
  const sup = support();
  const gifted = Boolean(saved && applyCode(pr.base, saved, cur) <= 0); // a business already paid for this design
  const payLine = gifted ? t("pay_gift") : razorpayReady() ? t("pay_rzp") : cur === "INR" && getSettings().upi_id ? t("pay_upi") : t("pay_manual");
  const preview = `${root}/thumb/${d.id}?full=1${palette ? `&p=${encodeURIComponent(palette)}` : ""}`;
  const share = `https://wa.me/?text=${encodeURIComponent(`${d.name}\n${builderUrl()}/d/${d.id}`)}`;
  // What Google reads: this design as something you can buy, at the price shown, and where it sits in the builder.
  const home = `${builderUrl()}${t.lang === "en" ? "" : `/${t.lang}`}`;
  const url = `${home}/d/${d.id}`;
  const ld = graph(
    {
      "@type": "Product",
      "@id": `${url}#product`,
      name: `${d.name} wedding invitation website`,
      description: d.blurb,
      image: [abs(design ? designThumb(design.id) : `/builder/og/${d.id}.jpg`)],
      url,
      category: "Wedding invitation website",
      keywords: d.tags.join(", "),
      brand: { "@type": "Brand", name: STUDIO },
      inLanguage: t.lang === "en" ? "en-IN" : t.lang,
      offers: { "@type": "Offer", price: String(pr.base), priceCurrency: cur, availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition", url, seller: orgRef() },
    },
    breadcrumbNode([[t("nav_designs"), `${home}/`], [d.name, url]]),
  );
  return (
    <div className="atelier min-h-dvh">
      <JsonLd data={ld} />
      <OfferBar on={offerOn()} saved={saved} />
      <BuilderHeader base={base} active="designs" />
      {google ? <OneTap clientId={google} /> : null}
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

        <div className="grid min-w-0 content-start gap-14 *:min-w-0">
          <form id="start" action={startDesign} className="grid gap-8">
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

            <DesignOrder prices={pr} coupon={saved} payLine={payLine}>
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
                  ["n3", gifted ? "n3g" : "n3d"],
                ] as const
              ).map(([k, kd], i) => (
                <li key={k}>
                  <span className="heading text-primary text-[40px] leading-none lining-nums">0{i + 1}</span>
                  <span className="mt-3 block text-[17px] font-medium">{t(k)}</span>
                  <span className="text-muted-foreground mt-1 block text-[15px]">{t(kd, { price: money(pr.base, cur, t.lang) })}</span>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="team-h" className="border-t border-[#e2d6c8] pt-12">
            <h2 id="team-h" className="heading text-[clamp(32px,4vw,46px)] leading-[1.05]">{t("team_h")}</h2>
            <TeamFaces className="tm-small mt-8" jobs={([1, 2, 3, 4, 5, 6] as const).map((i) => t(`team_${i}`))} />
            <dl className="mt-10 border-b border-[#e2d6c8]">
              {FACTS.map(([k, kd]) => (
                <div key={k} className="grid gap-1 border-t border-[#e2d6c8] py-5 sm:grid-cols-[1fr_1.2fr] sm:gap-6">
                  <dt className="heading text-[23px] leading-tight">{t(k)}</dt>
                  <dd className="text-muted-foreground text-[15px]">{t(kd)}</dd>
                </div>
              ))}
            </dl>
          </section>

          <HelpStrip {...sup} />

          <p className="text-right">
            <Link href={`${base}/#designs`} className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-[0.16em] uppercase hover:underline hover:underline-offset-4">
              {t("see_all")} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </p>
        </div>
      </main>
      <div className="pb-20 bg-[#fbf8f3]">
        <BuilderFooter />
      </div>
      <PriceBar
        form="start"
        name={d.name}
        price={money(saved ? applyCode(pr.base, saved, cur) : pr.base, cur, t.lang)}
        note={t("tick_once")}
        cta={t("create")}
        chat={`https://wa.me/${sup.phone}?text=${encodeURIComponent(`Hi! I'm interested in the ${d.name.replace(/^(The|A) /, "")} design ✨`)}`}
        chatLabel={t("chat_wa")}
      />
      <MotionGate />
    </div>
  );
}
