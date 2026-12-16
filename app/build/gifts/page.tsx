import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { BuilderFooter, BuilderHeader } from "@/components/builder/header";
import { GiftCalendar, type Day } from "@/components/builder/gift-calendar";
import { MotionGate } from "@/components/landing/motion-gate";
import { GIFT_COOKIE, GIFT_DAYS, giftPercent, giftSeason, openedHere } from "@/lib/builder/gifts";
import { getBase, support } from "@/lib/builder/server";
import { builderUrl, STUDIO } from "@/lib/config";

export const dynamic = "force-dynamic";

const title = "A gift box a day until 1 January";
const description = "One gift box opens each day, only on its own date, with up to 10% off your wedding invitation inside.";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${builderUrl()}/gifts` },
  openGraph: { title, description, url: `${builderUrl()}/gifts`, siteName: STUDIO, images: [{ url: `${builderUrl()}/media/gifts/og.jpg`, width: 1200, height: 630 }] },
};

const label = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

const STEPS = [
  ["Open today's box", "Come back on the day. A box opens only on its own date, from midnight to midnight in India."],
  ["Keep the code", "It's saved on your phone, so you don't have to write it down. Nobody asks for your number."],
  ["Publish by 1 January", "Design your invitation for free. The discount comes off when you pay to publish it."],
];

export default async function GiftsPage() {
  const base = await getBase();
  const season = giftSeason();
  if (!season) redirect(base || "/");
  const opened = openedHere((await cookies()).get(GIFT_COOKIE)?.value);
  // What's in the other boxes stays on the server.
  const days: Day[] = GIFT_DAYS.map((day) => {
    const mine = opened.find((g) => g.day === day);
    return {
      day,
      num: String(Number(day.slice(8))),
      label: label(day),
      state: mine ? "opened" : day < season.today ? "ended" : day === season.today ? "today" : "future",
      ...(mine ? { percent: mine.percent, code: mine.code } : {}),
    };
  });
  const all = GIFT_DAYS.map(giftPercent);
  const [least, most] = [Math.min(...all), Math.max(...all)];
  const sup = support();
  const terms = [
    "One box opens each day from 16 December 2026 to 1 January 2027. All dates and times are Indian time (IST). A box can be opened only on its own date.",
    `Every box holds a discount code worth ${least === most ? `${most}%` : `${least}% to ${most}%`}, never more than 10%. Everyone who opens the same box gets the same discount, so there is no draw and no luck involved. You don't have to buy anything to open a box.`,
    "One box per person per day, and one code per invitation. A code can't be added to another discount, a first-timer code or a gift code from a business.",
    "Codes work until 11:59 PM IST on 1 January 2027. If you have placed your order by then and your UPI payment reaches us a little later, the code still counts.",
    "The discount is for invitations you make yourself at build.theweddinginviteco.xyz, with the extras you add before paying. It doesn't cover The Studio, The Signature, printed cards or orders you have already paid for.",
    "A code has no cash value and can't be sold. If we refund an order, we return what you paid after the discount.",
    "We may cancel codes that were collected by a program or in bulk. If we ever have to end the gift boxes early, the codes you have already opened still work until 1 January.",
    "To keep it fair we store the code, the date and the internet address it was opened from. Nothing else.",
  ];
  return (
    <div className="atelier min-h-dvh">
      <BuilderHeader base={base} />
      <main>
        <GiftCalendar days={days} today={season.today} closes={season.closes} designs={`${base}/#designs`}>
          <p className="gc-label">16 December to 1 January</p>
          <h1 id="gifts-h" className="heading">
            A gift box a day, <em>until the new year.</em>
          </h1>
          <p className="gc-lead">Each one holds a discount for your invitation, up to {most}% off. It opens only on its own day, so come back tomorrow for the next.</p>
        </GiftCalendar>

        <section className="gc-steps" data-motion="off" aria-label="How the gift boxes work">
          <ol>
            {STEPS.map(([k, v], i) => (
              <li key={k} style={{ ["--i" as string]: i }}>
                <h2 className="heading">{k}</h2>
                <p>{v}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="terms" className="gc-terms" aria-labelledby="terms-h">
          <h2 id="terms-h" className="heading">Terms and conditions</h2>
          <ol>
            {terms.map((x) => (
              <li key={x}>{x}</li>
            ))}
            <li>
              {STUDIO} runs the gift boxes. Questions? <a href={`https://wa.me/${sup.phone}?text=${encodeURIComponent("Hi! I have a question about the gift boxes.")}`} target="_blank" rel="noopener">Message us on WhatsApp</a>
              {sup.email ? (
                <>
                  {" "}or write to <a href={`mailto:${sup.email}`}>{sup.email}</a>
                </>
              ) : null}
              .
            </li>
          </ol>
        </section>
      </main>
      <BuilderFooter />
      <MotionGate />
    </div>
  );
}
