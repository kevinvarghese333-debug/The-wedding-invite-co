import {
  ArrowRight,
  CalendarPlus,
  Clock,
  Globe,
  Images,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Palette,
  QrCode,
  Timer,
  Instagram,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Logo, RouteMap, Sprig } from "@/components/landing/art";
import { GuestLinksDemo, RsvpDemo } from "@/components/landing/demos";
import { EnquiryForm, EnquiryProvider, PreviewButton } from "@/components/landing/enquiry";
import { whatsappHref } from "@/lib/whatsapp";
import { PaperHero, PaperOrigin, PaperSamples } from "@/components/landing/paper";
import { StickyCta, InlineCta } from "@/components/landing/funnel";
import { WhatsAppChat } from "@/components/landing/whatsapp-chat";
import { searchConsoleCode } from "@/lib/google-analytics";
import { JsonLd, faqNode, graph, orgNode, reviewsFor, websiteNode } from "@/lib/schema";
import { CoupleWords } from "@/components/landing/couple-words";
import { ReviewLine } from "@/components/landing/review-line";
import { giftSeason } from "@/lib/builder/gifts";
import { builderUrl, publicWhatsApp, siteUrl, STUDIO } from "@/lib/config";
import { prices, storyPrice } from "@/lib/builder/server";
import { DESIGNS, findDesign } from "@/lib/builder/designs";
import { TEMPLATES } from "@/lib/builder/templates";
import { sampleHref } from "@/lib/samples";
import { Packages, type PackageInfo } from "@/components/landing/packages";
import { getSettings } from "@/lib/settings";
import { Numbers, OccasionsRow, Ticks } from "@/components/landing/occasions";
import { GiftBand } from "@/components/landing/gift-band";
import { ReadyDates } from "@/components/landing/ready-dates";
import { TeamFaces } from "@/components/landing/team";
import { eventNames } from "@/lib/i18n/builder";
import { LivePreview } from "@/components/landing/live-preview";
import { MotionGate } from "@/components/landing/motion-gate";
import { WhatsAppButton } from "@/components/landing/cta";
import { AUDIENCES } from "@/lib/audiences";

// The home page names itself as the canonical address (other pages set their own).
export function generateMetadata() {
  const gsc = searchConsoleCode();
  return { alternates: { canonical: `${(process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "")}/` }, ...(gsc ? { verification: { google: gsc } } : {}) };
}

const rupeesPlain = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export const dynamic = "force-dynamic";

const TICKS = ["Pay once, no subscription", "Unlimited guests", "Edit any time"];

const CHAPTERS = [
  { img: "/media/sc-church.jpg", alt: "Kerala Christian wedding invitation website: watercolour church chapter", text: "Every day, the bells rang at Don Bosco Church." },
  { img: "/media/sc-altar.jpg", alt: "Wedding invitation story chapter: watercolour of the groom at the altar", text: "He came for Mass, praying quietly before the altar." },
  { img: "/media/sc-choir.jpg", alt: "Wedding invitation story chapter: watercolour of the bride in the church choir", text: "And in the choir, she sang." },
  { img: "/media/sc-london.jpg", alt: "NRI wedding invitation story chapter: illustration of London", text: "He flew to London, chasing his dreams." },
  { img: "/media/sc-ca.jpg", alt: "Wedding invitation story chapter: illustration of a study desk", text: "She became a Chartered Accountant." },
  { img: "/media/sc-cafe.jpg", alt: "Wedding invitation story chapter: how the couple met over coffee", text: "Years later, over two coffees, their paths finally crossed." },
];

