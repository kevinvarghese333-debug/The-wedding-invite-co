import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { BuilderFooter, BuilderHeader } from "@/components/builder/header";
import { GiftReveal } from "@/components/landing/business";
import { MotionGate } from "@/components/landing/motion-gate";
import { rateLimited } from "@/lib/auth";
import { codeExpires, getBusinessCode, usableBusinessCode } from "@/lib/builder/business";
import { OFFER_COOKIE, cleanCode } from "@/lib/builder/offer";
import { clientIp, getBase, support } from "@/lib/builder/server";
import { STUDIO } from "@/lib/config";
import { fmtDate } from "@/lib/format";

/* Where a couple lands from the message a business sends them: their gift, and into the designs with the code kept. */
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "A gift for your wedding",
  description: "Open your gift: your own wedding invitation website.",
  robots: { index: false, follow: false },
  openGraph: { title: "A gift for your wedding", description: "Open it to choose your wedding invitation.", siteName: STUDIO, images: [{ url: "/media/gifts/og-gift.jpg", width: 1200, height: 630 }] },
};

async function keepGift(fd: FormData) {
  "use server";
  const code = cleanCode(fd.get("code"));
  const base = await getBase();
  if (usableBusinessCode(code)) (await cookies()).set(OFFER_COOKIE, code, { path: "/", maxAge: 365 * 24 * 60 * 60, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  redirect(`${base}/#designs`);
}

export default async function GiftPage({ params }: { params: Promise<{ code: string }> }) {
  const code = cleanCode(decodeURIComponent((await params).code));
  const base = await getBase();
  const sup = support();
  const h = await headers();
  const busy = rateLimited(`gift-code:${clientIp({ headers: h } as unknown as Request)}`, 40, 60 * 60 * 1000);
  const c = busy ? undefined : getBusinessCode(code);
  const good = c ? usableBusinessCode(code) : undefined;
  return (
    <div className="atelier min-h-dvh">
      <BuilderHeader base={base} />
      <main>
        <section className="gc-hero bz-gift" aria-labelledby="gift-h">
          <span className="gc-stars" aria-hidden />
          <span className="gc-stars gc-stars2" aria-hidden />
          <div className="bz-gift-in">
            {good ? (
              <>
                <p className="gc-label">{good.couple ? `For ${good.couple}` : "For the two of you"}</p>
                <h1 id="gift-h" className="heading">
                  There&apos;s something here <em>from {good.giver}.</em>
                </h1>
                <GiftReveal giver={good.giver} couple={good.couple}>
                  <form action={keepGift}>
                    <input type="hidden" name="code" value={good.code} />
                    <button type="submit" className="gc-btn">Choose our design</button>
                  </form>
                  <p className="gc-said">
                    {good.tier === "studio" ? "Any of our designs, already paid for." : "Any of our simple designs, already paid for, or the same amount off a studio design."} Your code is {good.code}. It works until {fmtDate(codeExpires(good.paid_at!).toISOString())}.
                  </p>
                </GiftReveal>
              </>
            ) : (
              <>
                <p className="gc-label">{busy ? "One moment" : c?.used_at ? "Already used" : "Gift code"}</p>
                <h1 id="gift-h" className="heading">
                  {busy ? "Please try again in an hour." : c?.used_at ? "This gift has been opened and used." : "We can't find this gift."}
                </h1>
                <p className="gc-lead">{busy ? "Too many codes were tried from your network." : c?.used_at ? "Its code already belongs to a published invitation. If that invitation isn't yours, ask whoever sent you the gift." : "The code may have a typing mistake in it, or its year is over. Check the link in your message, or ask us."}</p>
                <div className="gc-acts">
                  <a className="gc-btn" href={`https://wa.me/${sup.phone}?text=${encodeURIComponent(`Hi! I was given a gift code (${code}) and it doesn't open.`)}`} target="_blank" rel="noopener">Ask on WhatsApp</a>
                  <a className="gc-btn gc-btn-line" href={`${base}/#designs`}>See the designs</a>
                </div>
              </>
            )}
          </div>
        </section>
      </main>
      <BuilderFooter />
      <MotionGate />
    </div>
  );
}
