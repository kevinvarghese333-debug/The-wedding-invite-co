import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { BlogFooter, BlogHeader } from "@/components/blog/chrome";
import { BusinessBox, BusinessOrder, BusinessSteps, OfferClock } from "@/components/landing/business";
import { MotionGate } from "@/components/landing/motion-gate";
import { getCurrency, indianTimeScript, pickedCurrency } from "@/lib/builder/locale";
import { priceRow } from "@/lib/builder/server";
import { MAX_CODES, OFFER, cardPrice, giftOffer } from "@/lib/builder/business";
import { DESIGNS } from "@/lib/builder/designs";
import { TEMPLATES } from "@/lib/builder/templates";
import { publicWhatsApp, siteUrl, STUDIO } from "@/lib/config";
import { money } from "@/lib/money";
import { JsonLd, breadcrumbNode, faqNode, graph, orgRef } from "@/lib/schema";
import { whatsappHref } from "@/lib/whatsapp";

/* For wedding businesses (and families): buy gift cards, give them to couples. Orders go to Admin → Gifts. */
export const dynamic = "force-dynamic";

const title = "Wedding invitation gift cards";
const description = "Planners, photographers, venues and families: buy a gift card, and the couple makes their wedding invitation website with nothing to pay.";
export function generateMetadata(): Metadata {
  return {
    title,
    description,
    alternates: { canonical: `${siteUrl()}/business` },
    openGraph: { title, description, url: `${siteUrl()}/business`, siteName: STUDIO, images: [{ url: "/media/gifts/og-gift-card.jpg", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: ["/media/gifts/og-gift-card.jpg"] },
  };
}

const FACTS = [
  ["One card, one couple", "Each gift card covers one invitation, from the design to the published link."],
  ["Your name on it", "The couple sees who the gift is from when they open it and again when they publish."],
  ["Good for a year", "Buy a few now and hand them out through the wedding season."],
  ["Nothing left to pay", "The couple designs and publishes for free. Only extras they add themselves cost more."],
];

const MAIL = !!process.env.SMTP_HOST; // we only promise an email when the server can send one

const STEPS: [string, string][] = [
  ["Order your gift card", "Choose the kind of design, and one card for each couple. Add the name they should see: your shop, your studio or your family."],
  ["Send one to each couple", `Once you've paid, your cards are on your order page${MAIL ? " and in your email" : ""}, each with its code and a message ready for WhatsApp.`],
  ["They open your gift", "The link opens a gift box with your name in it. They choose a design and add their names, events, photos and song."],
  ["They publish and pay nothing", "Your card covers the invitation. If they choose a dearer design or add an extra, they pay only the difference."],
];

export default async function BusinessPage() {
  const cur = await getCurrency();
  const row = priceRow(cur);
  const offer = giftOffer();
  const off = offer?.percent ?? 0;
  const clock = offer && { left: offer.ends - Date.now(), until: `${new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(offer.ends)}${cur === "INR" ? "" : ", Indian time"}` };
  const unit = { simple: row.simple, studio: row.story };
  const chat = whatsappHref(publicWhatsApp(), "Hi! I'd like to know more about gift cards for couples. I'm ");
  const faq: [string, string][] = [
    ["What does a gift card cover?", `A studio card covers any of our ${DESIGNS.length + TEMPLATES.length} designs. A simple card covers the ${TEMPLATES.length} simpler ones, and takes the same amount off a studio design. Extras such as your own web address are paid by the couple.`],
    ["Is there a limit on guests?", "No. The couple can send their link to as many people as they like, and nobody pays per guest."],
    ["When do I get the gift cards?", `As soon as we've seen your payment. They appear on your order page${MAIL ? " and we email them to you" : ", so keep its link"}.`],
    ["How long does a gift card work?", "One year from the day you paid. An invitation published with it stays online for the same time as any other."],
    ["Can I use one card twice?", "No, each card works for one invitation. It can't be added to a first-timer code or a gift box code."],
    ["Can you put our logo on it, or make the invitation for the couple?", "Message us on WhatsApp and tell us what you have in mind. We also design invitations from scratch."],
  ];
  const url = `${siteUrl()}/business`;
  const ld = graph(
    {
      "@type": "Service",
      "@id": `${url}#service`,
      name: title,
      serviceType: "Gift cards for wedding invitation websites",
      description,
      url,
      provider: orgRef(),
      audience: { "@type": "BusinessAudience", audienceType: "Wedding planners, photographers, venues, jewellers and families" },
      offers: [
        { "@type": "Offer", name: "Simple design gift card", price: String(cardPrice(unit.simple, off, cur)), priceCurrency: cur, url },
        { "@type": "Offer", name: "Studio design gift card", price: String(cardPrice(unit.studio, off, cur)), priceCurrency: cur, url },
      ],
    },
    breadcrumbNode([["Home", `${siteUrl()}/`], ["For business", url]]),
    faqNode(faq),
  );
  return (
    <div className="bz min-h-dvh bg-[#F8F1EA]">
      <JsonLd data={ld} />
      {(await pickedCurrency()) ? null : <script dangerouslySetInnerHTML={{ __html: indianTimeScript(cur) }} />}
      <BlogHeader origin="business" at="business" chat={chat} />
      <main>
        <section className="gc-hero bz-hero" aria-labelledby="bz-h">
          <span className="gc-stars" aria-hidden />
          <span className="gc-stars gc-stars2" aria-hidden />
          <div className="gc-wrap">
            <div className="gc-copy">
              <h1 id="bz-h" className="heading">
                Gift your couples the dream wedding invitation.
              </h1>
              <p className="gc-lead">For wedding planners, photographers, venues, jewellers and families. You buy a gift card. The couple makes their own invitation website and has nothing to pay.</p>
              {clock ? (
                <div className="bz-offer">
                  <p className="heading">{off}% off every gift card, for {OFFER.hours} hours</p>
                  <OfferClock {...clock} />
                </div>
              ) : null}
              <div className="gc-acts bz-acts">
                <a href="#order" className="gc-btn">
                  {off ? `Get ${off}% off gift cards` : "Buy a gift card"} <ArrowRight aria-hidden />
                </a>
                <a href={chat} target="_blank" rel="noopener" className="gc-btn gc-btn-line">
                  Ask on WhatsApp
                </a>
              </div>
            </div>
            <div className="gc-today">
              <BusinessBox />
            </div>
          </div>
        </section>

        <section className="bz-facts" data-motion="off" aria-label="In short">
          <dl>
            {FACTS.map(([k, v], i) => (
              <div key={k} style={{ ["--i" as string]: i }}>
                <dt className="heading">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="bz-sec" aria-labelledby="bz-how">
          <h2 id="bz-how" className="heading">
            How your gift reaches them
          </h2>
          <BusinessSteps steps={STEPS} unit={money(unit.studio, cur)} price={money(cardPrice(unit.studio, off, cur), cur)} zero={money(0, cur)} off={off} />
        </section>

        <section id="order" className="bz-sec bz-buy" data-motion="off" aria-labelledby="bz-order">
          <h2 id="bz-order" className="heading">
            {off ? `${off}% off every gift card` : "Buy a gift card"}
          </h2>
          <BusinessOrder unit={unit} cur={cur} off={off} clock={clock} counts={{ simple: TEMPLATES.length, studio: DESIGNS.length }} max={MAX_CODES} whatsapp={chat} />
        </section>

        <section className="bz-sec bz-faq" aria-labelledby="bz-faq">
          <h2 id="bz-faq" className="heading">Good to know</h2>
          <div>
            {faq.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <BlogFooter />
      <MotionGate />
    </div>
  );
}