const FAQ = [
  ["Do we pay for each guest?", "No. You pay once for the invitation and invite as many guests as you like. There is no subscription and no price per guest."],
  ["Do our guests need to download anything?", "No. It opens in the browser on any phone, straight from WhatsApp. Grandparents included."],
  ["Can different guests see different functions?", "Yes. We make a separate link for each guest list, so office friends see the reception while close family sees everything. Each link has its own RSVP choices and its own WhatsApp preview."],
  ["Can we keep it private?", "Yes. Add a password and only the guests you share it with can open the invitation."],
  ["We're printing cards too. Can they link to it?", "Yes. You get a QR code to print on your cards. Guests scan it and land on the invitation with maps and RSVP."],
  ["How do the RSVPs reach us?", "On a private page only you can open. See headcounts, read guests' notes and answers, filter by link and download everything to Excel for the caterer."],
  ["What if something changes after we send it?", "Tell us and we update it, free, until the wedding day. Guests keep the same link, so they always see the latest time and venue."],
  ["What do you need from us?", "Your names and your parents' names, each function with its time and venue, your photos or a video, and the song you love. For The Signature, a few lines on how you met."],
  ["Where are our guests' names and replies stored?", "On our own server in a private database, never in a public spreadsheet. Only the two of you (and we, to help you) can see the guest list and RSVPs. We never sell or share them, and we delete them on request after the wedding."],
  ["How early should we start?", "As soon as your dates and venues are fixed. Message us your first function date and we'll tell you honestly what we can do in that time."],
];

/* The three packages. Prices and extras come from Admin → Settings; nothing here is promised that isn't delivered today. */
const PICKER = ["hill-station", "lotus-pond", "floral-seal", "sea-lanterns"];

function packageList(st: ReturnType<typeof getSettings>, pr: ReturnType<typeof prices>, story: number, designCount: number, studioCount: number): PackageInfo[] {
  const ask = (v?: string) => v?.trim() || "Ask us";
  const domain = ask(st.addon_domain);
  const live = "Live until a week after your last function";
  return [
    {
      id: "collection",
      name: "The Collection",
      label: "Personalise it yourself",
      price: `From ${rupeesPlain(pr.base)}`,
      priceNote: `one-time, when you publish; ${rupeesPlain(story)} for a design with a story line`,
      description: `Choose one of our ${designCount} designs and make it yours in the builder, watching every change as you type.`,
      includes: [
        `${designCount} designs, each with its own opening: ${studioCount} studio designs with a story line, adapted from invitations we made for couples (${rupeesPlain(story)}), and ${designCount - studioCount} simpler ones (${rupeesPlain(pr.base)})`,
        "Names, families, wording, functions and venue map links, all edited by you",
        "Photos where the design has room, and music: one of our tracks or your own song",
        "Story sections only where the design already has them, in your own words",
        "Countdown and blessings wall where the design includes them",
        "RSVP for every function, with a list you can download",
        "3 guest-group links, each showing only the functions you choose",
        "Live as soon as your payment is confirmed, at theweddinginviteco.xyz/i/your-names",
        "Live for a year from publishing; change it yourself whenever you like",
      ],
      extras: [
        ["Personal links for up to 50 guests, made by you", rupeesPlain(pr.links)],
        ["Your own web address, subject to availability", rupeesPlain(pr.domain)],
        ["A second year live", rupeesPlain(pr.year)],
      ],
      missing: ["Setup by our team", "Password protection and QR code", "Bride's side and groom's side versions"],
      reassurance: "Free to design, with no account. You pay only when you publish.",
    },
    {
      id: "studio",
      name: "The Studio",
      label: "We personalise it for you",
      price: "₹4,999",
      priceNote: "one-time",
      description: "Choose one of our designs and send us your details. Our team writes it up, sets every function and sends you a private preview.",
      includes: [
        "Built on one of our designs, with its animated opening",
        "Names, families and wording written up from your details",
        "Every function with timings, maps and add-to-calendar",
        "Your photos, video and song",
        "A live countdown to the day",
        "RSVP for each function, with your own questions",
        "A separate link for each guest list",
        "Password protection and a QR code for printed cards",
        "WhatsApp preview with your names",
        "A private preview before guests see it",
        "Time, venue and detail updates until the wedding day, on the same link",
        live,
      ],
      extras: [
        ["One more year live", ask(st.addon_year)],
        ["Personal links for up to 15 special guests", ask(st.addon_links)],
        ["Your own web address, subject to availability", domain],
        ["Save-the-date and thank-you pages", ask(st.addon_pages)],
        ["Malayalam or bilingual wording", ask(st.addon_language)],
      ],
      missing: ["Your story in chapters", "An opening designed for you", "Bride's side and groom's side versions"],
      reassurance: "Preview within 24 hours and the finished invitation within 48 hours of receiving your details.",
      fine: ["2 rounds of changes to the design and wording after your preview.", "Time, venue and other detail updates are free until the wedding day.", `Each extra round of changes: ${ask(st.addon_round)}.`],
    },
    {
      id: "signature",
      name: "The Signature",
      label: "Created around your story",
      price: "From ₹8,490",
      priceNote: "one-time; the final price follows the scope we agree",
      description: "Your story becomes the invitation: an opening made for you, then chapters in the illustration style you choose.",
      lead: "Everything in The Studio, plus:",
      includes: [
        "An opening designed for you, in place of a ready-made one",
        "Your story in as many chapters as you like, developed from what you tell us",
        "Custom moments, like a photo that develops as guests watch",
        "Bride's side and groom's side versions",
        "Save-the-date and thank-you pages",
      ],
      extras: [
        ["One more year live", ask(st.addon_year)],
        ["Personal links for up to 15 special guests", ask(st.addon_links)],
        ["Your own web address, subject to availability", domain],
        ["Malayalam or bilingual wording", ask(st.addon_language)],
      ],
      missing: [],
      reassurance: "We agree the scope and price with you first. Preview within 24 hours and the finished invitation within 48 hours of receiving your details.",
      fine: ["3 rounds of changes after your preview.", "The scope is agreed in writing before we start.", "Time, venue and other detail updates are free until the wedding day.", `Each extra round of changes: ${ask(st.addon_round)}.`],
    },
  ];
}

