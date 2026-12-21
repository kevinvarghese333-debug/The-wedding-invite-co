import { ArrowRight, CalendarHeart, Download, Images, Link2, MapPin, Send, Sparkles } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { BuilderFooter, BuilderHeader } from "@/components/builder/header";
import { OfferBar } from "@/components/builder/offer";
import { Collection, type CollectionItem } from "@/components/builder/collection";
import { LangDemo } from "@/components/builder/lang-demo";
import { HelpStrip } from "@/components/builder/help-strip";
import { DESIGNS, designThumb } from "@/lib/builder/designs";
import { TEMPLATES } from "@/lib/builder/templates";
import { samplePhotoCount } from "@/lib/builder/studio";
import { getBase, priceRow, prices, savedCode, support } from "@/lib/builder/server";
import { getCurrency, getT } from "@/lib/builder/locale";
import { offerOn } from "@/lib/builder/offer";
import { OFFERED } from "@/lib/builder/addons";
import { OneTap } from "@/components/builder/google";
import { currentAccount, googleClientId } from "@/lib/accounts";
import { eventNames, LANGS, type Key } from "@/lib/i18n/builder";
import { MotionGate } from "@/components/landing/motion-gate";
import { Numbers, OccasionsRow, Ticks } from "@/components/landing/occasions";
import { GiftBand } from "@/components/landing/gift-band";
import { CoupleWords } from "@/components/landing/couple-words";
import { ReviewLine } from "@/components/landing/review-line";
import { TeamFaces } from "@/components/landing/team";
import { searchConsoleCode } from "@/lib/google-analytics";
import { JsonLd, graph, orgNode, orgRef, reviewsFor, websiteNode } from "@/lib/schema";
import { getSettings } from "@/lib/settings";
import { money, type Occasion } from "@/lib/money";
import { builderUrl, siteUrl } from "@/lib/config";

export async function generateMetadata() {
  const t = await getT();
  const home = builderUrl();
  const gsc = searchConsoleCode();
  return {
    ...(gsc ? { verification: { google: gsc } } : {}),
    title: { absolute: `${t("meta_title")} · The Wedding Invite Co.` },
    description: t("hero_text"),
    // Its own link preview: without these, WhatsApp shows the main site's preview and its ₹4,999 price.
    openGraph: {
      title: `${t("meta_title")} · The Wedding Invite Co.`,
      description: t("hero_text"),
      url: t.lang === "en" ? home : `${home}/${t.lang}`,
      siteName: "The Wedding Invite Co.",
      type: "website",
      images: [{ url: `${home}/og.jpg`, width: 1200, height: 630, alt: "The Wedding Invite Co. wedding invitation website on a phone, sealed with the TWIC wax seal" }],
    },
    twitter: { card: "summary_large_image", title: `${t("meta_title")} · The Wedding Invite Co.`, description: t("hero_text"), images: [`${home}/og.jpg`] },
    alternates: {
      canonical: t.lang === "en" ? home : `${home}/${t.lang}`,
      languages: { ...Object.fromEntries(LANGS.map((l) => [l, l === "en" ? home : `${home}/${l}`])), "x-default": home },
    },
  };
}

const INCLUDED: [React.ReactNode, Key][] = [
  [<Sparkles key="1" />, "inc1"],
  [<CalendarHeart key="2" />, "inc2"],
  [<MapPin key="3" />, "inc3"],
  [<Send key="4" />, "inc4"],
  [<Images key="5" />, "inc5"],
  [<Link2 key="6" />, "inc6"],
];

const HERO_PHONES = ["fort-gates", "lotus-pond", "four-laavan"];

const wrap = "mx-auto w-full max-w-6xl px-4 sm:px-6";

