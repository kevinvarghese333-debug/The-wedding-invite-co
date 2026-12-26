import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { BlogFooter, BlogHeader } from "@/components/blog/chrome";
import { BusinessBox, BusinessOrder, BusinessSteps } from "@/components/landing/business";
import { MotionGate } from "@/components/landing/motion-gate";
import { getCurrency, indianTimeScript, pickedCurrency } from "@/lib/builder/locale";
import { priceRow } from "@/lib/builder/server";
import { MAX_CODES, orderTotal, volumePercent, volumeSteps } from "@/lib/builder/business";
import { DESIGNS } from "@/lib/builder/designs";
import { TEMPLATES } from "@/lib/builder/templates";
import { publicWhatsApp, siteUrl, STUDIO } from "@/lib/config";
import { money } from "@/lib/money";
import { JsonLd, breadcrumbNode, faqNode, graph, orgRef } from "@/lib/schema";
import { whatsappHref } from "@/lib/whatsapp";

/* For wedding businesses (and families): buy gift codes, give them to couples. Orders go to Admin → Gifts. */
export const dynamic = "force-dynamic";

const title = "Gift codes for wedding businesses";
const description = "Planners, photographers, venues and families: buy a code, and the couple makes their wedding invitation website with nothing to pay. Costs less when you buy several.";
export function generateMetadata(): Metadata {
  return {
    title,
    description,
    alternates: { canonical: `${siteUrl()}/business` },
    openGraph: { title, description, url: `${siteUrl()}/business`, siteName: STUDIO, images: [{ url: "/media/gifts/og-business.jpg", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: ["/media/gifts/og-business.jpg"] },
  };
}

const FACTS = [
  ["One code, one couple", "Each code covers one invitation, from the design to the published link."],
  ["Your name on it", "The couple sees who the gift is from when they open it and again when they publish."],
  ["Good for a year", "Buy a few now and hand them out through the wedding season."],
  ["Less for more", "The price drops when you buy several, and your earlier orders count."],
];

const MAIL = !!process.env.SMTP_HOST; // we only promise an email when the server can send one

const STEPS: [string, string][] = [
  ["Order your codes", "Choose the kind of design and how many couples you have. Add the name they should see: your shop, your studio or your family."],
  ["Send one to each couple", `Once you've paid, the codes are on your order page${MAIL ? " and in your email" : ""}, each with a message ready for WhatsApp.`],
  ["They open your gift", "The link opens a gift box with your name in it. They choose a design and add their names, events, photos and song."],
  ["They publish and pay nothing", "Your code covers the invitation. If they choose a dearer design or add an extra, they pay only the difference."],
];

export default async function BusinessPage() {
  const cur = await getCurrency();
  const row = priceRow(cur);
  const steps = volumeSteps();
  const unit = { simple: row.simple, studio: row.story };
  const chat = whatsappHref(publicWhatsApp(), "Hi! I'd like to know more about gift codes for couples. I'm ");
  const off = volumePercent(5, steps);
  const faq: [string, string][] = [
    ["What does a code cover?", `A studio code covers any of our ${DESIGNS.length + TEMPLATES.length} designs. A simple code covers the ${TEMPLATES.length} simpler ones, and takes the same amount off a studio design. Extras such as your own web address are paid by the couple.`],
    ["Is there a limit on guests?", "No. The couple can send their link to as many people as they like, and nobody pays per guest."],
    ["When do I get the codes?", `As soon as we've seen your payment. They appear on your order page${MAIL ? " and we email them to you" : ", so keep its link"}.`],
    ["How long does a code work?", "One year from the day you paid. An invitation published with it stays online for the same time as any other."],
    ["Can I use one code twice?", "No, each code works for one invitation. It can't be added to a first-timer code or a gift box code."],
    ["Can you put our logo on it, or make the invitation for the couple?", "Message us on WhatsApp and tell us what you have in mind. We also design invitations from scratch."],
  ];
  const url = `${siteUrl()}/business`;
  const ld = graph(
    {
      "@type": "Service",
      "@id": `${url}#service`,
      name: title,
      serviceType: "Gift codes for wedding invitation websites",
      description,
      url,
      provider: orgRef(),
      audience: { "@type": "BusinessAudience", audienceType: "Wedding planners, photographers, venues, jewellers and families" },
      offers: [
        { "@type": "Offer", name: "Simple design code", price: String(unit.simple), priceCurrency: cur, url },
        { "@type": "Offer", name: "Studio design code", price: String(unit.studio), priceCurrency: cur, url },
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
              <p className="gc-label">For business</p>
              <h1 id="bz-h" className="heading">
                Give your couples <em>their invitation.</em>
              </h1>
              <p className="gc-lead">For wedding planners, photographers, venues, jewellers and families. You buy a gift code. The couple makes their own invitation website and has nothing to pay.</p>
              <div className="gc-acts bz-acts">
                <a href="#order" className="gc-btn">
                  Buy gift codes <ArrowRight aria-hidden />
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
            One code, one message. <em>The couple does the rest.</em>
          </h2>
          <BusinessSteps steps={STEPS} unit={money(unit.studio, cur)} five={money(orderTotal(unit.studio, 5, off, cur), cur)} zero={money(0, cur)} off={off} />
        </section>

        <section id="order" className="bz-sec bz-buy" data-motion="off" aria-labelledby="bz-order">
          <h2 id="bz-order" className="heading">
            The more couples, <em>the lower the price.</em>
          </h2>
          <BusinessOrder unit={unit} cur={cur} steps={steps} counts={{ simple: TEMPLATES.length, studio: DESIGNS.length }} max={MAX_CODES} whatsapp={chat} />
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