export default function Home() {
  const wa = publicWhatsApp();
  const chat = whatsappHref(wa, "Hi! We said yes. Now we need an invitation that says it beautifully. Our names are ");
  const wrap = "mx-auto w-full max-w-[1200px] px-[clamp(16px,5vw,40px)]";
  const st = getSettings();
  const designCount = DESIGNS.length + TEMPLATES.length;
  const packages = packageList(st, prices(), storyPrice(), designCount, DESIGNS.length);
  const founderLabel = /&| and /i.test(st.founder_name || "") ? "Founders" : "Founder";
  const goodToKnow = ([["Turnaround", st.turnaround], ["Payment", st.payment_terms], ["If it's not right", st.refund_policy]] as [string, string | undefined][]).filter(([, v]) => v);
  // What Google reads about this page: the business (with its offers and the couples' words shown below), the site name and the FAQ.
  const ld = graph(
    orgNode({
      makesOffer: [
        { "@type": "Offer", name: "The Collection", description: "Design your own invitation website in our builder", price: String(prices().base), priceCurrency: "INR", url: `${builderUrl()}/` },
        { "@type": "Offer", name: "The Studio", description: "An invitation website designed for you by our team", price: "4999", priceCurrency: "INR" },
        { "@type": "Offer", name: "The Signature", description: "A fully custom invitation website with your story", priceCurrency: "INR", priceSpecification: { "@type": "PriceSpecification", minPrice: "8490", priceCurrency: "INR" } },
      ],
      ...reviewsFor(24),
    }),
    websiteNode(siteUrl()),
    faqNode(FAQ),
  );

  return (
    <EnquiryProvider whatsapp={wa} builder={builderUrl()}>
      <JsonLd data={ld} />
      {/* Announcement */}
      <div className="bg-primary text-primary-foreground px-4 py-2.5 text-center text-[13px]">
        {giftSeason() ? (
        <a href={`${builderUrl()}/gifts`} className="inline-flex flex-wrap items-center justify-center gap-2">
          <Badge className="bg-clay text-clay-foreground">Until 1 January</Badge>
          <span>
            A new gift box every day<span className="max-sm:hidden">, with a discount for your invitation inside</span>
          </span>
          <span className="inline-flex items-center gap-1 underline underline-offset-3">
            Open<span className="max-sm:hidden"> today&apos;s</span> <ArrowRight className="size-3.5" aria-hidden />
          </span>
        </a>
        ) : (
        <a href="#pricing" className="inline-flex flex-wrap items-center justify-center gap-2">
          <Badge className="bg-clay text-clay-foreground">Now booking</Badge>
          <span>
            Weddings for 2027<span className="max-sm:hidden">, designed for you and sent on WhatsApp</span>
          </span>
          <span className="inline-flex items-center gap-1 underline underline-offset-3">
            See packages <ArrowRight className="size-3.5" aria-hidden />
          </span>
        </a>
        )}
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-[#F8F1EA]/90 backdrop-blur-md backdrop-saturate-150">
        <nav aria-label="Main" className="mx-auto flex h-16 w-full max-w-[1290px] items-center justify-between gap-4 px-[clamp(16px,3vw,40px)]">
          <div className="flex items-center gap-4">
            <a href="#top" aria-label={`${STUDIO} home`}>
              <Logo name={STUDIO} />
            </a>
            <div className="hidden items-center gap-1 lg:flex">
              {[
                ["#samples", "Samples"],
                [`${builderUrl()}/#designs`, "Designs"],
                ["#pricing", "Packages"],
                [builderUrl(), "Make it yourself"],
                ["/business", "For business"],
                ["/blog", "Blog", "max-xl:hidden"],
                ["#faq", "FAQ", "max-[1359px]:hidden"],
              ].map(([href, label, hide = ""]) => (
                <Button key={href} variant="ghost" size="sm" asChild className={`text-muted-foreground px-2.5 ${hide}`}>
                  <a href={href}>{label}</a>
                </Button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild className="text-muted-foreground px-2.5 max-sm:hidden">
              <a href={`${builderUrl()}/login`}>Log in</a>
            </Button>
            <PreviewButton size="sm" variant="outline" origin="header" className="max-xl:hidden" />
            <WhatsAppButton href={chat} origin="header" size="sm" className="max-[359px]:px-2">
              <span><span className="max-sm:hidden">Chat on </span>WhatsApp</span>
            </WhatsAppButton>
          </div>
        </nav>
      </header>

      <main className="home-main">
        <PaperHero chat={chat} ticks={TICKS} reviews={<ReviewLine />} />
        <MotionGate />
        <section aria-label="What we make" className="oc-band" data-motion="off">
          <Ticks items={TICKS} />
          <OccasionsRow names={eventNames("en")} label="Invitations for" />
          <Numbers items={[["Events created", st.stats_invites], ["Wedding templates", String(designCount)], ["Guests delighted", st.stats_guests]]} />
        </section>
        <LivePreview />
        <PaperSamples />
        <GiftBand href={`${builderUrl()}/gifts`} />
        {/* Features */}
        <section id="features" aria-labelledby="features-h" className="py-[clamp(72px,9vw,120px)]">
          <div className={wrap}>
            <div className="mx-auto max-w-[780px] text-center">
              <Badge variant="outline">In every invitation</Badge>
              <h2 id="features-h" className="heading mt-4 text-[clamp(40px,5vw,64px)] leading-[1.02] text-balance">
                Every question your guests ask, <em className="text-clay-ink font-normal">answered in one link.</em>
              </h2>
            </div>

            {/* WhatsApp */}
            <div className="mt-[clamp(44px,6vw,72px)] flex flex-wrap items-center gap-[clamp(28px,6vw,72px)]">
              <div className="flex min-w-0 flex-[1_1_400px] justify-center max-sm:order-2">
                <WhatsAppChat />
              </div>
              <div className="max-w-[440px] min-w-0 flex-[1_1_320px]">
                <h3 className="heading text-[clamp(30px,3vw,40px)] leading-[1.08]">Shared on WhatsApp. Talked about for weeks.</h3>
                <p className="text-muted-foreground mt-3.5 leading-[1.7]">Your names, date and cover show in the chat. Guests open it, find the venue, reply in a tap, and ask who made it.</p>
              </div>
            </div>

            {/* RSVP */}
            <div className="mt-[clamp(52px,7vw,96px)] flex flex-wrap items-center gap-[clamp(32px,6vw,72px)]">
              <div className="max-w-[440px] min-w-0 flex-[1_1_320px]">
                <h3 className="heading text-[clamp(30px,3vw,40px)] leading-[1.08]">An RSVP for every function</h3>
                <p className="text-muted-foreground mt-3.5 leading-[1.7]">
                  Guests reply to each function, say how many are coming and answer your own questions. Every reply lands on a private page with headcounts, ready for Excel. Try the sample.
                </p>
              </div>
              <div className="flex min-w-0 flex-[1_1_400px] justify-center">
                <RsvpDemo />
              </div>
            </div>

            {/* Guest links */}
            <div className="mt-[clamp(52px,7vw,96px)] flex flex-wrap-reverse items-center gap-[clamp(32px,6vw,72px)]">
              <div className="flex min-w-0 flex-[1_1_400px] justify-center">
                <GuestLinksDemo />
              </div>
              <div className="max-w-[440px] min-w-0 flex-[1_1_320px]">
                <h3 className="heading text-[clamp(30px,3vw,40px)] leading-[1.08]">Choose what each guest sees</h3>
                <p className="text-muted-foreground mt-3.5 leading-[1.7]">
                  A private engagement? A reception for the whole office? Each guest list gets its own link showing only their functions. Add a password if you want it fully private.
                </p>
              </div>
            </div>

            {/* Directions */}
            <Card className="bg-muted mt-[clamp(52px,7vw,96px)] flex-row flex-wrap items-center gap-[clamp(28px,5vw,64px)] p-[clamp(24px,4vw,48px)]">
              <div className="max-w-[440px] min-w-0 flex-[1_1_320px]">
                <h3 className="heading text-[clamp(30px,3vw,40px)] leading-[1.08]">Show your guests the way</h3>
                <p className="text-muted-foreground mt-3.5 leading-[1.7]">
                  Every venue opens straight in Google Maps, and each function goes into their calendar with one tap. Nobody ends up at the wrong church.
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5" aria-hidden>
                  <span className="bg-card inline-flex h-10 items-center gap-2 rounded-md border px-3.5 text-sm font-medium shadow-xs">
                    <MapPin className="size-4" /> Directions
                  </span>
                  <span className="bg-card inline-flex h-10 items-center gap-2 rounded-md border px-3.5 text-sm font-medium shadow-xs">
                    <CalendarPlus className="size-4" /> Add to calendar
                  </span>
                </div>
              </div>
              <div className="flex min-w-0 flex-[1_1_360px] justify-center">
                <RouteMap className="h-auto w-full max-w-[440px] rounded-xl border bg-[#F8F1EA]" />
              </div>
            </Card>

            {/* Everything else, one line each */}
            <div className="mt-[clamp(52px,7vw,96px)] border-t pt-8">
              <h3 className="heading text-[clamp(26px,2.6vw,34px)] leading-tight">Also in your invitation</h3>
              <ul className="mt-6 grid grid-cols-2 gap-x-5 gap-y-6 lg:grid-cols-4 lg:gap-x-8">
                {[
                  [<Images key="i" />, "Your photos and your song", "A gallery made for phones, with your music playing softly."],
                  [<Palette key="i" />, "Your colours and lettering", "A design that feels like the two of you."],
                  [<Timer key="i" />, "A countdown to the day", "Ticking live, on every visit."],
                  [<Clock key="i" />, "The day, hour by hour", "From the Mass to the last dance."],
                  [<Lock key="i" />, "Password protection", "Only the guests you choose can open it."],
                  [<QrCode key="i" />, "A QR code for printed cards", "Guests scan straight into the invitation."],
                  [<Globe key="i" />, "Your own web address", "annaandjoel.in, as an extra."],
                  [<Mail key="i" />, "Save-the-dates and thank-yous", "A page before the invitation, and one after."],
                ].map(([icon, t, d]) => (
                  <li key={t as string} className="[&_svg]:text-clay-ink [&_svg]:size-5">
                    {icon}
                    <p className="mt-2.5 leading-snug font-semibold">{t}</p>
                    <p className="text-muted-foreground mt-1 text-sm leading-relaxed">{d}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <InlineCta origin="after-features" chat={chat} text="People don't remember boring invitation cards. They remember experiences." />

        {/* Story chapters */}
        <section id="story" aria-labelledby="story-h" className="bg-primary text-primary-foreground py-[clamp(72px,9vw,120px)]">
          <div className={`${wrap} flex flex-wrap items-end justify-between gap-6`}>
            <div className="max-w-[700px] flex-[1_1_520px]">
              <Badge className="border-[#F8F1EA33] bg-[#F8F1EA1a] text-[#F8F1EA]">The Signature</Badge>
              <h2 id="story-h" className="heading mt-4 text-[clamp(40px,5vw,64px)] leading-[1.02]">
                Your story, <em className="font-normal text-[#E9C29A]">the way you want to tell it.</em>
              </h2>
              <p className="mt-4 text-[17px] leading-[1.7] text-[#EAD9CD]">
                Watercolour, illustration, photographs or film. Tell us how you met and we turn the places and moments that matter into chapters your guests scroll through before they reach the date. These are from a real invitation we made.
              </p>
            </div>
            <p className="flex items-center gap-2 text-[13px] font-medium text-[#E3C9A8]">
              Scroll sideways <ArrowRight className="size-[18px]" aria-hidden />
            </p>
          </div>
          <div className="strip mt-11 flex gap-4 overflow-x-auto px-[max(16px,calc((100vw-1200px)/2+40px))] pt-1 pb-6">
            {CHAPTERS.map((c, i) => (
              <figure key={c.img} className="bg-forest-2 m-0 w-[clamp(230px,24vw,288px)] flex-none rounded-2xl border border-[#F8F1EA1a] p-2">
                <img src={c.img} alt={c.alt} loading="lazy" className="aspect-[4/5] w-full rounded-[10px] object-cover" />
                <figcaption className="px-2 pt-3.5 pb-2">
                  <Badge className="bg-[#F8F1EA1a] text-[#E9C29A]">{String(i + 1).padStart(2, "0")}</Badge>
                  <span className="heading mt-2.5 block text-xl leading-snug font-normal italic">{c.text}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Packages */}
        <section id="pricing" aria-labelledby="pricing-h" className="py-[clamp(72px,9vw,120px)]">
          <div className={wrap}>
            <div className="mx-auto max-w-[740px] text-center">
              <Badge variant="outline">Packages</Badge>
              <h2 id="pricing-h" className="heading mt-4 text-[clamp(40px,5vw,64px)] leading-[1.02] text-balance">
                Three ways to <em className="text-clay-ink font-normal">make it yours.</em>
              </h2>
              <p className="text-muted-foreground mt-4 text-[17px]">
                Personalise a design yourself, have our team complete one for you, or commission an invitation around your story. Every price is paid once.
              </p>
            </div>
            <Packages
              packages={packages}
              designs={PICKER.map((id) => ({ id, name: findDesign(id)?.name ?? id }))}
              designCount={designCount}
              builder={builderUrl()}
              whatsapp={wa}
              signature={{ video: "/media/story.mp4", poster: "/media/poster-story.jpg", live: sampleHref("keerthy-rosheel") }}
            />
            <ReadyDates />
            {goodToKnow.length || st.bundle_price ? (
              <Card className="mx-auto mt-10 max-w-[920px] gap-0 px-6 py-2">
                <p className="mt-3.5 mb-1.5 text-sm font-semibold">Good to know</p>
                {st.bundle_price ? (
                  <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t py-3 text-sm">
                    <span className="font-medium">Printed cards with your QR code</span>
                    <span className="text-muted-foreground sm:text-right">{st.bundle_price}. Ask us when you enquire.</span>
                  </div>
                ) : null}
                {goodToKnow.map(([k, v]) => (
                  <div key={k} className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t py-3 text-sm">
                    <span className="font-medium">{k}</span>
                    <span className="text-muted-foreground sm:text-right">{v}</span>
                  </div>
                ))}
              </Card>
            ) : null}
          </div>
        </section>

        <CoupleWords />
        <PaperOrigin
          studio={STUDIO}
          team={
            <div className="mt-[clamp(44px,5vw,72px)]">
              <h3 className="heading text-center text-[clamp(30px,3.4vw,44px)] leading-[1.05] text-[#4A0F16]">We are a team of six</h3>
              <TeamFaces className="mt-8" jobs={["Draws the scenes", "Picks paper and colour", "Writes the words", "Finds the music", "Answers your messages", "Checks every name and date"]} />
            </div>
          }
          founder={
            <div className="mt-8 flex items-center gap-4 border-t border-[#EAD9CD] pt-5">
              {st.founder_photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/photos/${st.founder_photo}`} alt={`${st.founder_name}, ${founderLabel.toLowerCase()} of ${STUDIO}`} className="size-14 flex-none rounded-full object-cover" />
              ) : null}
              <div>
                <span className="heading block text-[22px] leading-tight font-normal text-[#4A0F16] italic">{st.founder_name}</span>
                <span className="mt-1 block text-[10.5px] tracking-[0.28em] text-[#805622] uppercase">{founderLabel}</span>
              </div>
            </div>
          }
        />

        {/* FAQ */}
        <section id="faq" aria-labelledby="faq-h" className="bg-muted border-t py-[clamp(72px,9vw,120px)]">
          <div className={`${wrap} flex flex-wrap gap-[clamp(32px,5vw,64px)]`}>
            <div className="max-w-[380px] flex-[1_1_300px]">
              <Badge variant="outline">FAQ</Badge>
              <h2 id="faq-h" className="heading mt-4 text-[clamp(38px,4.4vw,56px)] leading-[1.02]">
                Asked by <em className="text-clay-ink font-normal">every family.</em>
              </h2>
              <p className="text-muted-foreground mt-4">Something else on your mind?</p>
              <Button variant="outline" asChild className="mt-4">
                <a href={chat} target="_blank" rel="noopener">
                  <MessageCircle /> Chat on WhatsApp
                </a>
              </Button>
            </div>
            <Card className="min-w-0 flex-[1_1_520px] gap-0 px-6 py-1">
              <Accordion type="single" collapsible>
                {FAQ.map(([q, a], i) => (
                  <AccordionItem key={q} value={`q${i}`}>
                    <AccordionTrigger className="min-h-14 text-base">{q}</AccordionTrigger>
                    <AccordionContent forceMount className="text-muted-foreground text-[15px] leading-[1.7] [[data-state=closed]>&]:hidden">{a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </Card>
          </div>
        </section>

        {/* Enquiry */}
        <section id="enquire" aria-labelledby="cta-h" className="relative overflow-hidden border-t py-[clamp(80px,10vw,128px)]">
          <Sprig className="absolute top-1/2 left-[3%] h-[266px] w-40 -translate-y-1/2 -rotate-[14deg] opacity-45 max-lg:hidden" />
          <Sprig className="absolute top-1/2 right-[3%] h-[266px] w-40 -translate-y-1/2 -scale-x-100 -rotate-[14deg] opacity-45 max-lg:hidden" />
          <div className={`${wrap} relative`}>
            <div className="mx-auto grid max-w-[1040px] items-start gap-x-[clamp(32px,6vw,80px)] gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div>
                <h2 id="cta-h" className="heading text-[clamp(44px,5.6vw,72px)] leading-[0.98] tracking-[-0.02em]">
                  Is your date <em className="text-clay-ink font-normal">free?</em>
                </h2>
                <p className="text-muted-foreground mt-4 text-[17px] leading-relaxed">Your names and WhatsApp number are enough to start. No payment, no obligation.</p>
                <ol className="mt-7 grid gap-5">
                  {[
                    ["Message us", "Your names, functions, venues and a few photos."],
                    ["We design it", "You get a private preview to open on your phone."],
                    ["Make it yours", "Change words, photos, music or colours."],
                    ["Send it", "Share the link on WhatsApp and watch the replies come in."],
                  ].map(([t, d], n) => (
                    <li key={t} className="flex gap-4">
                      <span aria-hidden className="heading text-clay-ink w-5 flex-none text-[28px] leading-none lining-nums">{n + 1}</span>
                      <p className="leading-relaxed">
                        <strong className="block font-semibold">{t}</strong>
                        <span className="text-muted-foreground text-[15px]">{d}</span>
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <Card className="gap-0 p-[clamp(20px,4vw,36px)]">
                  <EnquiryForm origin="enquire-section" whatsapp={wa} compact />
                </Card>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
                  <WhatsAppButton href={chat} origin="enquire-section" variant="link" className="text-foreground min-h-11 p-0" />
                  <PreviewButton origin="enquire-section" variant="link" className="text-foreground min-h-11 p-0" />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <StickyCta whatsapp={chat} />

      <footer className="bg-card border-t">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-8 text-sm`}>
          <div className="flex items-center gap-3">
            <Logo name={STUDIO} />
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-1">
            {[
              ["/work", "Our work"],
              [`${builderUrl()}/#designs`, "Designs"],
              ["#features", "Features"],
              ["#pricing", "Packages"],
              ["#faq", "FAQ"],
              ["/blog", "Blog"],
              [builderUrl(), "Make it yourself"],
              ["/business", "For business"],
              ...(giftSeason() ? [[`${builderUrl()}/gifts`, "Gift boxes"]] : []),
              [`${builderUrl()}/login`, "Log in"],
            ].map(([href, label]) => (
              <Button key={href} variant="ghost" size="sm" asChild className="text-muted-foreground">
                <a href={href}>{label}</a>
              </Button>
            ))}
            <Button variant="ghost" size="sm" asChild className="text-muted-foreground">
              <a href={chat} target="_blank" rel="noopener">WhatsApp</a>
            </Button>
          </nav>
          <div className="flex w-full flex-col items-center gap-2 pt-2 text-center">
            {st.founder_photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/photos/${st.founder_photo}`} alt={`${st.founder_name}, ${founderLabel.toLowerCase()}`} className="size-16 rounded-full object-cover" />
            ) : null}
            <p className="text-clay-ink text-[34px] leading-none" style={{ fontFamily: "'Mrs Saint Delafield', cursive" }}>Made with love</p>
            <p className="heading text-[19px] leading-tight font-normal text-[#4A0F16] italic">{st.founder_name}</p>
            <p className="-mt-1 text-[10.5px] tracking-[0.28em] text-[#805622] uppercase">{founderLabel}</p>
            {st.instagram_url ? (
              <a href={st.instagram_url} target="_blank" rel="noopener" className="text-foreground mt-1 inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4">
                <Instagram className="size-4" aria-hidden /> Follow our invitations on Instagram
              </a>
            ) : null}
          </div>
          <Separator />
          <nav aria-label="Invitations by type" className="text-muted-foreground flex w-full flex-wrap justify-center gap-x-5 gap-y-2 text-[13px]">
            {AUDIENCES.map((x) => (
              <a key={x.slug} href={`/${x.slug}`} className="hover:text-foreground underline-offset-4 hover:underline">
                {x.nav}
              </a>
            ))}
            <a href="/blog" className="hover:text-foreground underline-offset-4 hover:underline">Blog</a>
            <a href="/privacy" className="hover:text-foreground underline-offset-4 hover:underline">Privacy</a>
            <a href="/terms" className="hover:text-foreground underline-offset-4 hover:underline">Terms</a>
          </nav>
          <p className="text-muted-foreground w-full text-center text-[13px]">© {new Date().getFullYear()} {STUDIO} · Wedding invitation websites, made in Kerala.</p>
        </div>
      </footer>
    </EnquiryProvider>
  );
}