export default async function BuilderHome({ searchParams }: { searchParams: Promise<{ busy?: string }> }) {
  const [base, t, cur, saved, sp, account] = await Promise.all([getBase(), getT(), getCurrency(), getCurrency().then((c) => savedCode(c)), searchParams, currentAccount()]);
  const google = account ? "" : googleClientId();
  const m = (n: number) => money(n, cur, t.lang);
  const row = priceRow(cur);
  const simple = prices(undefined, cur);
  const sup = support();
  const st = getSettings();

  const priceBy = { story: prices(DESIGNS[0].id, cur).base, simple: simple.base };
  const items: CollectionItem[] = [
    ...DESIGNS.map((d) => ({ id: d.id, name: d.name, tags: d.tags, kind: "studio" as const, thumb: designThumb(d.id), photos: samplePhotoCount(d, d.sample) > 0 })),
    ...TEMPLATES.map((x) => ({
      id: x.id,
      name: x.name,
      tags: x.tags,
      kind: "simple" as const,
      photos: x.tags.includes("Photo"),
      palettes: x.palettes.map(({ id, label, bg, accent, ink }) => ({ id, label, bg, accent, ink })),
    })),
  ];

  // What Google reads: the business, this site's name, the builder as a web app with its prices, and the designs in it.
  const home = builderUrl();
  const here = t.lang === "en" ? home : `${home}/${t.lang}`;
  const designUrl = (id: string) => `${home}${t.lang === "en" ? "" : `/${t.lang}`}/d/${id}`;
  const ld = graph(
    orgNode(reviewsFor(24)),
    websiteNode(home, t.lang === "en" ? "en-IN" : t.lang),
    {
      "@type": "WebApplication",
      "@id": `${here}#app`,
      name: t("meta_title"),
      url: here,
      description: t("hero_text"),
      applicationCategory: "DesignApplication",
      operatingSystem: "Any (web browser)",
      browserRequirements: "Requires JavaScript",
      inLanguage: t.lang === "en" ? "en-IN" : t.lang,
      isAccessibleForFree: true,
      publisher: orgRef(),
      offers: { "@type": "AggregateOffer", lowPrice: String(simple.base), highPrice: String(priceBy.story), priceCurrency: cur, offerCount: 2 },
    },
    {
      "@type": "ItemList",
      name: "Wedding invitation designs",
      numberOfItems: items.length,
      itemListElement: items.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, url: designUrl(x.id) })),
    },
  );

  return (
    <div className="atelier min-h-dvh">
      <JsonLd data={ld} />
      <OfferBar on={offerOn()} saved={saved} />
      <BuilderHeader base={base} active="designs" />
      {google ? <OneTap clientId={google} /> : null}
      <MotionGate />
      <main>
        {/* ---------- hero ---------- */}
        <section className="overflow-hidden border-b border-[#e9dfd3]">
          <div className={`${wrap} grid items-center gap-12 py-[clamp(48px,7vw,104px)] lg:grid-cols-[1.05fr_1fr]`}>
            <div className="max-lg:text-center">
              <ReviewLine lang={t.lang} className="rise max-lg:justify-center" />
              <p className="at-label rise">{t("hero_label")}</p>
              <h1 className="heading rise d1 mt-5 text-[clamp(44px,6.6vw,86px)] leading-[0.98] text-balance">
                {t("hero_a")} <em className="text-primary">{t("hero_b")}</em>
              </h1>
              <p className="text-muted-foreground rise d2 mt-6 max-w-xl text-[17px] text-pretty max-lg:mx-auto">{t("hero_text")}</p>
              <div className="rise d3 mt-8 flex flex-wrap gap-3 max-lg:justify-center">
                <a href="#designs" className="at-btn">
                  {t("browse")} <ArrowRight aria-hidden />
                </a>
                <a href={`${base}/mine`} className="at-btn-line">
                  {t("continue_mine")}
                </a>
              </div>
              <p className="rise d3 mt-5 text-[15px] lining-nums">
                <span className="font-medium">{t("from", { price: m(simple.base) })}</span>
                {simple.was > simple.base ? <span className="text-muted-foreground ml-2 line-through">{m(simple.was)}</span> : null}
                <span className="text-muted-foreground"> · {t("trust_free")}</span>
              </p>
              <Ticks className="rise d3 mt-5 max-lg:justify-center" items={[t("tick_once"), t("tick_guests"), t("tick_edit")]} />
            </div>
            <div className="relative mx-auto flex h-[516px] w-full max-w-[520px] items-end justify-center sm:h-[540px]" aria-hidden>
              {HERO_PHONES.map((id, i) => (
                <span
                  key={id}
                  className="drift absolute block overflow-hidden rounded-[30px] border-[7px] border-[#24090c] bg-[#24090c] shadow-[0_30px_60px_rgba(58,13,18,0.22)]"
                  style={{
                    width: i === 1 ? 236 : 196,
                    height: i === 1 ? 486 : 404,
                    left: i === 0 ? "4%" : i === 2 ? undefined : "50%",
                    right: i === 2 ? "4%" : undefined,
                    bottom: i === 1 ? 24 : 4,
                    marginLeft: i === 1 ? -118 : undefined,
                    zIndex: i === 1 ? 2 : 1,
                    animationDelay: `${i * -2.3}s`,
                    ["--r" as string]: i === 0 ? "-6deg" : i === 2 ? "6deg" : "0deg",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={designThumb(id)} alt="" className="size-full rounded-[23px] object-cover object-top" fetchPriority={i === 1 ? "high" : "low"} />
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- what it's for, and how much of it we've done ---------- */}
        <section aria-label={t("events_for")} className="oc-band" data-motion="off">
          <OccasionsRow names={eventNames(t.lang)} label={t("events_for")} />
          <Numbers items={[[t("num_events"), st.stats_invites], [t("num_templates"), String(DESIGNS.length + TEMPLATES.length)], [t("num_guests"), st.stats_guests]]} />
        </section>

        {/* ---------- the collection ---------- */}
        <section id="designs" aria-labelledby="designs-h" className="scroll-mt-20 py-[clamp(56px,7vw,104px)]">
          <div className={wrap}>
            <div className="max-w-2xl">
              <p className="at-label">{t("coll_label")}</p>
              <h2 id="designs-h" className="heading mt-3 text-[clamp(38px,5vw,62px)] leading-[1.02]">
                {t("coll_h")}
              </h2>
              <p className="text-muted-foreground mt-3 text-[17px]">{t("coll_text")}</p>
            </div>
            {sp.busy ? (
              <p role="status" className="bg-destructive/10 text-destructive mt-8 max-w-xl px-4 py-3 text-sm">
                {t("busy")}
              </p>
            ) : null}
            <div className="mt-10">
              <Collection items={items} priceBy={priceBy} was={simple.was} />
            </div>
          </div>
        </section>

        <GiftBand href={`${base}/gifts`} lang={t.lang} />
        <CoupleWords lang={t.lang} />

        {/* ---------- included ---------- */}
        <section aria-labelledby="inc-h" className="border-y border-[#e9dfd3] bg-white/60 py-[clamp(56px,7vw,104px)]">
          <div className={wrap}>
            <p className="at-label">{t("inc_label")}</p>
            <h2 id="inc-h" className="heading mt-3 max-w-2xl text-[clamp(34px,4.4vw,54px)] leading-[1.04]">
              {t("inc_h")}
            </h2>
            <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {INCLUDED.map(([icon, k]) => (
                <li key={k} className="border-t border-[#e2d6c8] pt-5">
                  <span className="text-primary block [&_svg]:size-6 [&_svg]:stroke-[1.4]" aria-hidden>
                    {icon}
                  </span>
                  <span className="heading mt-4 block text-[26px] leading-tight">{t(k)}</span>
                  <span className="text-muted-foreground mt-1.5 block text-[15px]">{t(`${k}d` as Key)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- RSVP sample ---------- */}
        <section aria-labelledby="rsvp-h" className="py-[clamp(56px,7vw,104px)]">
          <div className={`${wrap} grid items-center gap-12 lg:grid-cols-[1fr_1.15fr]`}>
            <div>
              <p className="at-label">{t("rsvp_label")}</p>
              <h2 id="rsvp-h" className="heading mt-3 text-[clamp(34px,4.4vw,54px)] leading-[1.04]">
                {t("rsvp_h")}
              </h2>
              <p className="text-muted-foreground mt-4 text-[17px]">{t("rsvp_text")}</p>
            </div>
            <RsvpSample t={t} />
          </div>
        </section>

        {/* ---------- two languages ---------- */}
        <section aria-labelledby="lang2-h" className="border-y border-[#e9dfd3] bg-[#f4ede4] py-[clamp(56px,7vw,104px)]">
          <div className={`${wrap} grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]`}>
            <div>
              <p className="at-label">{t("lang2_label")}</p>
              <h2 id="lang2-h" className="heading mt-3 text-[clamp(34px,4.4vw,54px)] leading-[1.04]">
                {t("lang2_h")}
              </h2>
              <p className="text-muted-foreground mt-4 text-[17px]">{t("lang2_text")}</p>
              <p className="mt-6 text-[15px] lining-nums">
                {t("a_language")} · <span className="font-medium">+{m(row.language)}</span>
              </p>
            </div>
            <LangDemo en="English" ml="മലയാളം" />
          </div>
        </section>

        {/* ---------- extras ---------- */}
        <section aria-labelledby="extras-h" className="py-[clamp(56px,7vw,104px)]">
          <div className={wrap}>
            <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr] lg:items-end">
              <div>
                <p className="at-label">{t("extras_label")}</p>
                <h2 id="extras-h" className="heading mt-3 text-[clamp(34px,4.4vw,54px)] leading-[1.04]">
                  {t("extras_h")}
                </h2>
              </div>
              <p className="text-muted-foreground text-[17px] lg:pb-2">{t("extras_text")}</p>
            </div>
            <ul className="mt-10 border-t border-[#e2d6c8]">
              {OFFERED.map((a) => (
                <li key={a.id} className="grid gap-x-8 gap-y-1 border-b border-[#e2d6c8] py-5 sm:grid-cols-[1fr_auto] sm:items-baseline">
                  <div>
                    <p className="heading text-[24px] leading-tight">
                      {t(`a_${a.id}` as Key)}
                      {a.team ? <span className="text-clay-ink ml-3 align-middle font-sans text-[10.5px] font-semibold tracking-[0.14em] uppercase">{t("by_team")}</span> : null}
                    </p>
                    <p className="text-muted-foreground mt-1 text-[15px]">{t(`a_${a.id}_d` as Key)}</p>
                  </div>
                  <p className="text-[17px] font-medium lining-nums">{a.from ? t("onwards", { price: m(simple[a.id]) }) : `+${m(simple[a.id])}`}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- The Signature ---------- */}
        <section aria-labelledby="sig-h" className="bg-foreground text-[#fbf8f3]">
          <div className={`${wrap} grid gap-10 py-[clamp(64px,8vw,112px)] lg:grid-cols-[1.3fr_1fr] lg:items-center`}>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.22em] text-[#e6bf96] uppercase">The Signature</p>
              <h2 id="sig-h" className="heading mt-3 text-[clamp(38px,5vw,64px)] leading-[1.02]">
                {t("sig_label")}
              </h2>
              <p className="mt-5 max-w-xl text-[17px] text-[#fbf8f3]/80">{t("sig_text")}</p>
            </div>
            <div className="border border-[#fbf8f3]/20 p-7 sm:p-9">
              <p className="heading text-[44px] leading-none lining-nums">{t("from", { price: m(row.signature) })}</p>
              <a
                href={`${siteUrl()}/#enquire`}
                className="mt-7 inline-flex min-h-13 w-full items-center justify-center gap-2.5 bg-[#fbf8f3] px-6 text-[12.5px] font-semibold tracking-[0.18em] text-[#3a0d12] uppercase transition-colors hover:bg-white"
              >
                {t("sig_cta")} <ArrowRight className="size-4" aria-hidden />
              </a>
              <p className="mt-6 text-sm text-[#fbf8f3]/70">
                <a href={`${siteUrl()}/#pricing`} className="underline decoration-[#fbf8f3]/30 underline-offset-4 hover:decoration-[#fbf8f3]">
                  {t("studio_line", { price: m(row.studio) })}
                </a>
              </p>
            </div>
          </div>
        </section>

        {/* ---------- questions ---------- */}
        <section aria-labelledby="faq-h" className="py-[clamp(56px,7vw,104px)]">
          <div className={`${wrap} grid gap-10 lg:grid-cols-[1fr_1.6fr]`}>
            <h2 id="faq-h" className="heading text-[clamp(34px,4.4vw,54px)] leading-[1.04]">
              {t("faq_h")}
            </h2>
            <Accordion type="single" collapsible className="border-t border-[#e2d6c8]">
              {([1, 7, 2, 3, 4, 5, 6] as const).map((i) => (
                <AccordionItem key={i} value={`q${i}`} className="border-[#e2d6c8]">
                  <AccordionTrigger className="py-5 text-left text-[17px] font-medium">{t(`q${i}`)}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground text-[15px]">{t(`a${i}`)}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* ---------- the team ---------- */}
        <section aria-labelledby="team-h" className="border-y border-[#e9dfd3] bg-white/60 py-[clamp(56px,7vw,104px)]">
          <div className={wrap}>
            <div className="mx-auto max-w-2xl text-center">
              <p className="at-label">{t("team_label")}</p>
              <h2 id="team-h" className="heading mt-3 text-[clamp(34px,4.4vw,54px)] leading-[1.04]">
                {t("team_h")}
              </h2>
            </div>
            <TeamFaces className="mt-12" jobs={([1, 2, 3, 4, 5, 6] as const).map((i) => t(`team_${i}`))} />
          </div>
        </section>

        <section className="py-[clamp(56px,7vw,104px)]">
          <div className={wrap}>
            <HelpStrip {...sup} />
          </div>
        </section>
      </main>
      <BuilderFooter />
    </div>
  );
}

/* What the couple's reply list looks like, with made-up numbers and clearly marked as an example. */
function RsvpSample({ t }: { t: Awaited<ReturnType<typeof getT>> }) {
  const fns: [Occasion, number][] = [
    ["haldi", 64],
    ["wedding", 182],
    ["reception", 146],
  ];
  const latest: [string, number, boolean, Occasion][] = [
    ["The Menon family", 4, true, "wedding"],
    ["Priya & Arjun", 2, true, "reception"],
    ["Thomas Kurian", 1, false, "wedding"],
    ["The Iyer family", 5, true, "haldi"],
  ];
  return (
    <div className="relative border border-[#e2d6c8] bg-white shadow-[0_30px_70px_rgba(58,13,18,0.10)]">
      <div className="flex items-center justify-between border-b border-[#e9dfd3] px-5 py-3.5">
        <p className="heading text-[22px]">Anna &amp; Joel</p>
        <span className="bg-clay-soft text-clay-ink px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.16em] uppercase">{t("example")}</span>
      </div>
      <div className="grid grid-cols-3 border-b border-[#e9dfd3] text-center">
        {(
          [
            ["rsvp_yes", t("guests_n", { n: 182 })],
            ["rsvp_no", "11"],
            ["rsvp_wishes", "58"],
          ] as const
        ).map(([k, v], i) => (
          <div key={k} className={i ? "border-l border-[#e9dfd3] px-3 py-4" : "px-3 py-4"}>
            <p className="text-muted-foreground text-[10.5px] font-semibold tracking-[0.14em] uppercase">{t(k)}</p>
            <p className="heading mt-1 text-[26px] leading-none lining-nums">{v}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 p-5 sm:grid-cols-2">
        <div>
          <p className="text-muted-foreground text-[10.5px] font-semibold tracking-[0.14em] uppercase">{t("rsvp_by_fn")}</p>
          <ul className="mt-3 grid gap-3">
            {fns.map(([f, n], i) => (
              <li key={f}>
                <p className="flex justify-between text-sm">
                  <span>{t.occasion(f)}</span>
                  <span className="lining-nums">{n}</span>
                </p>
                <span className="mt-1 block h-1.5 bg-[#f1e9df]">
                  <span className="bar-grow bg-primary block h-full" style={{ width: `${(n / 182) * 100}%`, animationDelay: `${0.2 + i * 0.15}s` }} />
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-muted-foreground text-[10.5px] font-semibold tracking-[0.14em] uppercase">{t("rsvp_latest")}</p>
          <ul className="mt-2 divide-y divide-[#f0e8de] text-sm">
            {latest.map(([name, n, yes, f]) => (
              <li key={name} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 truncate">
                  {name} <span className="text-muted-foreground lining-nums">· {n}</span>
                </span>
                <span className={yes ? "text-[#3d6b3a]" : "text-muted-foreground"}>{yes ? t.occasion(f) : t("rsvp_no")}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-[#e9dfd3] px-5 py-3.5">
        <span className="text-muted-foreground inline-flex items-center gap-2 text-[11.5px] font-semibold tracking-[0.14em] uppercase">
          <Download className="size-4" aria-hidden /> {t("rsvp_download")}
        </span>
      </div>
    </div>
  );
}
